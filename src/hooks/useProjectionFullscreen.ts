import { useCallback, useEffect, useState } from "react";
import { fillProjector } from "../lib/screens";

const isDocumentFullscreen = (): boolean => Boolean(document.fullscreenElement);

interface ProjectionFullscreen {
  isFullscreen: boolean;
  toggle: () => void;
}

/* A live window tries to fill its screen as it opens. A double-click on it, or F11, fills the screen or leaves full screen at any time. */
export const useProjectionFullscreen = (): ProjectionFullscreen => {
  const [isFullscreen, setIsFullscreen] = useState(isDocumentFullscreen);

  useEffect(() => {
    const onChange = () => setIsFullscreen(isDocumentFullscreen());
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (window.opener && !isDocumentFullscreen())
      void fillProjector(document.documentElement);
  }, []);

  const toggle = useCallback(() => {
    if (isDocumentFullscreen()) {
      void document.exitFullscreen?.().catch(() => {});
      return;
    }
    void fillProjector(document.documentElement);
  }, []);

  /* Nothing on a screen the room watches ever turns blue under the presenter's clicks. */
  useEffect(() => {
    const root = document.documentElement;
    const { userSelect } = root.style;
    root.style.userSelect = "none";
    root.style.setProperty("-webkit-user-select", "none");
    const keepWordsUnselected = (event: MouseEvent) => {
      if (event.detail > 1) event.preventDefault();
    };
    window.addEventListener("mousedown", keepWordsUnselected);
    return () => {
      root.style.userSelect = userSelect;
      root.style.removeProperty("-webkit-user-select");
      window.removeEventListener("mousedown", keepWordsUnselected);
    };
  }, []);

  useEffect(() => {
    const toggleOnDoubleClick = (event: MouseEvent) => {
      window.getSelection()?.removeAllRanges();
      const target = event.target as Element | null;
      if (target?.closest?.("button, a, input, textarea, select")) return;
      toggle();
    };
    window.addEventListener("dblclick", toggleOnDoubleClick);
    return () => window.removeEventListener("dblclick", toggleOnDoubleClick);
  }, [toggle]);

  return { isFullscreen, toggle };
};
