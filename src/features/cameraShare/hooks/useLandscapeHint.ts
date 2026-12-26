import { useEffect } from "react";
import { toast } from "sonner";

/* Browsers show only the full screen element, so this toast has a toaster of its own inside the camera card. */
export const CAMERA_TOASTER_ID = "camera-share";

const HINT_DURATION_MS = 7000;

const isUpright = (): boolean =>
  window.matchMedia("(orientation: portrait)").matches;

/* An upright picture is taller than the big screen, which then shows only its middle. */
export const useLandscapeHint = (isFullscreen: boolean): void => {
  useEffect(() => {
    if (!isFullscreen || !isUpright()) return;
    const hint = toast.info("Turn your device to landscape", {
      toasterId: CAMERA_TOASTER_ID,
      description:
        "Hold it sideways so your camera covers more on the big screen.",
      duration: HINT_DURATION_MS,
    });
    return () => {
      toast.dismiss(hint);
    };
  }, [isFullscreen]);
};
