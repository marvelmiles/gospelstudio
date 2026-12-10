import { useCallback, useEffect, useState } from "react";
import type { UsageReport } from "@/contracts/billingContract";
import { userProblemOf, type UserProblem } from "../../../lib/userProblem";
import { fetchUsage } from "../api/billingApi";
import { useBillingStore } from "../billingStore";

/* Live time is reported by the relay every half minute, so the page reads it again about that often while it is on screen. */
const REFRESH_MS = 30_000;

interface UsageReportState {
  report: UsageReport | null;
  problem: UserProblem | null;
  reload: () => void;
}

export const useUsageReport = (enabled: boolean): UsageReportState => {
  const [report, setReport] = useState<UsageReport | null>(null);
  const [problem, setProblem] = useState<UserProblem | null>(null);
  const [version, setVersion] = useState(0);
  const billingLoadedAt = useBillingStore((state) => state.loadedAt);
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    if (!enabled) return;
    let isCurrent = true;
    fetchUsage().then(
      (next) => {
        if (!isCurrent) return;
        setReport(next);
        setProblem(null);
      },
      (error: unknown) => {
        if (isCurrent) setProblem(userProblemOf(error));
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [enabled, version, billingLoadedAt]);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") reload();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [enabled, reload]);

  return { report, problem, reload };
};
