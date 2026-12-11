import { useId, useState } from "react";
import { ExternalLink, Landmark, Minus, Plus } from "lucide-react";
import {
  EXTRA_TIME,
  STREAM_QUALITIES,
  STREAM_QUALITY_LABELS,
  TEST_PRICE_NAIRA,
  extraTimeChoiceFieldsSchema,
  extraTimeChoiceSchema,
  extraTimeNairaOf,
  formatNaira,
  type ExtraTimeChoice,
  type StreamQuality,
} from "@/contracts/billingContract";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Modal } from "@/components/shared/Modal";
import { SwitchField } from "@/components/shared/SwitchField";
import { cn } from "../../../lib/utils";
import { userProblemOf, type UserProblem } from "../../../lib/userProblem";
import { FormProblem } from "../../account/components/FormProblem";
import { startExtraTimeCheckout } from "../api/billingApi";
import { useBillingStore } from "../billingStore";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { nairaOf } from "../lib/billingFormat";
import { NairaAmount } from "./NairaAmount";
import { TermsAgreement } from "./TermsAgreement";

const QUICK_HOURS = [2, 5, 10, 20];
const VALID_MONTHS = Math.round(EXTRA_TIME.validDays / 30.4);

interface StepperProps {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const Stepper = ({ label, hint, value, min, max, onChange }: StepperProps) => {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-3 py-2.5">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-[13px] font-semibold text-foreground"
        >
          {label}
        </label>
        <span className="text-xs text-subtle-foreground">{hint}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="secondary"
          size="icon-sm"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(clamp(value - 1, min, max))}
        >
          <Minus />
        </Button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(event) => {
            const next = Number.parseInt(event.target.value, 10);
            if (Number.isFinite(next)) onChange(clamp(next, min, max));
          }}
          className="h-7.5 w-14 rounded-md border border-input bg-transparent text-center text-[14px] font-semibold text-foreground tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        />
        <Button
          variant="secondary"
          size="icon-sm"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(clamp(value + 1, min, max))}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
};

interface ExtraTimeDialogProps {
  open: boolean;
  onClose: () => void;
}

const INITIAL_CHOICE: ExtraTimeChoice = {
  hours: 5,
  liveOutputsAtOnce: 2,
  platformsAtOnce: 2,
  quality: "fullHd",
};

