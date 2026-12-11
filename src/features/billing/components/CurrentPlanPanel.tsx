import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CreditCard,
  FileText,
  Gauge,
  TrendingUp,
} from "lucide-react";
import {
  PLANS,
  TRIAL_DAYS,
  type BillingOverview,
} from "@/contracts/billingContract";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Panel } from "@/components/shared/Panel";
import { cn } from "../../../lib/utils";
import routes from "../../../routes";
import { daysLeft, nextPriceLine, planStatusLine } from "../lib/billingFormat";

const SOURCE_LABELS: Record<BillingOverview["source"], string> = {
  free: "Free plan",
  trial: "Free trial",
  subscription: "Paid plan",
};

/* "Visa \u2022\u2022\u2022\u2022 4081" */
const cardLabel = ({ brand, last4 }: { brand: string; last4: string }) =>
  `${brand.charAt(0).toUpperCase()}${brand.slice(1)} \u2022\u2022\u2022\u2022 ${last4}`;

interface CurrentPlanPanelProps {
  overview: BillingOverview;
  onCancelPlan: () => void;
  /* Pays for the plan again now, after its renewal failed. */
  onPayNow: () => void;
}

export const CurrentPlanPanel = ({
  overview,
  onCancelPlan,
  onPayNow,
}: CurrentPlanPanelProps) => {
  const plan = PLANS[overview.plan];
  const subscription =
    overview.source === "subscription" ? overview.subscription : null;
  const trialLeft =
    overview.source === "trial" && overview.trialEndsAt
      ? daysLeft(overview.trialEndsAt)
      : null;
  const canCancel = subscription !== null && !subscription.cancelAtPeriodEnd;
  /* Nothing is above Ministry yearly, so there is nothing to upgrade to. */
  const isTopPlan =
    subscription?.plan === "ministry" && subscription.interval === "year";
  const isPastDue = subscription?.status === "past_due";
  const priceNotice = subscription ? nextPriceLine(subscription) : null;

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-[1_1_280px]">
          <span
            className={cn(
              "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
              overview.source === "free"
                ? "bg-foreground/8 text-muted-foreground"
                : "bg-foreground/7 text-primary",
            )}
          >
            {SOURCE_LABELS[overview.source]}
          </span>
          <h2 className="mt-2 mb-1 text-[26px] leading-tight font-bold text-foreground">
            {plan.name}
          </h2>
          <p className="m-0 text-[13.5px] text-muted-foreground">
            {planStatusLine(overview)}
          </p>
          {priceNotice && (
            <p className="mt-1.5 mb-0 flex items-center gap-1.5 text-xs text-warning-foreground">
              <TrendingUp size={13} aria-hidden />
              {priceNotice}
            </p>
          )}
          {subscription && overview.card && (
            <p className="mt-1.5 mb-0 flex items-center gap-1.5 text-xs text-subtle-foreground">
              <CreditCard size={13} aria-hidden />
              Renews on {cardLabel(overview.card)}
            </p>
          )}
          {trialLeft !== null && (
            <div className="mt-3 max-w-90">
              <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                <span>
                  Day {Math.min(TRIAL_DAYS, TRIAL_DAYS - trialLeft + 1)} of{" "}
                  {TRIAL_DAYS}
                </span>
                <span className="tabular-nums">{trialLeft} left</span>
              </div>
              <Progress
                value={((TRIAL_DAYS - trialLeft) / TRIAL_DAYS) * 100}
                aria-label="Trial days used"
              />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {isPastDue && (
            <Button onClick={onPayNow}>
              <CreditCard />
              Pay now
            </Button>
          )}
          <Button
            variant={isTopPlan || isPastDue ? "secondary" : "default"}
            asChild
          >
            <Link to={routes.pricing()}>
              <ArrowUpRight />
              {isTopPlan ? "See plans" : "Upgrade plan"}
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to={routes.usage()}>
              <Gauge />
              Usage
            </Link>
          </Button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-3 text-xs">
        <Link
          to={routes.billingTerms()}
          className="inline-flex items-center gap-1.5 font-semibold text-primary no-underline hover:underline"
        >
          <FileText size={13} aria-hidden />
          Billing terms
        </Link>
        {canCancel && (
          <button
            type="button"
            onClick={onCancelPlan}
            className="cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-destructive-soft hover:underline"
          >
            Cancel plan
          </button>
        )}
      </div>
    </Panel>
  );
};
