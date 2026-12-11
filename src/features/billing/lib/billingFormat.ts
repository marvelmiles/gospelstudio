import {
  PLANS,
  formatNaira,
  nairaPriceOf,
  planNairaPriceOf,
  type BillingInterval,
  type ExchangeRate,
  type BillingOverview,
  type PaidPlanId,
  type SubscriptionView,
} from "@/contracts/billingContract";

const DAY_MS = 24 * 60 * 60 * 1000;

/* Whole days left, counting a part day as a day, so the last day reads "1 day left". Matches the API's count in its emails. */
export const daysLeft = (until: string, now: number = Date.now()): number =>
  Math.max(0, Math.ceil((new Date(until).getTime() - now) / DAY_MS));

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

/* A catalogue price in whole naira at the pricing rate. */
export const nairaOf = (usdCents: number, rate: ExchangeRate): number =>
  nairaPriceOf(usdCents, rate.nairaPerDollar);

export const nairaLabel = (usdCents: number, rate: ExchangeRate): string =>
  formatNaira(nairaOf(usdCents, rate));

export const planNairaOf = (
  plan: PaidPlanId,
  interval: BillingInterval,
  rate: ExchangeRate,
): number => planNairaPriceOf(plan, interval, rate.nairaPerDollar);

/* "\u20a69,502/month", from an amount in kobo. */
export const perIntervalLabel = (
  amountKobo: number,
  interval: BillingInterval,
): string => `${formatNaira(amountKobo / 100)}/${INTERVAL_WORDS[interval]}`;

/* An announced price rise, such as "From 11 January 2027: \u20a610,551/month." */
export const nextPriceLine = (subscription: SubscriptionView): string | null =>
  subscription.nextPrice && !subscription.cancelAtPeriodEnd
    ? `New price from ${formatLongDate(subscription.nextPrice.from)}: ${perIntervalLabel(subscription.nextPrice.amountKobo, subscription.interval)}.`
    : null;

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
    return `Free ${PLANS[overview.plan].name} trial. ${daysLeftLabel(daysLeft(overview.trialEndsAt, now))}; then the account moves to Free unless you choose a plan.`;
  if (overview.source === "subscription" && subscription) {
    const end = subscription.currentPeriodEnd
      ? formatLongDate(subscription.currentPeriodEnd)
      : null;
    if (subscription.cancelAtPeriodEnd)
      return end
        ? `Cancelled. ${PLANS[subscription.plan].name} stays on until ${end}, then the account moves to Free.`
        : "Cancelled. The account moves to Free at the end of the paid period.";
    if (subscription.status === "past_due")
      return "The last payment didn't go through. Pay now to keep your plan.";
    const price =
      subscription.priceKobo === null
        ? null
        : perIntervalLabel(subscription.priceKobo, subscription.interval);
    if (end)
      return price ? `Renews on ${end} at ${price}.` : `Renews on ${end}.`;
    return price ? `Billed at ${price}.` : "Paid plan.";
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
