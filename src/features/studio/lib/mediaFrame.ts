import type { MediaItem } from "../../../types";
import type { Dimensions, LayerFrame } from "../types/layer";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  centeredFrame,
} from "./canvasCoordinates";
import { IMAGE_SIZE_PRESETS } from "./imagePresets";

const CANVAS: Dimensions = { width: CANVAS_WIDTH, height: CANVAS_HEIGHT };

const isOnItsSide = ({ image }: MediaItem): boolean =>
  image?.rotate === 90 || image?.rotate === 270;

const shapeOf = (item: MediaItem): Dimensions | null => {
  const { width, height } = item;
  if (!width || !height) return null;
  return isOnItsSide(item)
    ? { width: height, height: width }
    : { width, height };
};

/* A new picture or video gets a box of its own shape, as large as there is room for, so no empty bars show around it. */
export const mediaFrame = (item: MediaItem): LayerFrame => {
  const room = item.kind === "video" ? CANVAS : IMAGE_SIZE_PRESETS.large.frame;
  const shape = shapeOf(item) ?? room;
  const scale = Math.min(room.width / shape.width, room.height / shape.height);
  return centeredFrame({
    width: Math.round(shape.width * scale),
    height: Math.round(shape.height * scale),
  });
};
