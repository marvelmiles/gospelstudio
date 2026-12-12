import {
  PLANS,
  type BillingInterval,
  type BillingOverview,
  type PaidPlanId,
} from "@/contracts/billingContract";
import { startCheckout } from "../api/billingApi";
import { planPriceLabel } from "../lib/billingFormat";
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
const textOf = (overview: BillingOverview, choice: PlanChoice): DialogText => {
  const name = PLANS[choice.plan].name;
  const price = planPriceLabel(choice.plan, choice.interval);
  const { subscription } = overview;
  const renews = `It renews every ${choice.interval} at the same price until you cancel.`;

  if (overview.source === "subscription" && subscription?.status === "past_due")
    return {
      title: `Pay for ${name} ${INTERVAL_NAMES[choice.interval]}`,
      points: [
        `You pay ${price} today and ${name} runs from today.`,
        "The plan whose payment failed ends, so it isn't charged again.",
        renews,
      ],
      confirmLabel: "Pay by card",
    };

  if (overview.source === "subscription" && subscription) {
    const current = `${PLANS[subscription.plan].name} ${INTERVAL_NAMES[subscription.interval]}`;
    return {
      title: `Upgrade to ${name} ${INTERVAL_NAMES[choice.interval]}`,
      points: [
        `You pay ${price} today and ${name} starts straight away.`,
        `Your ${current} plan ends as soon as you pay. Time left on it isn't refunded and its usage doesn't carry over.`,
        renews,
      ],
      confirmLabel: "Pay and upgrade",
    };
  }

  return {
    title: `Choose ${name}`,
    points: [
      overview.source === "trial"
        ? `You pay ${price} today. This ends your free trial.`
        : `You pay ${price} today.`,
      renews,
      "Cancelling stops the next payment. No refund for the period paid.",
    ],
    confirmLabel: "Pay by card",
  };
};

interface PlanCheckoutDialogProps {
  overview: BillingOverview;
  choice: PlanChoice | null;
  onClose: () => void;
}

/* Buying, upgrading or replacing an unpaid plan: what it means and how it is billed, the terms tick, then the card checkout. */
export const PlanCheckoutDialog = ({
  overview,
  choice,
  onClose,
}: PlanCheckoutDialogProps) => {
  const text = choice ? textOf(overview, choice) : null;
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
      start={() => {
        if (!choice) throw new Error("No plan was chosen.");
        return startCheckout({ kind: "plan", ...choice });
      }}
      onClose={onClose}
    />
  );
};
