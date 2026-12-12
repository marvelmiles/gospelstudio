import { create } from "zustand";
import type { BillingOverview } from "@/contracts/billingContract";
import { fetchBillingOverview, syncBillingOverview } from "./api/billingApi";

interface BillingState {
  overview: BillingOverview | null;
  /* When the overview was last read, so a page can tell a fresh answer from one kept from earlier. */
  loadedAt: number | null;
}

export const useBillingStore = create<BillingState>()(() => ({
  overview: null,
  loadedAt: null,
}));

let pending: Promise<BillingOverview | null> | null = null;

const load = (
  read: () => Promise<BillingOverview>,
): Promise<BillingOverview | null> => {
  pending ??= read()
    .then(
      (overview) => {
        setBillingOverview(overview);
        return overview;
      },
      () => useBillingStore.getState().overview,
    )
    .finally(() => {
      pending = null;
    });
  return pending;
};

/* Reads the plan again. Calls made while one is on its way share it, so the header, pages and dialogs never send a burst. */
export const refreshBilling = (): Promise<BillingOverview | null> =>
  load(fetchBillingOverview);

/* Like refreshBilling, but the API first checks recent checkouts and subscriptions with Bachs: for the Billing page and after checkout. */
export const syncBilling = (): Promise<BillingOverview | null> =>
  load(syncBillingOverview);

export const setBillingOverview = (overview: BillingOverview): void =>
  useBillingStore.setState({ overview, loadedAt: Date.now() });

export const forgetBilling = (): void =>
  useBillingStore.setState({ overview: null, loadedAt: null });
