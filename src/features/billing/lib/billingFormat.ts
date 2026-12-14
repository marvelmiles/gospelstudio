import {
  PLANS,
  TRIAL_DAYS,
  formatUsd,
  type BillingInterval,
  type BillingOverview,
  type PaidPlanId,
} from "@/contracts/billingContract";

const DAY_MS = 24 * 60 * 60 * 1000;

/* Whole days left, counting a part day as a day, so the last day reads "1 day left". Matches the API's count in its emails. */
export const daysLeft = (until: string, now: number = Date.now()): number =>
  Math.max(0, Math.ceil((new Date(until).getTime() - now) / DAY_MS));

/* Never more than the trial itself: a device whose clock runs behind the API's would otherwise round a new trial up to an extra day. */
export const trialDaysLeft = (
  trialEndsAt: string,
  now: number = Date.now(),
): number => Math.min(TRIAL_DAYS, daysLeft(trialEndsAt, now));

export const daysLeftLabel = (days: number): string =>
  days === 0 ? "Ends today" : `${days} ${days === 1 ? "day" : "days"} left`;

/* Streaming time reads as hours and minutes; under a minute shows as "0 min" rather than seconds, which nobody plans by. */
export const formatStreamingTime = (seconds: number): string => {
  const totalMinutes = Math.floor(Math.max(0, seconds) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
};

const INTERVAL_WORDS: Record<BillingInterval, string> = {
  month: "month",
  year: "year",
};

export const planPriceLabel = (
  plan: PaidPlanId,
  interval: BillingInterval,
): string =>
  `${formatUsd(PLANS[plan].prices[interval])}/${INTERVAL_WORDS[interval]}`;

export const usagePercent = (used: number, allowance: number): number =>
  allowance <= 0 ? 100 : Math.min(100, (used / allowance) * 100);

export const formatLongDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/* One line on what plan the account is on and why, for the header of the Billing page. */
export const planStatusLine = (
  overview: BillingOverview,
  now: number = Date.now(),
): string => {
  const { subscription } = overview;
  if (overview.source === "trial" && overview.trialEndsAt)
    return `Free ${PLANS[overview.plan].name} trial. ${daysLeftLabel(trialDaysLeft(overview.trialEndsAt, now))}; then the account moves to Free unless you choose a plan.`;
  if (overview.source === "subscription" && subscription) {
    const end = subscription.currentPeriodEnd
      ? formatLongDate(subscription.currentPeriodEnd)
      : null;
    if (subscription.cancelAtPeriodEnd)
      return end
        ? `Cancelled. ${PLANS[subscription.plan].name} stays on until ${end}, then the account moves to Free.`
        : "Cancelled. The account moves to Free at the end of the paid period.";
    if (subscription.status === "past_due")
      return "The last payment didn't go through. Bachs tries again over the next few days. Update your card to keep your plan.";
    return end
      ? `Renews on ${end} at ${planPriceLabel(subscription.plan, subscription.interval)}.`
      : `Billed at ${planPriceLabel(subscription.plan, subscription.interval)}.`;
  }
  return "The Free plan. Choose a plan for more streaming, storage and devices.";
};

const MEGABYTE = 1024 * 1024;
const GIGABYTE = 1024 * MEGABYTE;

const trimmed = (value: number): string =>
  value.toFixed(value >= 10 || Number.isInteger(value) ? 0 : 1);

/* Sizes as plans state them: "25 GB", "500 MB", "1.4 GB". */
export const formatSize = (bytes: number): string => {
  if (bytes >= GIGABYTE) return `${trimmed(bytes / GIGABYTE)} GB`;
  if (bytes >= MEGABYTE) return `${trimmed(bytes / MEGABYTE)} MB`;
  return bytes > 0 ? "Under 1 MB" : "0 MB";
};
