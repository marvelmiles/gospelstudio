import { useRef, type PointerEvent } from "react";

interface PinchState {
  pointers: Map<number, { x: number; y: number }>;
  startDistance: number;
  startZoom: number;
}

const distanceOf = (pointers: PinchState["pointers"]): number => {
  const [a, b] = [...pointers.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
};

/* Two fingers on the picture zoom it, as in a phone camera app. */
export const usePinchZoom = (zoom: number, onZoom: (zoom: number) => void) => {
  const pinch = useRef<PinchState>({
    pointers: new Map(),
    startDistance: 0,
    startZoom: zoom,
  });

  const begin = () => {
    pinch.current.startDistance = distanceOf(pinch.current.pointers);
    pinch.current.startZoom = zoom;
  };

  return {
    onPointerDown: (event: PointerEvent) => {
      pinch.current.pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
      if (pinch.current.pointers.size === 2) begin();
    },
    onPointerMove: (event: PointerEvent) => {
      const { pointers } = pinch.current;
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size !== 2 || pinch.current.startDistance === 0) return;
      onZoom(
        (pinch.current.startZoom * distanceOf(pointers)) /
          pinch.current.startDistance,
      );
    },
    onPointerEnd: (event: PointerEvent) => {
      pinch.current.pointers.delete(event.pointerId);
      if (pinch.current.pointers.size < 2) pinch.current.startDistance = 0;
    },
  };
};
