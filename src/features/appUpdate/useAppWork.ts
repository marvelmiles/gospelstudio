import { useWorkInProgress } from "../../hooks/useWorkInProgress";
import { useStore } from "../../store/useStore";
import { useLiveStreamStore } from "../liveStream/lib/liveStreamStore";
import { useCameraStore } from "../studio/store/cameraStore";
import { useRecordingStore } from "../studio/recording/programRecorder";

/* What can be running on any page. Editors, uploads and sharing mark their own work. */
export const useAppWork = (): void => {
  const isPresenting = useStore((state) => state.presentation !== null);
  const isUploading = useStore((state) => state.pendingUpload !== null);
  const isResetting = useStore((state) => state.resetting);
  const isRecording = useRecordingStore(
    (state) => state.status !== "idle" || state.finished !== null,
  );
  const isStreaming = useLiveStreamStore((state) => state.phase !== "idle");
  const isCameraOn = useCameraStore((state) =>
    Object.values(state.sources).some(({ stream }) => stream !== null),
  );
  useWorkInProgress(isPresenting, "a presentation");
  useWorkInProgress(isUploading, "an upload");
  useWorkInProgress(isResetting, "a reset");
  useWorkInProgress(isRecording, "a recording");
  useWorkInProgress(isStreaming, "a live stream");
  useWorkInProgress(isCameraOn, "a camera that is on");
};
