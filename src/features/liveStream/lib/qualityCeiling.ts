import type { StreamQuality } from "@/contracts/billingContract";
import { useBillingStore } from "../../billing/billingStore";

/* The highest picture the account's plan streams. Extra time carries its own quality, so nothing is held back while a stream would use it. */
export const usePlanQualityCeiling = (): StreamQuality | null =>
  useBillingStore((state) => {
    const overview = state.overview;
    if (!overview || overview.streamingMeter.kind !== "plan") return null;
    return overview.limits.quality;
  });
