import { useEffect, useState } from "react";
import { cn } from "../../lib/utils";
import { zoomLabel } from "./zoomLabel";

const SHOWN_MS = 1400;

/* Shows the zoom for a moment after it changes, since the controls that carry it hide by themselves. */
export const ZoomBadge = ({ zoom }: { zoom: number }) => {
  const [settledZoom, setSettledZoom] = useState(zoom);
  const isChanging = settledZoom !== zoom;

  useEffect(() => {
    if (!isChanging) return;
    const timer = window.setTimeout(() => setSettledZoom(zoom), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [isChanging, zoom]);

  return (
    <div
      role="status"
      className={cn(
        "pointer-events-none fixed top-4 left-1/2 z-20 -translate-x-1/2 rounded-full border border-stage-line bg-stage-overlay-strong px-4 py-1.5 text-[15px] font-bold text-white tabular-nums backdrop-blur-md transition-opacity duration-200",
        isChanging ? "opacity-100" : "opacity-0",
      )}
    >
      {isChanging ? `Zoom ${zoomLabel(zoom)}` : ""}
    </div>
  );
};
