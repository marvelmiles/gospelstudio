import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { ACTIVITY_REPORT_MINUTES } from "@/contracts/activityContract";
import { ANALYTICS_EVENTS } from "@/contracts/analyticsEvents";
import { isAccountsAvailable } from "../../lib/apiServer";
import { isAnalyticsOptedOut } from "../../lib/analytics/analyticsConsent";
import { subscribeToTrackedEvents } from "../../lib/analytics/trackEvent";
import { useStore } from "../../store/useStore";
import { useAuthStore } from "../account/session/authStore";
import { shareArea } from "../realtime/realtimeConnection";
import { sendActivityReport } from "./activityApi";
import { createActivityRecorder } from "./activityRecorder";
import { currentAreaOf } from "./appArea";
import { currentDeviceKind } from "./deviceKind";

const MINUTE_MS = 60 * 1000;
const FLUSH_AT_EVENT_COUNT = 50;

const isVisible = (): boolean => document.visibilityState === "visible";

/* Reports which parts of the app a signed-in account uses and for how long, for GospelStudio's own admin records. */
export const useActivityReporting = (): void => {
  const status = useAuthStore((state) => state.status);
  const accountId = useAuthStore((state) => state.account?.id ?? null);
  const { pathname } = useLocation();
  const isPresenting = useStore((state) => Boolean(state.presentation));
  const area = currentAreaOf(pathname, isPresenting);
  const areaRef = useRef(area);

  useEffect(() => {
    areaRef.current = area;
    shareArea(area);
  }, [area]);

  useEffect(() => {
    if (!isAccountsAvailable() || status !== "signedIn" || !accountId) return;

    const recorder = createActivityRecorder({
      send: sendActivityReport,
      deviceKind: currentDeviceKind,
      isOptedOut: isAnalyticsOptedOut,
      now: () => new Date(),
    });
    const flushOnLeave = () => void recorder.flush({ keepalive: true });
    const onVisibilityChange = () => {
      if (!isVisible()) flushOnLeave();
    };

    const minuteTimer = window.setInterval(() => {
      if (!isVisible()) return;
      recorder.recordMinute(areaRef.current);
      if (recorder.minutesSinceFlush() >= ACTIVITY_REPORT_MINUTES)
        void recorder.flush();
    }, MINUTE_MS);

    const stopListening = subscribeToTrackedEvents((event) => {
      recorder.recordEvent(event, ANALYTICS_EVENTS[event].feature);
      if (recorder.queuedEventCount() >= FLUSH_AT_EVENT_COUNT)
        void recorder.flush();
    });

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", flushOnLeave);
    void recorder.flush({ heartbeat: true });

    return () => {
      window.clearInterval(minuteTimer);
      stopListening();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", flushOnLeave);
    };
  }, [status, accountId]);
};
