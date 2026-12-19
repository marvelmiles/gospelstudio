import { create } from "zustand";
import { registerSW } from "virtual:pwa-register";
import { APP_NAME } from "../../lib/appInfo";
import {
  isWorkInProgressAnywhere,
  whenWorkIsDone,
} from "../../lib/workInProgress";

const POLL_INTERVAL_MS = 60 * 60 * 1000;

interface AppUpdateState {
  /** A new version is downloaded and waits for the user. */
  isReady: boolean;
}

export const useAppUpdateStore = create<AppUpdateState>()(() => ({
  isReady: false,
}));

const checkForUpdate = async (
  registration: ServiceWorkerRegistration,
): Promise<void> => {
  try {
    await registration.update();
  } catch {}
};

const keepChecking = (registration: ServiceWorkerRegistration): void => {
  setInterval(() => void checkForUpdate(registration), POLL_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible")
      void checkForUpdate(registration);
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

let activateUpdate: (() => Promise<void>) | null = null;

export const startAppUpdates = (): void => {
  reloadAfterUpdate();
  activateUpdate = registerSW({
    immediate: true,
    onNeedRefresh: () => useAppUpdateStore.setState({ isReady: true }),
    onOfflineReady: () => console.info(`[${APP_NAME}] Ready to work offline.`),
    onRegisteredSW: (_url, registration) => {
      if (registration) keepChecking(registration);
    },
    onRegisterError: (error) =>
      console.error(`[${APP_NAME}] Service worker registration failed:`, error),
  });
};

export const dismissAppUpdate = (): void =>
  useAppUpdateStore.setState({ isReady: false });

/** Switches every open tab to the new version, which reloads them. Does nothing and returns false while any of them is in use. */
export const applyAppUpdate = async (): Promise<boolean> => {
  if (await isWorkInProgressAnywhere()) return false;
  await activateUpdate?.();
  return true;
};
