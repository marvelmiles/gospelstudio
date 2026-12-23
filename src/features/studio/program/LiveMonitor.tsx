import { useState } from "react";
import { Crosshair, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "../../../lib/utils";
import { useStore } from "../../../store/useStore";
import type { Position } from "../types/layer";
import {
  NO_OFFSET,
  isCentred,
  isSameOffset,
  offsetBy,
} from "../lib/contentOffset";
import { useStageDrag } from "../hooks/useStageDrag";
import { moveLiveContentBy, moveLiveContentTo } from "../store/liveMoveActions";
import { useProgram } from "../store/productionStore";
import { BLACK_SCREEN_SCENE_ID } from "../store/programActions";
import { ProgramStage } from "../render/ProgramStage";
import { RenderSurfaceContext } from "../render/renderSurface";
import { ScaledStage } from "../render/ScaledStage";
import { MonitorFrame } from "./MonitorFrame";

/* A drag on the Live monitor that waits for Send, because zoom and dragging are not sent straight away. */
interface HeldMove {
  sceneId: string;
  offset: Position;
}

export const LiveMonitor = ({ className }: { className?: string }) => {
  const program = useProgram();
  const sendsStraightAway = useStore((state) => state.prefs.syncZoomLive);
  const [held, setHeld] = useState<HeldMove | null>(null);

  const canMove = Boolean(program && program.sceneId !== BLACK_SCREEN_SCENE_ID);
  const liveOffset = program?.contentOffset ?? NO_OFFSET;
  const heldOffset =
    held && program?.sceneId === held.sceneId ? held.offset : null;
  const hasUnsentMove =
    heldOffset !== null && !isSameOffset(heldOffset, liveOffset);
  const shownOffset = hasUnsentMove ? heldOffset : liveOffset;

  const moveBy = (dx: number, dy: number) => {
    if (!program) return;
    if (sendsStraightAway) {
      setHeld(null);
      moveLiveContentBy(dx, dy);
      return;
    }
    const { sceneId } = program;
    setHeld((current) => ({
      sceneId,
      offset: offsetBy(
        current?.sceneId === sceneId ? current.offset : liveOffset,
        dx,
        dy,
      ),
    }));
  };

  const centre = () => {
    if (!program) return;
    if (sendsStraightAway) moveLiveContentTo(NO_OFFSET);
    else setHeld({ sceneId: program.sceneId, offset: NO_OFFSET });
  };

  const sendMove = () => {
    if (heldOffset) moveLiveContentTo(heldOffset);
    setHeld(null);
  };

  const { isDragging, handlers } = useStageDrag(moveBy, canMove);

  return (
    <MonitorFrame
      badge={{ tone: program ? "live" : "idle", label: "Live" }}
      label="Live"
      description="What everyone sees"
      sceneName={program?.sceneName}
      actions={
        hasUnsentMove ? (
          <UnsentMoveActions
            onSend={sendMove}
            onDiscard={() => setHeld(null)}
          />
        ) : canMove && !isCentred(liveOffset) ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={centre}
            title="Put everything back in its place on the big screen"
          >
            <Crosshair />
            Centre
          </Button>
        ) : undefined
      }
      className={className}
    >
      <RenderSurfaceContext.Provider value="monitor">
        <div
          {...handlers}
          title={
            canMove
              ? "Drag to move everything but the background on the big screen"
              : undefined
          }
          className={cn(
            "touch-none",
            canMove && (isDragging ? "cursor-grabbing" : "cursor-grab"),
          )}
        >
          <ScaledStage
            background="#000000"
            className={cn(
              "aspect-video w-full rounded-xl bg-black ring-2",
              hasUnsentMove
                ? "ring-primary"
                : program
                  ? "ring-destructive/70"
                  : "ring-border",
            )}
            overlay={program ? undefined : <NothingLive />}
          >
            <ProgramStage program={program} contentOffset={shownOffset} />
          </ScaledStage>
        </div>
      </RenderSurfaceContext.Provider>
    </MonitorFrame>
  );
};

const UnsentMoveActions = ({
  onSend,
  onDiscard,
}: {
  onSend: () => void;
  onDiscard: () => void;
}) => (
  <div className="flex items-center gap-1">
    <span className="hidden text-[12px] text-muted-foreground 2xl:inline">
      Not on the big screen yet
    </span>
    <Button
      size="icon-sm"
      variant="ghost"
      onClick={onDiscard}
      aria-label="Put it back where the big screen has it"
      title="Put it back where the big screen has it"
    >
      <X />
    </Button>
    <Button size="sm" onClick={onSend} title="Show this move on the big screen">
      <Send />
      Send move
    </Button>
  </div>
);

const NothingLive = () => (
  <div className="absolute inset-0 grid place-items-center p-4 text-center">
    <p className="m-0 text-[12.5px] text-white/60">Nothing is live yet</p>
  </div>
);