/* Pay as you go: pick the time and how big the stream is, see the price, pay once. */
export const ExtraTimeDialog = ({ open, onClose }: ExtraTimeDialogProps) => {
  const [choice, setChoice] = useState<ExtraTimeChoice>(INITIAL_CHOICE);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<UserProblem | null>(null);
  /* TEST PRICES: pay the test price for any choice, on servers that offer it. */
  const testPricesAvailable = useBillingStore(
    (state) => state.overview?.testPricesAvailable === true,
  );
  const [testPriceChosen, setTestPrice] = useState(false);
  const testPrice = testPricesAvailable && testPriceChosen;
  const { rate, loading } = useExchangeRate();

  const update = (change: Partial<ExtraTimeChoice>) =>
    setChoice((current) => {
      const next = { ...current, ...change };
      return {
        ...next,
        platformsAtOnce: Math.min(next.platformsAtOnce, next.liveOutputsAtOnce),
      };
    });

  const total = rate
    ? testPrice
      ? TEST_PRICE_NAIRA
      : extraTimeNairaOf(choice, rate.nairaPerDollar)
    : null;
  const perOutputHour = (quality: StreamQuality) =>
    rate ? nairaOf(EXTRA_TIME.centsPerOutputHour[quality], rate) : null;
  const parsed = (
    testPrice ? extraTimeChoiceFieldsSchema : extraTimeChoiceSchema
  ).safeParse(choice);
  const invalidMessage = parsed.success
    ? null
    : (parsed.error.issues[0]?.message ?? null);
  const outputHours = choice.hours * choice.liveOutputsAtOnce;

  const close = () => {
    if (busy) return;
    setAgreed(false);
    setProblem(null);
    onClose();
  };

  const pay = async () => {
    if (!parsed.success) return;
    setBusy(true);
    setProblem(null);
    try {
      const { url } = await startExtraTimeCheckout(parsed.data, testPrice);
      if (url) window.location.assign(url);
      else setBusy(false);
    } catch (error) {
      setProblem(userProblemOf(error));
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Buy extra streaming time"
      width={540}
      dismissible={!busy}
      footer={
        <>
          <Button variant="ghost" disabled={busy} onClick={close}>
            Not now
          </Button>
          <Button
            disabled={!agreed || !parsed.success || total === null}
            busy={busy}
            onClick={() => void pay()}
          >
            {total === null ? "Pay" : `Pay ${formatNaira(total)}`}
            <ExternalLink />
          </Button>
        </>
      }
    >
      <FormProblem problem={problem} />
      <div className="grid gap-3">
        <p className="m-0 text-[13.5px] text-muted-foreground">
          Works on any plan and lasts {VALID_MONTHS} months.
        </p>

        <div className="grid gap-1.5">
          <span className="text-[13px] font-semibold text-foreground">
            Picture quality
          </span>
          <ToggleGroup
            type="single"
            aria-label="Picture quality"
            value={choice.quality}
            onValueChange={(next) => {
              if ((STREAM_QUALITIES as readonly string[]).includes(next))
                update({ quality: next as StreamQuality });
            }}
            spacing={1}
            className="grid w-full grid-cols-2 gap-2"
          >
            {STREAM_QUALITIES.map((quality) => (
              <ToggleGroupItem
                key={quality}
                value={quality}
                className="h-auto flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left"
              >
                <span className="text-[13px] font-semibold text-foreground">
                  {STREAM_QUALITY_LABELS[quality]}
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  <NairaAmount
                    naira={perOutputHour(quality)}
                    loading={loading}
                  />{" "}
                  per output per hour
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <Stepper
          label="Streaming hours"
          hint={`${EXTRA_TIME.minHours} to ${EXTRA_TIME.maxHours} hours`}
          value={choice.hours}
          min={EXTRA_TIME.minHours}
          max={EXTRA_TIME.maxHours}
          onChange={(hours) => update({ hours })}
        />
        <div className="-mt-1 flex flex-wrap gap-1.5">
          {QUICK_HOURS.map((hours) => (
            <button
              key={hours}
              type="button"
              onClick={() => update({ hours })}
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                choice.hours === hours
                  ? "border-primary bg-foreground/8 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {hours} h
            </button>
          ))}
        </div>
        <Stepper
          label="Live outputs at once"
          hint="All destinations, on all devices"
          value={choice.liveOutputsAtOnce}
          min={1}
          max={EXTRA_TIME.maxOutputs}
          onChange={(liveOutputsAtOnce) => update({ liveOutputsAtOnce })}
        />
        <Stepper
          label="Different platforms at once"
          hint="Such as YouTube and Facebook"
          value={choice.platformsAtOnce}
          min={1}
          max={choice.liveOutputsAtOnce}
          onChange={(platformsAtOnce) => update({ platformsAtOnce })}
        />

        <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl border border-border bg-background/40 px-3.5 py-3">
          <div className="text-[12.5px] leading-snug text-muted-foreground">
            {choice.hours} h x {choice.liveOutputsAtOnce}{" "}
            {choice.liveOutputsAtOnce === 1 ? "output" : "outputs"} ={" "}
            {outputHours} output-hours at{" "}
            <NairaAmount
              naira={perOutputHour(choice.quality)}
              loading={loading}
            />
            <br />
            {testPrice ? (
              `Test price: ${formatNaira(TEST_PRICE_NAIRA)} for this choice.`
            ) : (
              <>
                Minimum{" "}
                <NairaAmount
                  naira={rate ? nairaOf(EXTRA_TIME.minimumCents, rate) : null}
                  loading={loading}
                />
                .
              </>
            )}
          </div>
          <div className="text-right">
            <div className="text-[11px] font-semibold tracking-wide text-subtle-foreground uppercase">
              Total
            </div>
            <NairaAmount
              naira={total}
              loading={loading}
              className="block text-[26px] leading-none font-bold text-foreground tabular-nums"
            />
          </div>
        </div>
        {testPricesAvailable && (
          <div className="rounded-xl border border-dashed border-warning/50 bg-warning/5 px-3">
            <SwitchField
              label={`Testing only: pay ${formatNaira(TEST_PRICE_NAIRA)} for this choice`}
              checked={testPriceChosen}
              onChange={setTestPrice}
            />
          </div>
        )}
        {invalidMessage && (
          <p role="alert" className="m-0 text-[13px] text-warning-foreground">
            {invalidMessage}
          </p>
        )}
        <TermsAgreement
          checked={agreed}
          onChange={setAgreed}
          note="No refunds or credit."
        />
        <p className="m-0 flex items-center gap-1.5 text-xs text-subtle-foreground">
          <Landmark size={13} aria-hidden />
          Card, bank transfer or USSD through Paystack.
        </p>
      </div>
    </Modal>
  );
};
