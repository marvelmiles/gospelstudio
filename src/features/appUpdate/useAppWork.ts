import { useWorkInProgress } from "../../hooks/useWorkInProgress";
import { useStore } from "../../store/useStore";
import { useLiveStreamStore } from "../liveStream/lib/liveStreamStore";
import { useCameraStore } from "../studio/store/cameraStore";
import { useRecordingStore } from "../studio/recording/programRecorder";

/* What can be running on any page. Editors, uploads and sharing mark their own work. */
export const useAppWork = (): void => {
  const isLibraryBusy = useStore(
    (state) =>
      state.presentation !== null ||
      state.pendingUpload !== null ||
      state.resetting,
  );
  const isRecording = useRecordingStore(
    (state) => state.status !== "idle" || state.finished !== null,
  );
  const isStreaming = useLiveStreamStore((state) => state.phase !== "idle");
  const isCameraOn = useCameraStore((state) =>
    Object.values(state.sources).some(({ stream }) => stream !== null),
  );
  useWorkInProgress(isLibraryBusy || isRecording || isStreaming || isCameraOn);
};
