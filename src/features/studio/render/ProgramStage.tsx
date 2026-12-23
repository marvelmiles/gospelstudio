import { useMemo } from "react";
import { TransitionLayers } from "@/components/shared/TransitionLayers";
import type { Position } from "../types/layer";
import type { ProgramSnapshot } from "../types/production";
import type { SceneTransition } from "../types/scene";
import { sceneTransitionMotion } from "../lib/sceneTransitions";
import { TextBreakdownContext } from "./renderSurface";
import { SceneLayers } from "./SceneLayers";

const NO_TRANSITION: SceneTransition = { kind: "cut", durationMs: 0 };
const EMPTY_SCENE_KEY = "nothing-live";
const BLACK = "#000000";

interface ProgramStageProps {
  program: ProgramSnapshot | null;
  /* Shown in place of the program's own offset, such as a move not sent to the big screen yet. */
  contentOffset?: Position;
}

export const ProgramStage = ({ program, contentOffset }: ProgramStageProps) => {
  const transition = program?.transition ?? NO_TRANSITION;
  const motion = useMemo(() => sceneTransitionMotion(transition), [transition]);
  const geometryMs = transition.kind === "cut" ? 0 : transition.durationMs;

  return (
    <TransitionLayers
      transitionKey={program?.sceneId ?? EMPTY_SCENE_KEY}
      transition={motion}
      className="absolute inset-0"
    >
      {program ? (
        <TextBreakdownContext.Provider value={program.breakdownText}>
          <SceneLayers
            layers={program.layers}
            background={program.background}
            geometryMs={geometryMs}
            contentOffset={contentOffset ?? program.contentOffset}
          />
        </TextBreakdownContext.Provider>
      ) : (
        <div style={{ background: BLACK }} className="absolute inset-0" />
      )}
    </TransitionLayers>
  );
};
