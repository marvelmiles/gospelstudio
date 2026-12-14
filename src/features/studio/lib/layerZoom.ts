import type { Layer, LayerType } from "../types/layer";

export interface ZoomRange {
  min: number;
  max: number;
}

export type ZoomStep = "in" | "out" | "reset";

export const DEFAULT_ZOOM = 100;
const ZOOM_STEP = 10;

const WORDS: ZoomRange = { min: 50, max: 300 };
/* Pictures never shrink inside their frame, so no empty edges appear around them. */
const PICTURES: ZoomRange = { min: 100, max: 300 };

const ZOOM_RANGES: Partial<Record<LayerType, ZoomRange>> = {
  bible: WORDS,
  manuscript: WORDS,
  text: WORDS,
  announcement: WORDS,
  lowerThird: WORDS,
  camera: PICTURES,
  image: PICTURES,
  video: PICTURES,
};

const STEP_BY_KEY: Record<string, ZoomStep> = {
  "+": "in",
  "=": "in",
  "-": "out",
  _: "out",
  "0": "reset",
};

export const zoomRangeOf = (layer: Pick<Layer, "type">): ZoomRange | null =>
  ZOOM_RANGES[layer.type] ?? null;

export const zoomStepOfKey = (key: string): ZoomStep | null =>
  STEP_BY_KEY[key] ?? null;

export const steppedZoom = (
  zoom: number,
  step: ZoomStep,
  { min, max }: ZoomRange,
): number => {
  if (step === "reset") return DEFAULT_ZOOM;
  const next =
    step === "in"
      ? (Math.floor(zoom / ZOOM_STEP) + 1) * ZOOM_STEP
      : (Math.ceil(zoom / ZOOM_STEP) - 1) * ZOOM_STEP;
  return Math.min(max, Math.max(min, next));
};
