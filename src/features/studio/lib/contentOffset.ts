import type { Layer, Position } from "../types/layer";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./canvasCoordinates";

export const NO_OFFSET: Position = { x: 0, y: 0 };

const within = (value: number, limit: number): number =>
  Math.max(-limit, Math.min(limit, value));

export const offsetBy = (
  offset: Position,
  dx: number,
  dy: number,
): Position => ({
  x: within(offset.x + dx, CANVAS_WIDTH),
  y: within(offset.y + dy, CANVAS_HEIGHT),
});

export const isSameOffset = (a: Position, b: Position): boolean =>
  a.x === b.x && a.y === b.y;

export const isCentred = (offset: Position): boolean =>
  isSameOffset(offset, NO_OFFSET);

/* Backgrounds keep filling the screen while everything else is moved. */
export const movesWithContent = (layer: Layer): boolean =>
  layer.type !== "background";

export const validOffset = (value: unknown): Position | undefined => {
  if (typeof value !== "object" || value === null) return undefined;
  const { x, y } = value as Record<string, unknown>;
  return typeof x === "number" &&
    typeof y === "number" &&
    Number.isFinite(x) &&
    Number.isFinite(y)
    ? offsetBy(NO_OFFSET, x, y)
    : undefined;
};
