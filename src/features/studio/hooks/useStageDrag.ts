import { useRef, useState, type PointerEvent } from "react";
import type { Position } from "../types/layer";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../lib/canvasCoordinates";

interface StageDragHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
}

export interface StageDrag {
  isDragging: boolean;
  handlers: StageDragHandlers;
}

/* Reports each move of a drag across a stage in canvas pixels, whatever size the stage is drawn at. */
export const useStageDrag = (
  onMove: (dx: number, dy: number) => void,
  enabled: boolean,
): StageDrag => {
  const last = useRef<Position | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const end = () => {
    last.current = null;
    setIsDragging(false);
  };

  return {
    isDragging,
    handlers: {
      onPointerDown: (event) => {
        if (!enabled || event.button !== 0) return;
        last.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsDragging(true);
      },
      onPointerMove: (event) => {
        const from = last.current;
        if (!from) return;
        const { width, height } = event.currentTarget.getBoundingClientRect();
        last.current = { x: event.clientX, y: event.clientY };
        if (width === 0 || height === 0) return;
        onMove(
          ((event.clientX - from.x) * CANVAS_WIDTH) / width,
          ((event.clientY - from.y) * CANVAS_HEIGHT) / height,
        );
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
};
