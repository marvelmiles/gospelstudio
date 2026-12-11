import {
  PLANS,
  PRICE_NOTICE_DAYS,
  formatNaira,
  type BillingInterval,
  type BillingOverview,
  type ExchangeRate,
  type PaidPlanId,
} from "@/contracts/billingContract";
import { startCheckout } from "../api/billingApi";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { planNairaOf } from "../lib/billingFormat";
import { CheckoutDialog } from "./CheckoutDialog";

export interface PlanChoice {
  plan: PaidPlanId;
  interval: BillingInterval;
}

interface DialogText {
  title: string;
  points: string[];
  confirmLabel: string;
}

const INTERVAL_NAMES: Record<BillingInterval, string> = {
  month: "monthly",
  year: "yearly",
};

/* What confirming will do, in plain words: what is charged today, when the plan starts, and what happens to the current one. */
const textOf = (
  overview: BillingOverview,
  choice: PlanChoice,
  rate: ExchangeRate | null,
): DialogText => {
  const name = PLANS[choice.plan].name;
  const naira = rate
    ? formatNaira(planNairaOf(choice.plan, choice.interval, rate))
    : null;
  const charge = naira ?? "the plan price";
  const renews = `Renews ${INTERVAL_NAMES[choice.interval]} at ${naira ?? "the same price"}. Any price change is emailed at least ${PRICE_NOTICE_DAYS[choice.interval]} days ahead.`;
  const confirmLabel = naira ? `Pay ${naira}` : "Pay";
  const { subscription } = overview;

  if (overview.source === "subscription" && subscription?.status === "past_due")
    return {
      title: `Pay for ${name} ${INTERVAL_NAMES[choice.interval]}`,
      points: [`You pay ${charge} today and ${name} runs from today.`, renews],
      confirmLabel,
    };

  if (overview.source === "subscription" && subscription) {
    const current = `${PLANS[subscription.plan].name} ${INTERVAL_NAMES[subscription.interval]}`;
    return {
      title: `Upgrade to ${name} ${INTERVAL_NAMES[choice.interval]}`,
      points: [
        `You pay ${charge} today and ${name} starts at once.`,
        `Your ${current} plan ends when you pay, with no refund for the time left.`,
        renews,
      ],
      confirmLabel,
    };
  }

  return {
    title: `Choose ${name}`,
    points: [
      overview.source === "trial"
        ? `You pay ${charge} today. This ends your free trial.`
        : `You pay ${charge} today.`,
      renews,
      "Cancel any time. No refund for the period paid.",
    ],
    confirmLabel,
  };
};

interface PlanCheckoutDialogProps {
  overview: BillingOverview;
  choice: PlanChoice | null;
  onClose: () => void;
}

/* Buying, upgrading or paying again for a plan: what it means and how it is billed, the terms tick, then the card checkout. */
export const PlanCheckoutDialog = ({
  overview,
  choice,
  onClose,
}: PlanCheckoutDialogProps) => {
  const { rate } = useExchangeRate();
  const text = choice ? textOf(overview, choice, rate) : null;
  return (
    <CheckoutDialog
      open={choice !== null}
      title={text?.title ?? ""}
      summary={
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5">
          {text?.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      }
      confirmLabel={text?.confirmLabel ?? ""}
      ready={rate !== null}
      start={() => {
        if (!choice) throw new Error("No plan was chosen.");
        return startCheckout({ kind: "plan", ...choice });
      }}
      onClose={onClose}
    />
  );
};
