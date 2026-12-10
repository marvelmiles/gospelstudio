import { useCallback, useEffect, useState } from "react";
import { fillProjector } from "../lib/screens";

const isDocumentFullscreen = (): boolean => Boolean(document.fullscreenElement);

interface ProjectionFullscreen {
  isFullscreen: boolean;
  /** Going live could not fill the screen on its own: the first click or key press in this window does it. */
  isWaitingForClick: boolean;
  toggle: () => void;
}

const FIRST_INTERACTIONS = ["click", "keydown"] as const;

export const useProjectionFullscreen = (): ProjectionFullscreen => {
  const [isFullscreen, setIsFullscreen] = useState(isDocumentFullscreen);
  const [isWaitingForClick, setIsWaitingForClick] = useState(false);

  useEffect(() => {
    const onChange = () => {
      const filled = isDocumentFullscreen();
      setIsFullscreen(filled);
      if (filled) setIsWaitingForClick(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  /* A live window opens full screen. Browsers only allow that straight away when screen placement is permitted; otherwise the first click or key press in the window fills the screen, and is used for nothing else. */
  useEffect(() => {
    if (!window.opener || isDocumentFullscreen()) return;
    let isActive = true;

    const stopWaiting = () => {
      for (const name of FIRST_INTERACTIONS)
        window.removeEventListener(name, fillOnInteraction, true);
    };

    function fillOnInteraction(event: Event) {
      stopWaiting();
      setIsWaitingForClick(false);
      if (isDocumentFullscreen()) return;
      event.preventDefault();
      event.stopPropagation();
      void fillProjector(document.documentElement);
    }

    void fillProjector(document.documentElement).then(
      ({ isFullscreen: filled }) => {
        if (!isActive || filled || isDocumentFullscreen()) return;
        setIsWaitingForClick(true);
        for (const name of FIRST_INTERACTIONS)
          window.addEventListener(name, fillOnInteraction, true);
      },
    );

    return () => {
      isActive = false;
      stopWaiting();
    };
  }, []);

  const toggle = useCallback(() => {
    if (isDocumentFullscreen()) {
      void document.exitFullscreen?.().catch(() => {});
      return;
    }
    void fillProjector(document.documentElement);
  }, []);

  return { isFullscreen, isWaitingForClick, toggle };
};
