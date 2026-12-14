import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useFloatingWindow } from "../../../hooks/useFloatingWindow";
import { cn } from "../../../lib/utils";
import { FloatingWindowHeader } from "@/components/shared/FloatingWindowHeader";
import { floatingPanelClassName } from "@/components/shared/floatingPanel";
import { FloatingWindowTab } from "@/components/shared/FloatingWindowTab";
import { LiveBadge } from "@/components/shared/LiveBadge";
import { PresenterNotes } from "@/components/shared/PresenterNotes";
import type { Layer } from "../types/layer";
import { fitInCanvas } from "../lib/canvasCoordinates";
import { zoomStepOfKey } from "../lib/layerZoom";
import { zoomSceneItem } from "../store/itemActions";
import { LayerSurface } from "../elements/LayerContent";
import { ScaledStage } from "../render/ScaledStage";
import { closeItemPip } from "./pipStore";

const WIDTH = 320;
const MARGIN = 16;
const ESTIMATED_HEIGHT = 300;

interface PipFrameProps {
  layer: Layer;
  isLive: boolean;
  sceneName: string;
  stackIndex: number;
  notes?: string;
  shortcutsHint: string;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => boolean;
  onKeyUp?: (event: KeyboardEvent<HTMLDivElement>) => void;
  controls: ReactNode;
}

export const PipFrame = ({
  layer,
  isLive,
  sceneName,
  stackIndex,
  notes,
  shortcutsHint,
  onKeyDown,
  onKeyUp,
  controls,
}: PipFrameProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const { position, handleProps, windowProps, stash, zIndex } =
    useFloatingWindow({
      width: WIDTH,
      margin: MARGIN,
      estimatedHeight: ESTIMATED_HEIGHT,
      startAt: "bottom-right",
      offsetIndex: stackIndex,
      elementRef: rootRef,
    });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isPlainKey = !event.ctrlKey && !event.metaKey && !event.altKey;
    const zoomStep = isPlainKey ? zoomStepOfKey(event.key) : null;
    if (event.key === "Escape") closeItemPip(layer.id);
    else if (zoomStep) zoomSceneItem(layer, zoomStep);
    else if (!onKeyDown(event)) return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <>
      <FloatingWindowTab
        stash={stash}
        name="Studio"
        detail={layer.name}
        zIndex={zIndex}
      />
      <div
        ref={rootRef}
        tabIndex={0}
        role="region"
        aria-label={`Floating controls for ${layer.name}`}
        onPointerDownCapture={windowProps.onPointerDownCapture}
        onPointerDown={() => rootRef.current?.focus()}
        onFocus={() => setIsFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setIsFocused(false);
        }}
        onKeyDown={handleKeyDown}
        onKeyUp={onKeyUp}
        style={{
          ...windowProps.style,
          left: position.x,
          top: position.y,
          width: WIDTH,
        }}
        className={floatingPanelClassName(isFocused)}
      >
        <FloatingWindowHeader handleProps={handleProps} title={layer.name}>
          {isLive ? (
            <LiveBadge title="On the live screen" />
          ) : (
            <span className="max-w-28 truncate text-[10.5px] font-semibold text-subtle-foreground">
              {sceneName}
            </span>
          )}
        </FloatingWindowHeader>
        <ItemPreview layer={layer} />
        {notes && <PresenterNotes notes={notes} />}
        {controls}
        <div
          className={cn(
            "px-2.5 pb-2.25 text-[10px] leading-[1.45]",
            isFocused ? "text-primary" : "text-subtle-foreground",
          )}
        >
          {isFocused
            ? shortcutsHint
            : "Click this window to use its keyboard shortcuts."}
        </div>
      </div>
    </>
  );
};

/* Drawn at the item's own size and then enlarged, so its words wrap and break into parts exactly as they do in the scene. */
const ItemPreview = ({ layer }: { layer: Layer }) => {
  const plain = useMemo<Layer>(
    () => ({ ...layer, opacity: 100, rotation: 0, radius: 0, visible: true }),
    [layer],
  );
  const { width, height } = layer.dimensions;
  const { scale, offsetX, offsetY } = fitInCanvas(layer.dimensions);

  return (
    <ScaledStage background="transparent" className="aspect-video bg-secondary">
      <div
        style={{
          width,
          height,
          transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
        }}
        className="absolute top-0 left-0 origin-top-left"
      >
        <LayerSurface layer={plain} />
      </div>
    </ScaledStage>
  );
};
