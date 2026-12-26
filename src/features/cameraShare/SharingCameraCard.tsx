import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Maximize2,
  Minimize2,
  Radio,
  SwitchCamera,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { useAutoHideChrome } from "../../hooks/useAutoHideChrome";
import { SCREEN_FILL_STYLE, useFullscreen } from "../../hooks/useFullscreen";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { Spinner } from "@/components/ui/spinner";
import { StageButton } from "@/components/shared/StageButton";
import { Panel, PanelTitle } from "@/components/shared/Panel";
import type { FacingMode } from "../pairing/lib/cameras";
import type { ZoomRange } from "../pairing/lib/cameraZoom";
import { CAMERA_TOASTER_ID, useLandscapeHint } from "./hooks/useLandscapeHint";
import { usePhoneOrientation } from "./hooks/usePhoneOrientation";
import { lockLandscape, unlockOrientation } from "./lib/phoneOrientation";
import { ZoomControl } from "./ZoomControl";
import { usePinchZoom } from "./hooks/usePinchZoom";

interface SharingCameraCardProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  badge?: ReactNode;
  statusLine?: ReactNode;
  isAudioOn: boolean;
  onToggleAudio: () => void;
  facing: FacingMode;
  hasMultipleCameras: boolean;
  onFlip: () => void;
  onStop: () => void;
  zoom: number;
  zoomRange: ZoomRange | null;
  onZoom: (zoom: number) => void;
}

const audioTitle = (isAudioOn: boolean): string =>
  isAudioOn
    ? "The Studio hears this microphone. Click to stop sharing it."
    : "Let the Studio hear this device's microphone.";

const flipTitle = (isFrontCamera: boolean): string =>
  isFrontCamera ? "Switch to the back camera" : "Switch to the front camera";

/* The controls over the picture stay out of the camera operator's view until a tap, click or hover, then step away again. */
const CONTROLS_HIDE_DELAY_MS = 3500;

const overlayVisibility = (isVisible: boolean): string =>
  cn(
    "transition-opacity duration-300",
    isVisible
      ? "pointer-events-auto opacity-100"
      : "pointer-events-none opacity-0",
  );

/* Below the controls at the top of the picture. */
const TOAST_OFFSET = { top: "6.5rem" };

/* Full screen turns the page sideways where the phone allows it, since the Studio shows a wide picture. */
const useLandscapeInFullscreen = (isFullscreen: boolean): void => {
  useEffect(() => {
    if (!isFullscreen) return;
    void lockLandscape();
    return unlockOrientation;
  }, [isFullscreen]);
};

