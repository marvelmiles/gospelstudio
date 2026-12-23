interface LockableOrientation {
  lock?: (orientation: "landscape") => Promise<void>;
  unlock?: () => void;
}

const lockableOrientation = (): LockableOrientation | null =>
  typeof screen !== "undefined" && screen.orientation
    ? (screen.orientation as ScreenOrientation & LockableOrientation)
    : null;

/* Turns the page sideways while it fills the screen, even with the phone's rotation lock on. Only some phones allow it, and only in full screen. */
export const lockLandscape = async (): Promise<boolean> => {
  const orientation = lockableOrientation();
  if (!orientation?.lock) return false;
  try {
    await orientation.lock("landscape");
    return true;
  } catch {
    return false;
  }
};

export const unlockOrientation = (): void => {
  try {
    lockableOrientation()?.unlock?.();
  } catch {}
};
