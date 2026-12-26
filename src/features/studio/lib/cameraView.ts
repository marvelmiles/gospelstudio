import type { CSSProperties } from "react";
import type { MediaFit } from "../../../types";
import type { Dimensions } from "../types/layer";

/* A phone's box is measured in whole pixels, so shapes this close count as the same. */
const SAME_SHAPE_TOLERANCE = 0.01;

const FILLS_BOX: CSSProperties = { width: "100%", height: "100%" };

export interface CameraFraming {
  /** The box the picture is drawn in, centred in the layer. */
  boxStyle: CSSProperties;
  pictureFit: MediaFit;
  /** The view leaves edges of the layer empty, so a soft copy of the picture fills them. */
  hasBackdrop: boolean;
}

const isSameShape = (aspect: number, { width, height }: Dimensions): boolean =>
  Math.abs((aspect * height) / width - 1) < SAME_SHAPE_TOLERANCE;

/* A sharing device crops its camera to the box on its own screen. Drawing the picture in a box of that same shape repeats the crop exactly. */
export const frameCamera = (
  viewAspect: number | null,
  dimensions: Dimensions,
  fit: MediaFit,
): CameraFraming => {
  if (viewAspect === null || fit === "fill")
    return { boxStyle: FILLS_BOX, pictureFit: fit, hasBackdrop: false };
  if (isSameShape(viewAspect, dimensions))
    return { boxStyle: FILLS_BOX, pictureFit: "cover", hasBackdrop: false };
  return {
    boxStyle: {
      width: `min(100cqw, ${viewAspect * 100}cqh)`,
      aspectRatio: viewAspect,
    },
    pictureFit: "cover",
    hasBackdrop: fit === "cover",
  };
};
