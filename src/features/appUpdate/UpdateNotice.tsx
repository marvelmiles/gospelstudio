import { useEffect } from "react";
import { toast } from "sonner";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { cn } from "../../lib/utils";
import { APP_NAME } from "../../lib/appInfo";
import { Button } from "@/components/ui/button";
import {
  applyAppUpdate,
  remindAboutUpdateLater,
  useAppUpdateStore,
} from "./appUpdate";
import { isLastReminder, listWork } from "./updateReminders";

const NOTICE_ID = "app-update";
const LAST_WORD_DURATION_MS = 14000;

const later = (): void => {
  if (remindAboutUpdateLater() === "reminding") return;
  toast.info("The update waits until you reopen the app", {
    duration: LAST_WORD_DURATION_MS,
    description: `There are no more reminders. To get the new version, close every ${APP_NAME} tab and window, the big screen included, then open ${APP_NAME} again.`,
  });
};

interface NoticeText {
  title: string;
  description: string;
}

const noticeText = (
  blockedBy: string[],
  isUpdating: boolean,
  isFinalReminder: boolean,
): NoticeText => {
  if (isUpdating)
    return {
      title: "Updating...",
      description: `Every open ${APP_NAME} tab reloads with the new version.`,
    };
  if (blockedBy.length > 0)
    return {
      title: `Finish or close ${listWork(blockedBy)} first`,
      description: `Updating reloads every open ${APP_NAME} tab, which would interrupt it. When you are done, press Update now again, or press Later to be reminded.`,
    };
  return {
    title: "A new version is ready",
    description: `${isFinalReminder ? "Last reminder. " : ""}Update now reloads every open ${APP_NAME} tab.`,
  };
};

const UpdateCard = () => {
  const laterCount = useAppUpdateStore((state) => state.laterCount);
  const isUpdating = useAppUpdateStore((state) => state.isUpdating);
  const blockedBy = useAppUpdateStore((state) => state.blockedBy);
  const isBlocked = blockedBy.length > 0 && !isUpdating;
  const { title, description } = noticeText(
    blockedBy,
    isUpdating,
    isLastReminder(laterCount),
  );
  const Icon = isBlocked ? TriangleAlert : RefreshCw;

  return (
    <div
      role={isBlocked ? "alert" : "status"}
      className="flex w-[min(var(--width,356px),calc(100vw-2rem))] flex-col gap-3 rounded-xl border border-border bg-popover p-3.5 text-popover-foreground shadow-overlay"
    >
      <div className="flex items-start gap-2.5">
        <Icon
          aria-hidden
          className={cn(
            "mt-0.5 size-4.5 shrink-0",
            isBlocked ? "text-warning" : "text-info",
            isUpdating && "animate-spin",
          )}
        />
        <div className="min-w-0">
          <p className="m-0 text-[13.5px] font-semibold">{title}</p>
          <p className="m-0 mt-0.5 text-[12.5px] leading-snug text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={later}>
          Later
        </Button>
        <Button size="sm" onClick={() => void applyAppUpdate()}>
          Update now
        </Button>
      </div>
    </div>
  );
};

/* Says a new version is ready. Update now checks for work it would interrupt first, and Later brings the notice back a few times. */
export const UpdateNotice = () => {
  const isNoticeOpen = useAppUpdateStore((state) => state.isNoticeOpen);

  useEffect(() => {
    if (!isNoticeOpen) return;
    toast.custom(() => <UpdateCard />, {
      id: NOTICE_ID,
      duration: Infinity,
      dismissible: false,
    });
    return () => {
      toast.dismiss(NOTICE_ID);
    };
  }, [isNoticeOpen]);

  return null;
};
