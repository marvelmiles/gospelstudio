import { create } from "zustand";
import { registerSW } from "virtual:pwa-register";
import { APP_NAME } from "../../lib/appInfo";
import {
  whenWorkIsDone,
  workInProgressAnywhere,
  type WorkLabel,
} from "../../lib/workInProgress";
import { reminderDelayAfter } from "./updateReminders";

const POLL_INTERVAL_MS = 60 * 60 * 1000;
/* If the new version has not taken over by then, reloading still brings it in. */
const RELOAD_FALLBACK_MS = 5000;

interface AppUpdateState {
  /** The update notice is on screen. */
  isNoticeOpen: boolean;
  /** How many times Later has been pressed for this update. */
  laterCount: number;
  /** Update now was pressed and the page is about to reload. */
  isUpdating: boolean;
  /** What stopped the last Update now, until the user tries again or picks Later. */
  blockedBy: WorkLabel[];
}

export const useAppUpdateStore = create<AppUpdateState>()(() => ({
  isNoticeOpen: false,
  laterCount: 0,
  isUpdating: false,
  blockedBy: [],
}));

let registration: ServiceWorkerRegistration | null = null;
let activateUpdate: (() => Promise<void>) | null = null;
let reminderTimer: number | undefined;

const checkForUpdate = async (
  current: ServiceWorkerRegistration,
): Promise<void> => {
  try {
    await current.update();
  } catch {}
};

const keepChecking = (current: ServiceWorkerRegistration): void => {
  setInterval(() => void checkForUpdate(current), POLL_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void checkForUpdate(current);
  });
};

/* The old version's files are gone once the new one takes over, so every open tab has to follow. The first visit takes over too, with nothing to reload. */
const reloadAfterUpdate = (): void => {
  const { serviceWorker } = navigator as Partial<Navigator>;
  if (!serviceWorker) return;
  let isControlled = serviceWorker.controller !== null;
  serviceWorker.addEventListener("controllerchange", () => {
    if (isControlled)
      void whenWorkIsDone().then(() => window.location.reload());
    isControlled = true;
  });
};

const showNotice = (): void =>
  useAppUpdateStore.setState({ isNoticeOpen: true });

export const startAppUpdates = (): void => {
  reloadAfterUpdate();
  activateUpdate = registerSW({
    immediate: true,
    onNeedRefresh: () => {
      window.clearTimeout(reminderTimer);
      useAppUpdateStore.setState({
        isNoticeOpen: true,
        laterCount: 0,
        blockedBy: [],
      });
    },
    onOfflineReady: () => console.info(`[${APP_NAME}] Ready to work offline.`),
    onRegisteredSW: (_url, registered) => {
      if (!registered) return;
      registration = registered;
      keepChecking(registered);
    },
    onRegisterError: (error) =>
      console.error(`[${APP_NAME}] Service worker registration failed:`, error),
  });
};

export type LaterOutcome = "reminding" | "no-more-reminders";

/** Closes the notice and brings it back later, a few times at most. */
export const remindAboutUpdateLater = (): LaterOutcome => {
  window.clearTimeout(reminderTimer);
  const laterCount = useAppUpdateStore.getState().laterCount + 1;
  useAppUpdateStore.setState({
    isNoticeOpen: false,
    laterCount,
    blockedBy: [],
  });
  const delay = reminderDelayAfter(laterCount);
  if (delay === null) return "no-more-reminders";
  reminderTimer = window.setTimeout(showNotice, delay);
  return "reminding";
};

/** Switches every open tab to the new version, which reloads them. While anything would be interrupted, records what it is instead and changes nothing. */
export const applyAppUpdate = async (): Promise<void> => {
  const work = await workInProgressAnywhere();
  if (work.length > 0) {
    useAppUpdateStore.setState({ blockedBy: work });
    return;
  }

  window.clearTimeout(reminderTimer);
  useAppUpdateStore.setState({ isUpdating: true, blockedBy: [] });
  window.setTimeout(() => window.location.reload(), RELOAD_FALLBACK_MS);
  /* Another tab may have switched already, leaving nothing waiting: a reload is all this one needs. */
  if (registration?.waiting && activateUpdate) await activateUpdate();
  else window.location.reload();
};
