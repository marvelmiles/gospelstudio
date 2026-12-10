import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, CloudUpload, Download, Trash2 } from "lucide-react";
import { useStore } from "../../../store/useStore";
import { formatDuration } from "../../../lib/media";
import { formatBytes } from "../../../lib/storageStats";
import routes from "../../../routes";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Modal } from "@/components/shared/Modal";
import { useAuthStore } from "../../account/session/authStore";
import {
  clearFinishedRecording,
  downloadFinishedRecording,
  useRecordingStore,
} from "./programRecorder";
import { cloudSyncState, saveRecordingToAccount } from "./saveRecording";

const SYNC_NOTES = {
  on: "It is added to Videos and uploads to your account, so it appears on every device you're signed in on.",
  "will-turn-on":
    "It is added to Videos. Sync is paused on this device, so saving turns it back on to upload the recording.",
  "needs-decision":
    "It is added to Videos. You'll be asked how to sync this device first, then it uploads to your account.",
} as const;

/* Shown wherever the user is when a recording stops, since recording carries on outside the Studio page. */
export const RecordingReadyDialog = () => {
  const finished = useRecordingStore((state) => state.finished);
  const account = useAuthStore((state) =>
    state.status === "signedIn" ? state.account : null,
  );
  const pushToast = useStore((state) => state.pushToast);
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);

  if (!finished) return null;

  const close = () => {
    setIsDownloaded(false);
    setIsConfirmingDiscard(false);
    clearFinishedRecording();
  };

  const saveToAccount = async () => {
    setIsSaving(true);
    const result = await saveRecordingToAccount(finished);
    setIsSaving(false);
    if (result.status === "signed-out") {
      pushToast(
        "Sign in again to save the recording to your account.",
        "error",
      );
      return;
    }
    if (result.status === "failed") return;
    close();
    pushToast("Recording saved to Videos. It uploads to your account now.");
    navigate(routes.videos());
  };

  const download = () => {
    downloadFinishedRecording();
    setIsDownloaded(true);
  };

  const askToClose = () => {
    if (isDownloaded) close();
    else setIsConfirmingDiscard(true);
  };

  return (
    <>
      <Modal
        open={!isConfirmingDiscard}
        onClose={askToClose}
        dismissible={false}
        title="Your recording is ready"
        width={480}
        footer={
          <>
            <Button
              variant="ghost"
              className="mr-auto"
              disabled={isSaving}
              onClick={askToClose}
            >
              {isDownloaded ? (
                "Close"
              ) : (
                <>
                  <Trash2 size={15} />
                  Discard
                </>
              )}
            </Button>
            <Button variant="secondary" disabled={isSaving} onClick={download}>
              {isDownloaded ? <Check size={15} /> : <Download size={15} />}
              {isDownloaded ? "Downloaded" : "Download"}
            </Button>
            <Button
              busy={isSaving}
              disabled={!account}
              title={
                account
                  ? undefined
                  : "Sign in to save recordings to your account"
              }
              onClick={() => void saveToAccount()}
            >
              <CloudUpload size={15} />
              Save to my account
            </Button>
          </>
        }
      >
        <p className="mt-0 mb-1 text-[14px] font-semibold text-foreground">
          {finished.title}
        </p>
        <p className="mt-0 mb-3.5 text-[12.5px] text-muted-foreground tabular-nums">
          {formatDuration(Math.round(finished.durationMs / 1000))} ·{" "}
          {formatBytes(finished.file.size)}
        </p>
        <p className="m-0 text-[13px] leading-relaxed text-muted-foreground">
          {account
            ? SYNC_NOTES[cloudSyncState(account.id)]
            : "You signed out while recording, so it can only be downloaded to this device."}{" "}
          Download keeps a copy on this device only.
        </p>
      </Modal>
      <ConfirmDialog
        open={isConfirmingDiscard}
        title="Discard this recording?"
        message="It hasn't been saved or downloaded, so it is gone for good."
        confirmLabel="Discard"
        onConfirm={close}
        onCancel={() => setIsConfirmingDiscard(false)}
      />
    </>
  );
};
