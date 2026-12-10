import { useStore } from "../../../store/useStore";
import { signedInAccount } from "../../account/session/authStore";
import { requestSync } from "../../sync/syncEngine";
import { prepareSyncForAccount, turnOnSync } from "../../sync/syncControls";
import { readSyncSettings } from "../../sync/syncSettings";
import type { FinishedRecording } from "./programRecorder";

export type CloudSaveResult =
  | { status: "saved"; mediaId: string }
  | { status: "signed-out" }
  | { status: "failed" };

export type CloudSyncState = "on" | "will-turn-on" | "needs-decision";

/* How the recording will reach the account, so the dialog can say so before the user picks. */
export const cloudSyncState = (accountId: string): CloudSyncState => {
  const settings = readSyncSettings();
  if (settings.accountId !== accountId || settings.awaitingDecision)
    return "needs-decision";
  return settings.enabled ? "on" : "will-turn-on";
};

/* Saving to the account works the same way as uploading a video: it joins Videos on this device, then sync uploads it to the cloud and every other signed-in device receives it. */
export const saveRecordingToAccount = async (
  recording: FinishedRecording,
): Promise<CloudSaveResult> => {
  const account = signedInAccount();
  if (!account) return { status: "signed-out" };

  const store = useStore.getState();
  const mediaId = await store.uploadMedia(
    "video",
    recording.file,
    recording.title,
  );
  if (!mediaId) return { status: "failed" };
  if (recording.durationMs > 0)
    store.updateMedia(
      mediaId,
      { duration: recording.durationMs / 1000 },
      { touch: false },
    );

  switch (cloudSyncState(account.id)) {
    case "on":
      requestSync();
      break;
    case "will-turn-on":
      turnOnSync(account.id);
      break;
    case "needs-decision":
      await prepareSyncForAccount(account);
      break;
  }
  return { status: "saved", mediaId };
};
