import { Link } from "react-router-dom";
import { CreditCard, Hourglass } from "lucide-react";
import { PLANS } from "@/contracts/billingContract";
import { cn } from "../../../lib/utils";
import routes from "../../../routes";
import { useBillingStore } from "../billingStore";
import { daysLeftLabel, trialDaysLeft } from "../lib/billingFormat";

const URGENT_DAYS = 3;

interface PlanStatusChipProps {
  compact: boolean;
}

/* The one billing note the header carries: days left of the free trial, or a payment that needs attention. Nothing shows on a plan in good standing. */
export const PlanStatusChip = ({ compact }: PlanStatusChipProps) => {
  const overview = useBillingStore((state) => state.overview);
  if (!overview) return null;

  if (overview.subscription?.status === "past_due")
    return (
      <Link
        to={routes.billing()}
        title="The last payment didn't go through. Update your card to keep your plan."
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/14 px-3 text-[12.5px] font-semibold text-destructive-soft no-underline hover:bg-destructive/22"
      >
        <CreditCard size={14} aria-hidden />
        {compact ? "Payment" : "Payment due"}
      </Link>
    );

  if (overview.source !== "trial" || !overview.trialEndsAt) return null;
  const days = trialDaysLeft(overview.trialEndsAt);
  const urgent = days <= URGENT_DAYS;
  const planName = PLANS[overview.plan].name;
  const label = daysLeftLabel(days);

  return (
    <Link
      to={routes.billing()}
      title={`Free ${planName} trial: ${label.toLowerCase()}. Choose a plan to keep ${planName} features.`}
      aria-label={`Free ${planName} trial, ${label.toLowerCase()}. Open billing.`}
      className={cn(
        "group inline-flex h-8 shrink-0 items-center gap-2 rounded-full border pr-1 pl-2.5 text-[12.5px] font-semibold no-underline transition-colors",
        urgent
          ? "border-warning/45 bg-warning/14 text-warning-foreground hover:bg-warning/22"
          : "border-primary bg-foreground/7 text-primary hover:bg-foreground/8",
      )}
    >
      <Hourglass size={14} aria-hidden />
      {!compact && <span>Trial</span>}
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-[11.5px] font-bold tabular-nums",
          urgent
            ? "bg-warning text-black"
            : "bg-primary text-primary-foreground",
        )}
      >
        {compact ? `${days}d` : label}
      </span>
    </Link>
  );
};
