import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  applyOpticalZoom,
  clampZoom,
  createDigitalZoom,
  currentOpticalZoom,
  zoomRangeOf,
  type DigitalZoom,
  type ZoomRange,
} from "../../pairing/lib/cameraZoom";
import type { SenderHandle } from "../../pairing/lib/senderPeer";

const NO_ZOOM = 1;

interface CameraZoomOptions {
  stream: MediaStream | null;
  videoRef: RefObject<HTMLVideoElement | null>;
  getSender: () => SenderHandle | null;
}

export interface CameraZoomControls {
  zoom: number;
  zoomRange: ZoomRange | null;
  setZoom: (zoom: number) => void;
  /** Call once a Studio connection exists, so it gets the zoomed picture from the start. */
  adoptSender: (sender: SenderHandle) => void;
}

/* The zoom applies before the picture leaves this device, so the preview here and the Studio's big screen always show the same view. */
export const useCameraZoom = ({
  stream,
  videoRef,
  getSender,
}: CameraZoomOptions): CameraZoomControls => {
  const track = stream?.getVideoTracks()[0];
  const zoomRange = useMemo(() => (track ? zoomRangeOf(track) : null), [track]);
  const [zoomState, setZoomState] = useState<{
    track: MediaStreamTrack | undefined;
    value: number;
  }>({ track: undefined, value: NO_ZOOM });
  /* A new camera (opened, switched or restarted) starts at its normal view, like a phone camera app. */
  if (zoomState.track !== track)
    setZoomState({
      track,
      value:
        track && zoomRange?.isOptical
          ? (currentOpticalZoom(track) ?? zoomRange.min)
          : NO_ZOOM,
    });
  const zoom = zoomState.value;
  const digitalRef = useRef<DigitalZoom | null>(null);

  const showPreview = useCallback(
    (zoomed: MediaStreamTrack | null) => {
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = zoomed ? new MediaStream([zoomed]) : stream;
      void video.play().catch(() => {});
    },
    [stream, videoRef],
  );

  const dropDigital = useCallback(() => {
    const digital = digitalRef.current;
    if (!digital) return;
    digitalRef.current = null;
    void getSender()
      ?.sendVideoTrack(null)
      .catch(() => {});
    digital.dispose();
  }, [getSender]);

  /* The digital crop belongs to one camera track and ends with it. */
  useEffect(() => dropDigital, [track, dropDigital]);

  const setZoom = useCallback(
    (requested: number) => {
      if (!track || !zoomRange) return;
      const next = clampZoom(zoomRange, requested);
      setZoomState({ track, value: next });

      if (zoomRange.isOptical) {
        void applyOpticalZoom(track, next).catch(() => {});
        return;
      }
      if (next <= NO_ZOOM) {
        dropDigital();
        showPreview(null);
        return;
      }
      const existing = digitalRef.current;
      if (existing) {
        existing.setZoom(next);
        return;
      }
      const digital = createDigitalZoom(track, next);
      digitalRef.current = digital;
      showPreview(digital.track);
      void getSender()
        ?.sendVideoTrack(digital.track)
        .catch(() => {});
    },
    [track, zoomRange, dropDigital, showPreview, getSender],
  );

  const adoptSender = useCallback((sender: SenderHandle) => {
    const digital = digitalRef.current;
    if (digital) void sender.sendVideoTrack(digital.track).catch(() => {});
  }, []);

  return { zoom, zoomRange, setZoom, adoptSender };
};
