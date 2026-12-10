import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import {
  Check,
  Clock3,
  HardDrive,
  Hourglass,
  MonitorSmartphone,
  Plus,
  Radio,
  SlidersHorizontal,
} from "lucide-react";
import {
  STREAM_QUALITY_LABELS,
  type BillingOverview,
  type DeviceUsage,
  type ExtraTimePack,
  type StreamingMeter,
  type UsageReport,
} from "@/contracts/billingContract";
import { Button } from "@/components/ui/button";
import { LoadingArea } from "@/components/shared/LoadingArea";
import { Modal } from "@/components/shared/Modal";
import { PageHeader, pageClassName } from "@/components/shared/PageHeader";
import { Panel, PanelTitle } from "@/components/shared/Panel";
import { SegmentedTabs } from "@/components/shared/SegmentedTabs";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import { cn } from "../../../lib/utils";
import { userProblemOf, type UserProblem } from "../../../lib/userProblem";
import routes from "../../../routes";
import { FormProblem } from "../../account/components/FormProblem";
import { OfflineNotice } from "../../account/components/OfflineNotice";
import { useAuthStore } from "../../account/session/authStore";
import { chooseStreamingMeter } from "../api/billingApi";
import { setBillingOverview, useBillingStore } from "../billingStore";
import { ExtraTimeDialog } from "../components/ExtraTimeDialog";
import { UsageBar } from "../components/UsageBar";
import { useUsageReport } from "../hooks/useUsageReport";
import {
  formatLongDate,
  formatSize,
  formatStreamingTime,
} from "../lib/billingFormat";

type MeterView = "plan" | "extra";

const METER_PARAM = "meter";
/* Lists longer than this show the first few and open the rest in a dialog. */
const SHOWN_DEVICES = 4;
const SHOWN_PACKS = 3;

const PACK_STATUS_LABELS: Record<ExtraTimePack["status"], string> = {
  active: "Ready",
  usedUp: "Used up",
  expired: "Expired",
};

const monthOf = (report: UsageReport): string =>
  new Date(report.period.start).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const sameMeter = (a: StreamingMeter, b: StreamingMeter): boolean =>
  a.kind === b.kind &&
  (a.kind === "plan" || (b.kind === "extra" && a.packId === b.packId));

const packLimits = (pack: ExtraTimePack): string =>
  `${STREAM_QUALITY_LABELS[pack.quality]}, ${pack.liveOutputsAtOnce} outputs, ${pack.platformsAtOnce} platforms`;

interface ViewAllProps {
  title: string;
  count: number;
  shown: number;
  children: React.ReactNode;
}

/* "View all (12)" under a shortened list, opening the whole list in a dialog. */
const ViewAll = ({ title, count, shown, children }: ViewAllProps) => {
  const [open, setOpen] = useState(false);
  if (count <= shown) return null;
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="mt-2 -ml-2"
        onClick={() => setOpen(true)}
      >
        View all ({count})
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        {children}
      </Modal>
    </>
  );
};

interface DeviceListProps {
  title: string;
  devices: DeviceUsage[];
  total: number;
  kind: "seconds" | "bytes";
  empty: string;
}

const DeviceBars = ({
  devices,
  total,
  kind,
}: Pick<DeviceListProps, "devices" | "total" | "kind">) => {
  const format = kind === "seconds" ? formatStreamingTime : formatSize;
  const valueOf = (device: DeviceUsage) =>
    (kind === "seconds" ? device.seconds : device.bytes) ?? 0;
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {devices.map((device) => (
        <li key={device.deviceId}>
          <UsageBar
            label={device.deviceName}
            used={valueOf(device)}
            total={Math.max(total, valueOf(device))}
            format={format}
          />
        </li>
      ))}
    </ul>
  );
};

const DeviceList = ({
  title,
  devices,
  total,
  kind,
  empty,
}: DeviceListProps) => {
  if (devices.length === 0)
    return <p className="m-0 text-[13px] text-subtle-foreground">{empty}</p>;
  const valueOf = (device: DeviceUsage) =>
    (kind === "seconds" ? device.seconds : device.bytes) ?? 0;
  const sorted = [...devices].sort((a, b) => valueOf(b) - valueOf(a));
  return (
    <>
      <DeviceBars
        devices={sorted.slice(0, SHOWN_DEVICES)}
        total={total}
        kind={kind}
      />
      <ViewAll title={title} count={sorted.length} shown={SHOWN_DEVICES}>
        <DeviceBars devices={sorted} total={total} kind={kind} />
      </ViewAll>
    </>
  );
};

