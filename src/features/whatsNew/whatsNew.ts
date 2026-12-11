const STORAGE_KEY = "gospelstudio:whats-new-seen";

/* The release whose notes this device has seen, or null. */
export const loadSeenRelease = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export const saveSeenRelease = (releaseId: string): void => {
  try {
    localStorage.setItem(STORAGE_KEY, releaseId);
  } catch {}
};

interface WhatsNewState {
  releaseId: string;
  seenRelease: string | null;
  /* The app has loaded the user's preferences. */
  ready: boolean;
  /* The user finished the welcome tour some time before. */
  onboarded: boolean;
  /* The welcome tour is open now. */
  guideOpen: boolean;
}

/* Returning users see each release's notes once. New users get the welcome tour instead. */
export const shouldShowWhatsNew = ({
  releaseId,
  seenRelease,
  ready,
  onboarded,
  guideOpen,
}: WhatsNewState): boolean =>
  ready && onboarded && !guideOpen && seenRelease !== releaseId;

/* A few pixels of slack, since browsers round scroll positions. */
const END_SLACK_PX = 8;

export const isScrolledToEnd = ({
  scrollTop,
  clientHeight,
  scrollHeight,
}: {
  scrollTop: number;
  clientHeight: number;
  scrollHeight: number;
}): boolean => scrollTop + clientHeight >= scrollHeight - END_SLACK_PX;