const useStillPage = (isStill: boolean): void => {
  useEffect(() => {
    if (!isStill) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [isStill]);
};

export const SharingCameraCard = ({
  videoRef,
  badge,
  statusLine,
  isAudioOn,
  onToggleAudio,
  facing,
  hasMultipleCameras,
  onFlip,
  onStop,
  zoom,
  zoomRange,
  onZoom,
}: SharingCameraCardProps) => {
  const [hasPicture, setHasPicture] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const {
    isFullscreen,
    fillStyle,
    toggle: toggleFullscreen,
  } = useFullscreen(shellRef);
  const { isLandscape } = usePhoneOrientation();
  /* A phone turned sideways gives the whole screen to the picture, the way a camera app does. */
  const fills = isFullscreen || isLandscape;
  const fillsByTurning = isLandscape && !isFullscreen;
  useLandscapeHint(isFullscreen);
  useLandscapeInFullscreen(isFullscreen);
  useStillPage(fillsByTurning);
  const chrome = useAutoHideChrome({
    delayMs: CONTROLS_HIDE_DELAY_MS,
    wakeOnMove: false,
  });
  const isFrontCamera = facing === "user";
  const pinch = usePinchZoom(zoom, onZoom);

  return (
    <div
      ref={shellRef}
      style={
        (isFullscreen && fillStyle) ||
        (fillsByTurning ? SCREEN_FILL_STYLE : undefined)
      }
      className={cn(fills && "flex size-full bg-muted")}
    >
      <Panel
        className={cn(
          fills &&
            "flex min-w-0 flex-1 flex-col rounded-none border-none bg-muted p-0 sm:p-0",
        )}
      >
        {!fills && (
          <PanelTitle icon={Radio} title="Your camera" trailing={badge} />
        )}
        <div
          onPointerDown={(event) => {
            chrome.wake();
            pinch.onPointerDown(event);
          }}
          onPointerMove={(event) => {
            chrome.wake();
            pinch.onPointerMove(event);
          }}
          onFocusCapture={chrome.wake}
          onPointerUp={pinch.onPointerEnd}
          onPointerCancel={pinch.onPointerEnd}
          onPointerLeave={pinch.onPointerEnd}
          className={cn(
            "relative touch-none overflow-hidden bg-muted",
            fills ? "min-h-0 flex-1" : "aspect-video rounded-xl",
          )}
        >
          {/* The picture always fills its box with no bands, like a camera app. The Studio is told the shape of this box and shows the same crop. */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedData={() => setHasPicture(true)}
            onEmptied={() => setHasPicture(false)}
            className={cn(
              "absolute inset-0 size-full object-cover",
              !hasPicture && "opacity-0",
            )}
          />
          {!hasPicture && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <Spinner size={24} aria-label="Starting the camera" />
            </div>
          )}
          {zoomRange && (
            <div
              className={cn(
                "absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex justify-center",
                overlayVisibility(chrome.visible),
              )}
            >
              <ZoomControl
                zoom={zoom}
                range={zoomRange}
                onZoom={onZoom}
                onPicture
              />
            </div>
          )}
          {fills && (
            <div
              onPointerEnter={() => chrome.onHoverChange(true)}
              onPointerLeave={() => chrome.onHoverChange(false)}
              className={cn(
                "absolute top-[max(1.375rem,env(safe-area-inset-top))] left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-stage-line bg-stage-overlay-strong px-3 py-2.25 shadow-[0_10px_30px_rgb(0_0_0/0.45)] backdrop-blur-[10px]",
                overlayVisibility(chrome.visible),
              )}
            >
              <StageButton
                icon={isAudioOn ? Volume2 : VolumeX}
                title={audioTitle(isAudioOn)}
                active={isAudioOn}
                solid
                onClick={onToggleAudio}
              />
              {hasMultipleCameras && (
                <StageButton
                  icon={SwitchCamera}
                  title={flipTitle(isFrontCamera)}
                  solid
                  onClick={onFlip}
                />
              )}
              <StageButton
                icon={isFullscreen ? Minimize2 : Maximize2}
                title={isFullscreen ? "Leave full screen" : "Full screen"}
                solid
                onClick={toggleFullscreen}
              />
              {fillsByTurning && (
                <StageButton
                  icon={X}
                  title="Stop sharing"
                  solid
                  className="text-destructive-soft enabled:hover:text-destructive-soft"
                  onClick={onStop}
                />
              )}
            </div>
          )}
        </div>

        {!fills && statusLine}

        {!fills && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            <Button
              variant={isAudioOn ? "default" : "secondary"}
              size="sm"
              onClick={onToggleAudio}
              title={audioTitle(isAudioOn)}
            >
              {isAudioOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {isAudioOn ? "Audio on" : "Include audio"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={toggleFullscreen}
              title="Fill this screen with the camera picture"
            >
              <Maximize2 size={14} />
              Full screen
            </Button>
            {hasMultipleCameras && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onFlip}
                title={flipTitle(isFrontCamera)}
              >
                <SwitchCamera
                  size={14}
                  className={cn(isFrontCamera && "-scale-x-100")}
                />
                Switch camera
              </Button>
            )}
            <Button variant="destructive" size="sm" onClick={onStop}>
              <X size={14} />
              Stop
            </Button>
          </div>
        )}
      </Panel>
      <Toaster
        id={CAMERA_TOASTER_ID}
        position="top-center"
        offset={TOAST_OFFSET}
        mobileOffset={TOAST_OFFSET}
      />
    </div>
  );
};
