import { ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "../../../lib/utils";
import { MiniButton } from "@/components/shared/MiniButton";
import type { Layer } from "../types/layer";
import { DEFAULT_ZOOM, zoomRangeOf, type ZoomStep } from "../lib/layerZoom";

interface ZoomControlsProps {
  layer: Layer;
  onStep: (step: ZoomStep) => void;
}

export const ZoomControls = ({ layer, onStep }: ZoomControlsProps) => {
  const range = zoomRangeOf(layer);
  if (!range) return null;

  return (
    <div
      role="group"
      aria-label={`Zoom of ${layer.name}`}
      className="flex shrink-0 items-center"
    >
      <MiniButton
        icon={ZoomOut}
        title="Zoom out (-)"
        disabled={layer.zoom <= range.min}
        onClick={() => onStep("out")}
      />
      <button
        type="button"
        title="Back to 100% (0)"
        onClick={() => onStep("reset")}
        className={cn(
          "min-w-11 rounded-md px-1 py-1 text-center text-[12px] font-bold tabular-nums transition-colors outline-none hover:bg-foreground/8 focus-visible:ring-[3px] focus-visible:ring-ring",
          layer.zoom === DEFAULT_ZOOM
            ? "text-muted-foreground"
            : "text-primary",
        )}
      >
        <span aria-live="polite">{layer.zoom}%</span>
      </button>
      <MiniButton
        icon={ZoomIn}
        title="Zoom in (+)"
        disabled={layer.zoom >= range.max}
        onClick={() => onStep("in")}
      />
    </div>
  );
};
