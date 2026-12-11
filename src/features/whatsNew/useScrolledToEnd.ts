import { useCallback, useEffect, useState } from "react";
import { isScrolledToEnd } from "./whatsNew";

/* True once the element has been scrolled to its end, or straight away when it has nothing to scroll. Stays true after that: the list is shown once. Pass `ref` to the scrolling element; it works even when the element mounts later, as in a dialog. */
export const useScrolledToEnd = (): {
  ref: (element: HTMLElement | null) => void;
  reachedEnd: boolean;
  onScroll: () => void;
} => {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [reachedEnd, setReachedEnd] = useState(false);

  const check = useCallback(() => {
    if (element && isScrolledToEnd(element)) setReachedEnd(true);
  }, [element]);

  useEffect(() => {
    if (!element) return;
    /* Fires once on observe, and again when a resize removes the need to scroll. */
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, check]);

  return { ref: setElement, reachedEnd, onScroll: check };
};
