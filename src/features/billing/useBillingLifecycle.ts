import { useEffect } from "react";
import { useAuthStore } from "../account/session/authStore";
import { onRealtime } from "../realtime/realtimeEvents";
import { forgetBilling, refreshBilling, useBillingStore } from "./billingStore";

/* A trial ends and a period renews on its own, so the plan is read again when the app comes back into view after a while. */
const STALE_AFTER_MS = 10 * 60 * 1000;

const refreshIfStale = (): void => {
  if (document.visibilityState !== "visible") return;
  const { loadedAt } = useBillingStore.getState();
  if (loadedAt === null || Date.now() - loadedAt > STALE_AFTER_MS)
    void refreshBilling();
};

/* Keeps the plan the header and pages show in step with the account: read on sign-in, and again whenever another device or a payment changes it. */
export const useBillingLifecycle = (): void => {
  const status = useAuthStore((state) => state.status);
  const accountId = useAuthStore((state) => state.account?.id ?? null);

  useEffect(() => {
    if (status !== "signedIn" || !accountId) {
      forgetBilling();
      return;
    }
    void refreshBilling();
    const stopBilling = onRealtime("billingChanged", () => {
      void refreshBilling();
    });
    const stopConnected = onRealtime("connected", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);
    const timer = window.setInterval(refreshIfStale, STALE_AFTER_MS);
    return () => {
      stopBilling();
      stopConnected();
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.clearInterval(timer);
    };
  }, [status, accountId]);
};
