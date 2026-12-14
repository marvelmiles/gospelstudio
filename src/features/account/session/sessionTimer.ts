/* setTimeout takes at most a 32-bit delay, about 24 days; anything longer would fire at once. */
const LONGEST_DELAY_MS = 2 ** 31 - 1;

let stopWatching: (() => void) | null = null;

export const stopWatchingSessionEnd = (): void => {
  stopWatching?.();
  stopWatching = null;
};

/* Timers stand still while a computer sleeps, so the time is also checked whenever the app comes back into view. */
export const watchSessionEnd = (
  sessionEndsAt: number | undefined,
  checkSession: () => void,
): void => {
  stopWatchingSessionEnd();
  if (sessionEndsAt === undefined) return;
  const delayMs = Math.max(0, sessionEndsAt - Date.now());
  const timer = window.setTimeout(
    checkSession,
    Math.min(delayMs, LONGEST_DELAY_MS),
  );
  const checkWhenVisible = () => {
    if (document.visibilityState === "visible") checkSession();
  };
  document.addEventListener("visibilitychange", checkWhenVisible);
  stopWatching = () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", checkWhenVisible);
  };
};
