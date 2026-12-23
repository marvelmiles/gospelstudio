import { now } from "../../../lib/id";
import type { Layer, LayerPatch } from "../types/layer";
import type { ProgramSnapshot } from "../types/production";
import { patchItem } from "../lib/linkedItems";
import { previewSceneOf, takeProgramSnapshot } from "../lib/productionFactory";
import { trackSceneActivated } from "../lib/studioAnalytics";
import { editProduction, useProductionStore } from "./productionStore";

export type TakeMode = "transition" | "cut";

export const BLACK_SCREEN_SCENE_ID = "black-screen";

const BLACK_SCREEN_FADE_MS = 500;

export const goLive = (mode: TakeMode): void => {
  const { production } = useProductionStore.getState();
  if (!production) return;
  const snapshot = takeProgramSnapshot(
    previewSceneOf(production),
    production.settings.breakdownText,
  );
  const program: ProgramSnapshot =
    mode === "cut"
      ? { ...snapshot, transition: { kind: "cut", durationMs: 0 } }
      : snapshot;
  editProduction(
    (current) => {
      const offset =
        current.program?.sceneId === program.sceneId
          ? current.program.contentOffset
          : undefined;
      return {
        ...current,
        program: offset ? { ...program, contentOffset: offset } : program,
      };
    },
    { record: false },
  );
  trackSceneActivated();
};

export const showBlackScreen = (): void =>
  editProduction(
    (production) => ({
      ...production,
      program: {
        sceneId: BLACK_SCREEN_SCENE_ID,
        sceneName: "Black screen",
        layers: [],
        background: "#000000",
        transition: { kind: "fade", durationMs: BLACK_SCREEN_FADE_MS },
        breakdownText: production.settings.breakdownText,
        takenAt: now(),
      },
    }),
    { record: false },
  );

export const updateLiveLayer = <T extends Layer>(
  layerId: string,
  patch: LayerPatch<T>,
): void =>
  editProduction(
    (production) => {
      const { program } = production;
      if (!program) return production;
      return {
        ...production,
        program: {
          ...program,
          layers: patchItem(program.layers, layerId, patch),
        },
        scenes: production.scenes.map((scene) =>
          scene.id === program.sceneId
            ? { ...scene, layers: patchItem(scene.layers, layerId, patch) }
            : scene,
        ),
      };
    },
    { record: false },
  );
