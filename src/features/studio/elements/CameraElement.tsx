import type { CSSProperties } from "react";
import { Camera, CameraOff, Loader, Smartphone } from "lucide-react";
import { DEFAULT_ADJUSTMENTS, buildFilter } from "../../../lib/media";
import type { CameraLayer } from "../types/layer";
import type { CameraStatus } from "../types/mediaSource";
import { useSourceState } from "../store/cameraStore";
import { useSources } from "../store/productionStore";
import { useSourceStream, useSourceViewAspect } from "../render/renderSurface";
import { useStreamVideo } from "../hooks/useStreamVideo";
import { frameCamera } from "../lib/cameraView";
import { DEFAULT_ZOOM } from "../lib/layerZoom";
import { ElementPlaceholder } from "./ElementPlaceholder";
import { zoomTransform } from "./zoomTransform";

const STATUS_TITLES: Partial<Record<CameraStatus, string>> = {
  starting: "Starting the camera",
  denied: "Camera access is blocked",
  missing: "Camera not connected",
  busy: "Camera is busy",
  unsupported: "Cameras are not available here",
  error: "Camera could not start",
};

export const CameraElement = ({ layer }: { layer: CameraLayer }) => {
  const stream = useSourceStream(layer.sourceId);
  const viewAspect = useSourceViewAspect(layer.sourceId);
  const videoRef = useStreamVideo(stream);
  const { boxStyle, pictureFit, hasBackdrop } = frameCamera(
    viewAspect,
    layer.dimensions,
    layer.fit,
  );

  return (
    <div
      style={{
        filter: stream
          ? buildFilter({ ...DEFAULT_ADJUSTMENTS, ...layer.look })
          : undefined,
      }}
      className="@container-size relative grid size-full place-items-center overflow-hidden"
    >
      {hasBackdrop && stream && (
        <CameraBackdrop stream={stream} isMirrored={layer.mirror} />
      )}
      <div
        style={{
          ...boxStyle,
          transform: zoomTransform(layer.zoom, layer.mirror),
        }}
        className="relative overflow-hidden"
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ objectFit: pictureFit }}
          className="absolute inset-0 size-full"
        />
      </div>
      {!stream && (
        <div className="absolute inset-0">
          <CameraPlaceholder sourceId={layer.sourceId} />
        </div>
      )}
    </div>
  );
};

interface CameraBackdropProps {
  stream: MediaStream;
  isMirrored: boolean;
}

const BACKDROP_BLUR_PX = 36;
/* A blur fades out over about three times its radius, so the backdrop reaches that far past the layer and its edges stay solid. */
const BACKDROP_BLEED_PX = BACKDROP_BLUR_PX * 3;

const BACKDROP_STYLE: CSSProperties = {
  inset: -BACKDROP_BLEED_PX,
  width: `calc(100% + ${BACKDROP_BLEED_PX * 2}px)`,
  height: `calc(100% + ${BACKDROP_BLEED_PX * 2}px)`,
  filter: `blur(${BACKDROP_BLUR_PX}px)`,
};

const CameraBackdrop = ({ stream, isMirrored }: CameraBackdropProps) => {
  const videoRef = useStreamVideo(stream);
  return (
    <video
      ref={videoRef}
      aria-hidden
      autoPlay
      playsInline
      muted
      style={{
        ...BACKDROP_STYLE,
        transform: zoomTransform(DEFAULT_ZOOM, isMirrored),
      }}
      className="absolute max-w-none object-cover"
    />
  );
};

const CameraPlaceholder = ({ sourceId }: { sourceId: string | null }) => {
  const { status, message } = useSourceState(sourceId);
  const source = useSources().find((entry) => entry.id === sourceId);

  if (!sourceId)
    return (
      <ElementPlaceholder
        icon={Camera}
        title="Choose a camera"
        hint="Select this box, then pick a camera."
      />
    );

  if (source?.type === "remote" && status === "idle")
    return (
      <ElementPlaceholder
        icon={Smartphone}
        title={`${source.deviceLabel} is not connected`}
        hint="Select this box, then press Connect again."
      />
    );

  return (
    <ElementPlaceholder
      icon={status === "starting" ? Loader : CameraOff}
      title={STATUS_TITLES[status] ?? "Waiting for the camera"}
      hint={message ?? undefined}
    />
  );
};
