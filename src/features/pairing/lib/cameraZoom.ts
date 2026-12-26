export interface ZoomRange {
  min: number;
  max: number;
  step: number;
  /** True when the camera itself zooms; otherwise the picture is cropped on this device before it is sent. */
  isOptical: boolean;
}

interface ZoomCapability {
  min: number;
  max: number;
  step?: number;
}

const DIGITAL_ZOOM: ZoomRange = { min: 1, max: 5, step: 0.1, isOptical: false };
const DRAW_FRAME_RATE = 30;

const zoomCapabilityOf = (
  track: MediaStreamTrack,
): ZoomCapability | undefined => {
  try {
    const capabilities = track.getCapabilities?.() as
      (MediaTrackCapabilities & { zoom?: ZoomCapability }) | undefined;
    return capabilities?.zoom;
  } catch {
    return undefined;
  }
};

/* Cameras that report a zoom range (most Android phones in Chrome) zoom the lens itself. The rest get the same control as a centre crop. */
export const zoomRangeOf = (track: MediaStreamTrack | undefined): ZoomRange => {
  const zoom = track ? zoomCapabilityOf(track) : undefined;
  if (zoom && zoom.max > zoom.min)
    return {
      min: zoom.min,
      max: zoom.max,
      step: zoom.step && zoom.step > 0 ? zoom.step : 0.1,
      isOptical: true,
    };
  return DIGITAL_ZOOM;
};

export const currentOpticalZoom = (track: MediaStreamTrack): number | null => {
  const settings = track.getSettings() as MediaTrackSettings & {
    zoom?: number;
  };
  return typeof settings.zoom === "number" ? settings.zoom : null;
};

interface OpticalZoomState {
  capture: MediaTrackConstraints;
  takesZoomWithCapture: boolean;
  requested: number;
  moving: Promise<void> | null;
}

const opticalZooms = new WeakMap<MediaStreamTrack, OpticalZoomState>();

const opticalZoomOf = (track: MediaStreamTrack): OpticalZoomState => {
  const existing = opticalZooms.get(track);
  if (existing) return existing;
  const created: OpticalZoomState = {
    capture: track.getConstraints(),
    takesZoomWithCapture: true,
    requested: 1,
    moving: null,
  };
  opticalZooms.set(track, created);
  return created;
};

/* New constraints replace the old ones, so a zoom sent alone lets Safari drop the camera to a smaller picture, most of all when it changes lens. The capture size goes with every zoom. Chrome refuses the two together, and there a zoom alone leaves the size as it was. */
const sendZoom = async (
  track: MediaStreamTrack,
  state: OpticalZoomState,
): Promise<void> => {
  const advanced = [{ zoom: state.requested } as MediaTrackConstraintSet];
  if (state.takesZoomWithCapture) {
    try {
      await track.applyConstraints({ ...state.capture, advanced });
      return;
    } catch {
      state.takesZoomWithCapture = false;
    }
  }
  await track.applyConstraints({ advanced });
};

/* Dragging the slider asks for many zooms in a row. One is applied at a time, then the newest. */
const moveToRequested = async (
  track: MediaStreamTrack,
  state: OpticalZoomState,
): Promise<void> => {
  let sent: number;
  do {
    sent = state.requested;
    await sendZoom(track, state);
  } while (state.requested !== sent);
};

export const applyOpticalZoom = (
  track: MediaStreamTrack,
  zoom: number,
): Promise<void> => {
  const state = opticalZoomOf(track);
  state.requested = zoom;
  state.moving ??= moveToRequested(track, state).finally(() => {
    state.moving = null;
  });
  return state.moving;
};

export const clampZoom = (range: ZoomRange, zoom: number): number => {
  const clamped = Math.min(range.max, Math.max(range.min, zoom));
  return Math.round(clamped / range.step) * range.step;
};

export interface DigitalZoom {
  /** The cropped picture: shown on this device and sent to the Studio, so both see the same thing. */
  readonly track: MediaStreamTrack;
  setZoom: (zoom: number) => void;
  dispose: () => void;
}

/* Crops the centre of the camera picture and scales it back to full size, the way a phone's camera app zooms past its lenses. */
export const createDigitalZoom = (
  source: MediaStreamTrack,
  initialZoom: number,
): DigitalZoom => {
  let zoom = initialZoom;

  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.srcObject = new MediaStream([source]);
  void video.play().catch(() => {});

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const output = canvas.captureStream(DRAW_FRAME_RATE).getVideoTracks()[0];
  output.contentHint = "detail";

  const draw = () => {
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!context || width === 0 || height === 0) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const cropWidth = width / zoom;
    const cropHeight = height / zoom;
    context.drawImage(
      video,
      (width - cropWidth) / 2,
      (height - cropHeight) / 2,
      cropWidth,
      cropHeight,
      0,
      0,
      width,
      height,
    );
  };

  /* A steady timer, since frame callbacks do not fire in every browser for a video that is not on the page. */
  const timerHandle = window.setInterval(draw, 1000 / DRAW_FRAME_RATE);

  return {
    track: output,
    setZoom: (next) => {
      zoom = Math.max(1, next);
    },
    dispose: () => {
      window.clearInterval(timerHandle);
      output.stop();
      video.srcObject = null;
    },
  };
};
