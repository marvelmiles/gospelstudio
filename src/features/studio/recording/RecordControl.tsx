import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Circle, LoaderCircle, LogIn, Pause, Play, Square } from "lucide-react";
import { useStore } from "../../../store/useStore";
import routes from "../../../routes";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useAuthStore } from "../../account/session/authStore";
import { useElapsedTime } from "../../../hooks/useElapsedTime";
import { formatDuration } from "../../../lib/media";
import { cn } from "../../../lib/utils";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/shared/IconButton";
import { useProductionStore } from "../store/productionStore";
import {
  isRecordingSupported,
  pauseRecording,
  resumeRecording,
  startRecording,
  stopRecording,
  useRecordingStore,
} from "./programRecorder";

const useRecordingClock = (): number => {
  const elapsedMs = useRecordingStore((state) => state.elapsedMs);
  const runningSince = useRecordingStore((state) => state.runningSince);
  return useElapsedTime(runningSince, elapsedMs);
};

export const RecordControl = () => {
  const status = useRecordingStore((state) => state.status);
  const productionName = useProductionStore(
    (state) => state.production?.name ?? "Studio",
  );
  const isSignedIn = useAuthStore((state) => state.status === "signedIn");
  const hasUnsavedRecording = useRecordingStore((state) =>
    Boolean(state.finished),
  );
  const pushToast = useStore((state) => state.pushToast);
  const navigate = useNavigate();
  const [isAskingToSignIn, setIsAskingToSignIn] = useState(false);
  if (!isRecordingSupported()) return null;

  const start = async () => {
    const result = await startRecording(productionName);
    if (result === "signed-out") setIsAskingToSignIn(true);
    else if (result === "failed")
      pushToast("Recording could not start in this browser.", "error");
  };

  if (status === "idle" || status === "starting")
    return (
      <>
        <Button
          size="sm"
          variant="secondary"
          busy={status === "starting"}
          disabled={hasUnsavedRecording}
          onClick={() =>
            isSignedIn ? void start() : setIsAskingToSignIn(true)
          }
          title={
            isSignedIn
              ? "Record the live screen. Your browser asks what to record: pick the projector screen window."
              : "Sign in to record your broadcast"
          }
        >
          <Circle className="fill-destructive text-destructive-soft" />
          Record
        </Button>
        <ConfirmDialog
          open={isAskingToSignIn}
          tone="default"
          icon={LogIn}
          title="Sign in to record"
          message="Recording a broadcast needs an account, so it can be saved to your Videos and reach your other devices. Signing in takes an email link or code."
          confirmLabel="Sign in"
          onConfirm={() => {
            setIsAskingToSignIn(false);
            navigate(routes.signIn(routes.studio()));
          }}
          onCancel={() => setIsAskingToSignIn(false)}
        />
      </>
    );

  if (status === "saving")
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground"
      >
        <LoaderCircle size={14} className="animate-spin" />
        Saving recording
      </span>
    );

  const isPaused = status === "paused";
  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-destructive/35 bg-destructive/10 py-0.5 pr-0.5 pl-2.5">
      <span
        aria-hidden
        className={cn(
          "size-2 rounded-full bg-destructive",
          !isPaused && "animate-pulse",
        )}
      />
      <RecordingClock isPaused={isPaused} />
      <IconButton
        icon={isPaused ? Play : Pause}
        title={isPaused ? "Resume recording" : "Pause recording"}
        size="sm"
        onClick={isPaused ? resumeRecording : pauseRecording}
      />
      <IconButton
        icon={Square}
        title="Stop recording, then save it to your account or download it"
        size="sm"
        onClick={stopRecording}
      />
    </div>
  );
};

const RecordingClock = ({ isPaused }: { isPaused: boolean }) => {
  const elapsedMs = useRecordingClock();
  return (
    <span
      aria-label={isPaused ? "Recording paused at" : "Recording time"}
      className={cn(
        "min-w-12 px-1.5 text-center text-[12.5px] font-bold tabular-nums",
        isPaused ? "text-muted-foreground" : "text-foreground",
      )}
    >
      {formatDuration(Math.floor(elapsedMs / 1000))}
    </span>
  );
};
