import { Maximize2, Minimize2 } from "lucide-react";
import { viewCommandTitle } from "../../lib/viewCommands";
import { cn } from "../../lib/utils";

interface ProjectionFullscreenButtonProps {
  isFullscreen: boolean;
  visible: boolean;
  onToggle: () => void;
  /** The window could not fill the screen by itself and waits for a click or key press. */
  isWaitingForClick?: boolean;
}

export const ProjectionFullscreenButton = ({
  isFullscreen,
  visible,
  onToggle,
  isWaitingForClick = false,
}: ProjectionFullscreenButtonProps) => (
  <>
    {isWaitingForClick && (
      <p
        role="status"
        className="pointer-events-none fixed inset-x-0 top-1/2 z-10 m-0 flex -translate-y-1/2 justify-center px-4"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-stage-line bg-stage-overlay-strong px-4 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_30px_rgb(0_0_0/0.45)] backdrop-blur-[10px]">
          <Maximize2 size={16} aria-hidden />
          Click anywhere or press any key to fill the screen
        </span>
      </p>
    )}
    <button
      onClick={onToggle}
      title={viewCommandTitle(
        isFullscreen ? "Exit fullscreen" : "Fullscreen",
        "fullscreen",
      )}
      className={cn(
        "fixed top-3.5 right-3.5 z-10 grid size-9.5 place-items-center rounded-[10px] border border-stage-line bg-stage-overlay text-white backdrop-blur-[10px] transition-opacity duration-300",
        visible
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0",
      )}
    >
      {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
    </button>
  </>
);
