import type { ReactNode } from "react";
import { Check } from "lucide-react";
import {
  PLAN_LIST,
  PUBLIC_PLAN_LIST,
  STREAM_QUALITY_LABELS,
  TRIAL_PLAN,
  YEARLY_DISCOUNT_PERCENT,
  formatNaira,
  isTestPlan,
  type BillingInterval,
  type Plan,
} from "@/contracts/billingContract";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "../../../lib/utils";
import type { PricingRate } from "../hooks/useExchangeRate";
import { formatSize, planNairaOf } from "../lib/billingFormat";
import { NairaAmount } from "./NairaAmount";

interface IntervalToggleProps {
  value: BillingInterval;
  onChange: (interval: BillingInterval) => void;
}

export const IntervalToggle = ({ value, onChange }: IntervalToggleProps) => (
  <ToggleGroup
    type="single"
    aria-label="Billing period"
    value={value}
    onValueChange={(next) => {
      if (next === "month" || next === "year") onChange(next);
    }}
    spacing={1}
    className="rounded-full border border-border bg-background/50 p-1"
  >
    <ToggleGroupItem
      value="month"
      className="h-8 rounded-full px-4 text-[13px] font-semibold data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
    >
      Monthly
    </ToggleGroupItem>
    <ToggleGroupItem
      value="year"
      className="h-8 rounded-full px-4 text-[13px] font-semibold data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
    >
      Yearly
      <span className="rounded-full bg-success/20 px-1.5 text-[11px] font-bold text-success-foreground">
        Save {YEARLY_DISCOUNT_PERCENT}%
      </span>
    </ToggleGroupItem>
  </ToggleGroup>
);

const hoursLabel = (hours: number) => `${hours} streaming hours a month`;

/* The plan's limits as short lines, in the order people compare them. */
const planFeatures = (plan: Plan): string[] => {
  const { streaming } = plan.limits;
  return [
    hoursLabel(streaming.hoursPerMonth),
    `${streaming.platformsAtOnce} ${streaming.platformsAtOnce === 1 ? "platform" : "different platforms"} at once`,
    `${streaming.liveOutputsAtOnce} live ${streaming.liveOutputsAtOnce === 1 ? "output" : "outputs"} at once`,
    streaming.devicesAtOnce === null
      ? "Stream from any signed-in device"
      : `${streaming.devicesAtOnce} streaming device at a time`,
    `Picture ${STREAM_QUALITY_LABELS[streaming.quality].toLowerCase()}`,
    streaming.reservedCapacity
      ? "Reserved relay capacity on busy Sundays"
      : "Streams on spare relay capacity",
    `${formatSize(plan.limits.storageBytes)} cloud storage`,
    `Files up to ${formatSize(plan.limits.maxFileBytes)}`,
    `${plan.limits.signedInDevices} signed-in devices`,
  ];
};

interface PlanCardProps {
  plan: Plan;
  interval: BillingInterval;
  pricing: PricingRate;
  highlighted: boolean;
  badge?: string;
  action: ReactNode;
}

const PlanCard = ({
  plan,
  interval,
  pricing,
  highlighted,
  badge,
  action,
}: PlanCardProps) => {
  const price = plan.prices[interval];
  const { rate } = pricing;
  const paidPlan = plan.id === "free" ? null : plan.id;
  const naira =
    price === 0
      ? 0
      : rate && paidPlan
        ? planNairaOf(paidPlan, interval, rate)
        : null;
  /* Twelve monthly payments less the yearly price; the test plan has none. */
  const yearlySaving =
    interval === "year" && paidPlan && !isTestPlan(paidPlan) && rate
      ? planNairaOf(paidPlan, "month", rate) * 12 -
        planNairaOf(paidPlan, "year", rate)
      : null;
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-2xl border p-4.5",
        highlighted
          ? "border-primary bg-card"
          : isTestPlan(plan.id)
            ? "border-dashed border-warning/50 bg-warning/5"
            : "border-border bg-card/70",
      )}
    >
      {badge && (
        <span className="absolute -top-2.5 left-4.5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-primary-foreground uppercase">
          {badge}
        </span>
      )}
      <h3 className="m-0 text-[17px] font-semibold text-foreground">
        {plan.name}
      </h3>
      <p className="mt-1 mb-3.5 min-h-10 text-[13px] leading-snug text-muted-foreground">
        {plan.tagline}
      </p>
      <div className="mb-1 flex items-baseline gap-1">
        <NairaAmount
          naira={naira}
          loading={pricing.loading}
          className="text-[32px] leading-none font-bold tracking-tight text-foreground tabular-nums"
        />
        <span className="text-[13px] text-muted-foreground">
          {price === 0 ? "forever" : interval === "month" ? "/month" : "/year"}
        </span>
      </div>
      <p className="mt-0 mb-4 min-h-4.5 text-xs text-subtle-foreground">
        {price === 0
          ? "No card needed"
          : yearlySaving !== null && yearlySaving > 0
            ? `Save ${formatNaira(yearlySaving)} a year`
            : null}
      </p>
      <div className="mb-4">{action}</div>
      <ul className="m-0 grid list-none gap-2 p-0">
        {planFeatures(plan).map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2 text-[13px] leading-snug text-foreground/90"
          >
            <Check
              size={15}
              aria-hidden
              className="mt-px shrink-0 text-primary"
            />
            {feature}
          </li>
        ))}
      </ul>
    </article>
  );
};

interface PlanCatalogProps {
  interval: BillingInterval;
  pricing: PricingRate;
  /* The plan to ring, such as the one the account is on. */
  highlight?: Plan["id"];
  actionFor: (plan: Plan) => ReactNode;
  badgeFor?: (plan: Plan) => string | undefined;
  /* TEST PRICES: also list the test plan. */
  includeTestPlan?: boolean;
}

export const PlanCatalog = ({
  interval,
  pricing,
  highlight = TRIAL_PLAN,
  actionFor,
  badgeFor,
  includeTestPlan = false,
}: PlanCatalogProps) => (
  <div className="grid gap-4 pt-2.5 sm:grid-cols-2 xl:grid-cols-4">
    {(includeTestPlan ? PLAN_LIST : PUBLIC_PLAN_LIST).map((plan) => (
      <PlanCard
        key={plan.id}
        plan={plan}
        interval={interval}
        pricing={pricing}
        highlighted={plan.id === highlight}
        badge={
          badgeFor?.(plan) ?? (isTestPlan(plan.id) ? "Testing only" : undefined)
        }
        action={actionFor(plan)}
      />
    ))}
  </div>
);
