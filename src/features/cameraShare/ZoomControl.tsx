import { cn } from "../../lib/utils";
import { Slider } from "@/components/ui/slider";
import type { ZoomRange } from "../pairing/lib/cameraZoom";

const PRESETS = [0.5, 1, 2, 3, 5, 10];
const EPSILON = 0.001;

const formatZoom = (zoom: number): string => {
  const rounded = Math.round(zoom * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

const presetsFor = (range: ZoomRange): number[] =>
  PRESETS.filter(
    (preset) => preset >= range.min - EPSILON && preset <= range.max + EPSILON,
  );

/* The preset the current zoom sits on or just past, the one a phone camera app lights up. */
const activePreset = (presets: number[], zoom: number): number | undefined =>
  [...presets].reverse().find((preset) => zoom >= preset - EPSILON);

interface ZoomControlProps {
  zoom: number;
  range: ZoomRange;
  onZoom: (zoom: number) => void;
  /** Over the camera picture, for full screen. */
  onPicture?: boolean;
}

/* Round lens buttons like a phone camera app, with a slider for anything in between. */
export const ZoomControl = ({
  zoom,
  range,
  onZoom,
  onPicture = false,
}: ZoomControlProps) => {
  const presets = presetsFor(range);
  const active = activePreset(presets, zoom);

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        role="group"
        aria-label="Zoom"
        className="flex items-center gap-1 rounded-full bg-stage-overlay-strong p-1 backdrop-blur-md"
      >
        {presets.map((preset) => {
          const isActive = preset === active;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onZoom(preset)}
              aria-pressed={isActive}
              aria-label={`Zoom ${formatZoom(preset)} times`}
              className={cn(
                "grid place-items-center rounded-full font-bold tabular-nums transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                isActive
                  ? "size-9.5 bg-black/55 text-[12.5px] text-amber-300"
                  : "size-7.5 bg-black/35 text-[11px] text-white",
              )}
            >
              {isActive ? `${formatZoom(zoom)}×` : formatZoom(preset)}
            </button>
          );
        })}
      </div>
      <Slider
        aria-label="Zoom"
        min={range.min}
        max={range.max}
        step={range.step}
        value={[zoom]}
        onValueChange={([value]) => onZoom(value)}
        className={cn(onPicture ? "w-56 max-w-[70vw]" : "w-full max-w-72")}
      />
    </div>
  );
};
