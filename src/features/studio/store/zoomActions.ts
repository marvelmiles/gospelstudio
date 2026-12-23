import { now } from "../../../lib/id";
import { useStore } from "../../../store/useStore";
import type { Layer } from "../types/layer";
import { steppedZoom, zoomRangeOf, type ZoomStep } from "../lib/layerZoom";
import { patchItem } from "../lib/linkedItems";
import { holdsLayer } from "../lib/sceneItems";
import { trackSceneEdited } from "../lib/studioAnalytics";
import {
  editProduction,
  useProductionStore,
  type OutsideChange,
} from "./productionStore";

const setLiveZoom = (sceneId: string, layerId: string, zoom: number): void =>
  editProduction(
    (production) => {
      const { program } = production;
      if (
        !program ||
        program.sceneId !== sceneId ||
        !holdsLayer(program.layers, layerId)
      )
        return production;
      return {
        ...production,
        program: {
          ...program,
          layers: patchItem(program.layers, layerId, { zoom }),
        },
      };
    },
    { record: false },
  );

/* With zoom sent straight away in Settings, zoom reaches the Live screen at once when the item's scene is live, and undo puts both back. Otherwise it waits for GO LIVE like any other change. */
export const setItemZoom = (layerId: string, zoom: number): void => {
  const production = useProductionStore.getState().production;
  const scene = production?.scenes.find((entry) =>
    holdsLayer(entry.layers, layerId),
  );
  const layer = scene?.layers.find((entry) => entry.id === layerId);
  if (!production || !scene || !layer || layer.zoom === zoom) return;

  const { program } = production;
  const sendsStraightAway = useStore.getState().prefs.syncZoomLive;
  const liveLayer =
    sendsStraightAway && program?.sceneId === scene.id
      ? program.layers.find((entry) => entry.id === layerId)
      : undefined;
  const outside: OutsideChange | undefined = liveLayer && {
    undo: () => setLiveZoom(scene.id, layerId, liveLayer.zoom),
    redo: () => setLiveZoom(scene.id, layerId, zoom),
  };

  editProduction(
    (current) => ({
      ...current,
      scenes: current.scenes.map((entry) =>
        entry.id === scene.id
          ? {
              ...entry,
              layers: patchItem(entry.layers, layerId, { zoom }),
              updatedAt: now(),
            }
          : entry,
      ),
      program:
        liveLayer && current.program
          ? {
              ...current.program,
              layers: patchItem(current.program.layers, layerId, { zoom }),
            }
          : current.program,
    }),
    { coalesceKey: `zoom:${layerId}`, outside },
  );
  trackSceneEdited(scene.id);
};

export const stepItemZoom = (layer: Layer, step: ZoomStep): void => {
  const range = zoomRangeOf(layer);
  if (range) setItemZoom(layer.id, steppedZoom(layer.zoom, step, range));
};