interface MeterOption {
  key: string;
  meter: StreamingMeter;
  title: string;
  detail: string;
}

const meterOptions = (report: UsageReport): MeterOption[] => [
  {
    key: "plan",
    meter: { kind: "plan" },
    title: "Plan hours",
    detail: `${formatStreamingTime(Math.max(0, report.plan.allowanceSeconds - report.plan.usedSeconds))} left this month`,
  },
  ...report.extraTime.packs
    .filter((pack) => pack.status === "active")
    .map((pack) => ({
      key: pack.id,
      meter: { kind: "extra" as const, packId: pack.id },
      title: `Extra time, ${pack.hours} h`,
      detail: `${formatStreamingTime(pack.remainingSeconds)} left. ${packLimits(pack)}`,
    })),
];

interface StreamsUseProps {
  report: UsageReport;
  onChanged: (overview: BillingOverview) => void;
  onBuy: () => void;
}

/* Which time the next stream counts against: shown in one line, changed in a dialog. */
const StreamsUse = ({ report, onChanged, onBuy }: StreamsUseProps) => {
  const [choosing, setChoosing] = useState(false);
  const [busyWith, setBusyWith] = useState<string | null>(null);
  const [problem, setProblem] = useState<UserProblem | null>(null);
  const options = meterOptions(report);
  const current =
    options.find((option) => sameMeter(option.meter, report.streamingMeter)) ??
    options[0];

  const choose = async (option: MeterOption) => {
    setBusyWith(option.key);
    setProblem(null);
    try {
      onChanged(await chooseStreamingMeter(option.meter));
      setChoosing(false);
    } catch (error) {
      setProblem(userProblemOf(error));
    } finally {
      setBusyWith(null);
    }
  };

  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/7 text-primary">
          {report.streamingMeter.kind === "extra" ? (
            <Hourglass size={19} aria-hidden />
          ) : (
            <Clock3 size={19} aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted-foreground">Streams use</div>
          <div className="truncate text-[15px] font-semibold text-foreground">
            {current?.title}
            <span className="ml-2 text-[13px] font-normal text-muted-foreground">
              {current?.detail}
            </span>
          </div>
        </div>
        <Button variant="secondary" onClick={() => setChoosing(true)}>
          <SlidersHorizontal />
          Change
        </Button>
      </div>
      <Modal
        open={choosing}
        onClose={() => setChoosing(false)}
        title="Choose what streams use"
        width={480}
        dismissible={busyWith === null}
      >
        <FormProblem problem={problem} />
        <p className="mt-0 mb-3 text-[13px] text-muted-foreground">
          A stream already live keeps what it started with.
        </p>
        <ul className="m-0 grid list-none gap-2 p-0">
          {options.map((option) => {
            const selected = sameMeter(option.meter, report.streamingMeter);
            return (
              <li
                key={option.key}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-2.5",
                  selected
                    ? "border-primary bg-foreground/8"
                    : "border-border bg-background/40",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-foreground">
                    {option.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {option.detail}
                  </div>
                </div>
                {selected ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    <Check size={14} aria-hidden />
                    In use
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    busy={busyWith === option.key}
                    disabled={busyWith !== null}
                    onClick={() => void choose(option)}
                  >
                    Use
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        {options.length === 1 && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-[13px] text-muted-foreground">
            No extra time yet.
            <Button
              size="sm"
              onClick={() => {
                setChoosing(false);
                onBuy();
              }}
            >
              <Plus />
              Buy
            </Button>
          </div>
        )}
      </Modal>
    </Panel>
  );
};

const PlanStreaming = ({ report }: { report: UsageReport }) => (
  <Panel>
    <PanelTitle title="Plan streaming time" icon={Clock3} />
    <UsageBar
      size="lg"
      label={`${monthOf(report)} (UTC)`}
      used={report.plan.usedSeconds}
      total={report.plan.allowanceSeconds}
      format={formatStreamingTime}
    />
    <p className="mt-2 mb-4 text-xs text-subtle-foreground">
      All devices added together. Resets {formatLongDate(report.period.end)}.
    </p>
    <div className="mb-2 section-label">By device</div>
    <DeviceList
      title="Plan time by device"
      devices={report.plan.byDevice}
      total={report.plan.allowanceSeconds}
      kind="seconds"
      empty="No plan time used this month."
    />
  </Panel>
);

const PackRow = ({ pack }: { pack: ExtraTimePack }) => (
  <li className="rounded-xl border border-border bg-background/40 px-3 py-2.5">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <span className="text-[13.5px] font-semibold text-foreground">
        {pack.hours} h, bought {formatLongDate(pack.paidAt)}
      </span>
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
          pack.status === "active"
            ? "bg-success/16 text-success-foreground"
            : "bg-foreground/10 text-muted-foreground",
        )}
      >
        {PACK_STATUS_LABELS[pack.status]}
      </span>
    </div>
    <UsageBar
      label="Used"
      used={pack.usedSeconds}
      total={pack.hours * 3600}
      format={formatStreamingTime}
    />
    <div className="mt-2 text-xs text-muted-foreground">
      {packLimits(pack)}.{" "}
      {pack.status === "expired"
        ? `Expired ${formatLongDate(pack.expiresAt)}.`
        : `Use by ${formatLongDate(pack.expiresAt)}.`}
    </div>
  </li>
);

const PackList = ({ packs }: { packs: ExtraTimePack[] }) => (
  <ul className="m-0 grid list-none gap-2 p-0">
    {packs.map((pack) => (
      <PackRow key={pack.id} pack={pack} />
    ))}
  </ul>
);

const ExtraStreaming = ({
  report,
  onBuy,
}: {
  report: UsageReport;
  onBuy: () => void;
}) => {
  const { packs } = report.extraTime;
  return (
    <Panel>
      <PanelTitle
        title="Extra streaming time"
        icon={Hourglass}
        trailing={
          <Button size="sm" onClick={onBuy}>
            <Plus />
            Buy
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-baseline gap-2">
        <span className="text-[28px] leading-none font-bold text-foreground tabular-nums">
          {formatStreamingTime(report.extraTime.remainingSeconds)}
        </span>
        <span className="text-[13px] text-muted-foreground">left</span>
      </div>
      {packs.length === 0 ? (
        <p className="m-0 text-[13px] text-subtle-foreground">
          No extra time yet.
        </p>
      ) : (
        <div className="mb-4">
          <PackList packs={packs.slice(0, SHOWN_PACKS)} />
          <ViewAll
            title="All extra time"
            count={packs.length}
            shown={SHOWN_PACKS}
          >
            <PackList packs={packs} />
          </ViewAll>
        </div>
      )}
      {report.extraTime.byDevice.length > 0 && (
        <>
          <div className="mb-2 section-label">By device</div>
          <DeviceList
            title="Extra time by device"
            devices={report.extraTime.byDevice}
            total={packs.reduce((sum, pack) => sum + pack.hours * 3600, 0)}
            kind="seconds"
            empty=""
          />
        </>
      )}
    </Panel>
  );
};

interface LiveNowProps {
  report: UsageReport;
  overview: BillingOverview | null;
}

const LiveNow = ({ report, overview }: LiveNowProps) => {
  const { liveNow } = report;
  const meter = report.streamingMeter;
  const pack =
    meter.kind === "extra"
      ? report.extraTime.packs.find(
          (candidate) => candidate.id === meter.packId,
        )
      : undefined;
  const stats = [
    {
      label: "Devices",
      value: liveNow.devices,
      limit: pack ? null : (overview?.limits.devicesAtOnce ?? null),
    },
    {
      label: "Outputs",
      value: liveNow.liveOutputs,
      limit:
        pack?.liveOutputsAtOnce ?? overview?.limits.liveOutputsAtOnce ?? null,
    },
    {
      label: "Platforms",
      value: liveNow.platforms,
      limit: pack?.platformsAtOnce ?? overview?.limits.platformsAtOnce ?? null,
    },
  ];
  return (
    <Panel>
      <PanelTitle
        title="Live now"
        icon={Radio}
        trailing={
          liveNow.devices > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/16 px-2 py-0.5 text-[11px] font-semibold text-destructive-soft">
              <span className="size-1.5 animate-pulse rounded-full bg-destructive" />
              On air
            </span>
          ) : undefined
        }
      />
      <dl className="m-0 grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-background/40 px-3 py-2.5"
          >
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="m-0 text-[20px] font-bold text-foreground tabular-nums">
              {stat.value}
              {stat.limit !== null && (
                <span className="text-[13px] font-normal text-subtle-foreground">
                  {" "}
                  / {stat.limit}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
};

const StorageAndDevices = ({ report }: { report: UsageReport }) => (
  <Panel>
    <PanelTitle title="Cloud storage" icon={HardDrive} />
    <UsageBar
      size="lg"
      label="Synced library"
      used={report.storage.usedBytes}
      total={report.storage.quotaBytes}
      format={formatSize}
    />
    <div className="mt-4 mb-2 section-label">Uploaded from</div>
    <DeviceList
      title="Storage by device"
      devices={report.storage.byDevice}
      total={report.storage.quotaBytes}
      kind="bytes"
      empty="Nothing synced yet."
    />
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/40 px-3 py-2.5">
      <span className="inline-flex items-center gap-2 text-[13px] text-foreground">
        <MonitorSmartphone size={16} className="text-primary" aria-hidden />
        {report.devices.signedIn} of {report.devices.allowed} devices signed in
      </span>
      <Link
        to={routes.account()}
        className="text-xs font-semibold text-primary no-underline hover:underline"
      >
        Manage
      </Link>
    </div>
  </Panel>
);

export const UsagePage = () => {
  useDocumentTitle("Usage");
  const status = useAuthStore((state) => state.status);
  const account = useAuthStore((state) => state.account);
  const overview = useBillingStore((state) => state.overview);
  const [params, setParams] = useSearchParams();
  const [buyingTime, setBuyingTime] = useState(false);
  const signedIn = status === "signedIn";
  const { report, problem, reload } = useUsageReport(signedIn);
  const view: MeterView =
    params.get(METER_PARAM) === "extra" ? "extra" : "plan";

  if (status === "restoring") return <LoadingArea />;
  if (status === "unavailable")
    return <Navigate to={routes.dashboard()} replace />;
  if (!signedIn || !account)
    return <Navigate to={routes.signIn(routes.usage())} replace />;

  const setView = (next: MeterView) => {
    const nextParams = new URLSearchParams(params);
    if (next === "plan") nextParams.delete(METER_PARAM);
    else nextParams.set(METER_PARAM, next);
    setParams(nextParams, { replace: true });
  };

  const meterChanged = (next: BillingOverview) => {
    setBillingOverview(next);
    reload();
  };

  return (
    <div className={pageClassName}>
      <PageHeader
        title="Usage"
        subtitle={report ? monthOf(report) : account.churchName}
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link to={routes.billing()}>Billing</Link>
            </Button>
            <Button onClick={() => setBuyingTime(true)}>
              <Plus />
              Buy extra time
            </Button>
          </>
        }
      />
      <OfflineNotice message="You're offline. Usage comes back when you're online." />
      <FormProblem problem={problem} />
      {!report ? (
        !problem && <LoadingArea />
      ) : (
        <div className="grid gap-3.5">
          <StreamsUse
            report={report}
            onChanged={meterChanged}
            onBuy={() => setBuyingTime(true)}
          />
          <div className="max-w-110">
            <SegmentedTabs
              ariaLabel="Show streaming time from"
              value={view}
              onChange={setView}
              tabs={[
                { id: "plan", label: "Plan", icon: Clock3 },
                {
                  id: "extra",
                  label: "Extra time",
                  icon: Hourglass,
                  count: report.extraTime.packs.filter(
                    (pack) => pack.status === "active",
                  ).length,
                },
              ]}
            />
          </div>
          <div className="grid gap-3.5 lg:grid-cols-[3fr_2fr]">
            {view === "plan" ? (
              <PlanStreaming report={report} />
            ) : (
              <ExtraStreaming
                report={report}
                onBuy={() => setBuyingTime(true)}
              />
            )}
            <div className="grid content-start gap-3.5">
              <LiveNow report={report} overview={overview} />
              <StorageAndDevices report={report} />
            </div>
          </div>
        </div>
      )}
      <ExtraTimeDialog open={buyingTime} onClose={() => setBuyingTime(false)} />
    </div>
  );
};
