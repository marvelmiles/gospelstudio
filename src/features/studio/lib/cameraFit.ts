import type { MediaFit } from "../../../types";

/** A picture taller than it is wide, as from a phone held upright. */
export const isTallPicture = (aspect: number): boolean => aspect < 1;

/* Fill would crop a tall picture to a thin band of a wide box. The room sees all of it instead, as the camera operator does on the phone. Fit and Stretch are kept as chosen. */
export const shownCameraFit = (
  fit: MediaFit,
  pictureAspect: number | null,
): MediaFit =>
  fit === "cover" && pictureAspect !== null && isTallPicture(pictureAspect)
    ? "contain"
    : fit;
