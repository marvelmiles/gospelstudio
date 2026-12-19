import { useEffect } from "react";
import { toast } from "sonner";
import { APP_NAME } from "../../lib/appInfo";
import { useIsWorkInProgress } from "../../lib/workInProgress";
import {
  applyAppUpdate,
  dismissAppUpdate,
  useAppUpdateStore,
} from "./appUpdate";

const NOTICE_ID = "app-update";

const update = async (): Promise<void> => {
  if (await applyAppUpdate()) return;
  toast.info(
    `${APP_NAME} is in use in another tab or on the projector. Finish there, then press Update now.`,
  );
};

/* Says a new version is ready, but never while something in this tab would be interrupted. */
export const UpdateNotice = () => {
  const isReady = useAppUpdateStore((state) => state.isReady);
  const isWorking = useIsWorkInProgress();
  const isShown = isReady && !isWorking;

  useEffect(() => {
    if (!isShown) return;
    toast.info("A new version is ready", {
      id: NOTICE_ID,
      duration: Infinity,
      description: `This reloads every open ${APP_NAME} tab.`,
      action: {
        label: "Update now",
        onClick: (event) => {
          event.preventDefault();
          void update();
        },
      },
      cancel: { label: "Later", onClick: dismissAppUpdate },
    });
    return () => {
      toast.dismiss(NOTICE_ID);
    };
  }, [isShown]);

  return null;
};
