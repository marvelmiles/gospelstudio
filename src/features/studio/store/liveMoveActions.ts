import type { Position } from "../types/layer";
import { NO_OFFSET, isSameOffset, offsetBy } from "../lib/contentOffset";
import { editProduction, useProductionStore } from "./productionStore";
import { BLACK_SCREEN_SCENE_ID } from "./programActions";

const setLiveOffset = (sceneId: string, offset: Position): void =>
  editProduction(
    (production) =>
      production.program?.sceneId === sceneId
        ? {
            ...production,
            program: { ...production.program, contentOffset: offset },
          }
        : production,
    { record: false },
  );

/* Moves everything but the backgrounds on the Live screen, and undo puts it back. */
export const moveLiveContentTo = (offset: Position): void => {
  const program = useProductionStore.getState().production?.program;
  if (!program || program.sceneId === BLACK_SCREEN_SCENE_ID) return;
  const before = program.contentOffset ?? NO_OFFSET;
  if (isSameOffset(before, offset)) return;
  const { sceneId } = program;
  editProduction(
    (production) =>
      production.program?.sceneId === sceneId
        ? {
            ...production,
            program: { ...production.program, contentOffset: offset },
          }
        : production,
    {
      coalesceKey: `live-move:${sceneId}`,
      outside: {
        undo: () => setLiveOffset(sceneId, before),
        redo: () => setLiveOffset(sceneId, offset),
      },
    },
  );
};

export const moveLiveContentBy = (dx: number, dy: number): void => {
  const program = useProductionStore.getState().production?.program;
  if (program)
    moveLiveContentTo(offsetBy(program.contentOffset ?? NO_OFFSET, dx, dy));
};
