import { DEFAULT_ZOOM } from "../lib/layerZoom";

export const zoomTransform = (
  zoom: number,
  isMirrored = false,
): string | undefined => {
  const scale = zoom / DEFAULT_ZOOM;
  if (isMirrored) return `scale(${-scale}, ${scale})`;
  return scale === 1 ? undefined : `scale(${scale})`;
};
