import { now } from "../../../lib/id";
import type { DeckLayer } from "../types/layer";
import { isDeckLayer } from "../lib/deckContent";
import type { ContentPosition } from "../lib/contentPaging";
import { patchItem } from "../lib/linkedItems";
import { trackSceneEdited } from "../lib/studioAnalytics";
import { showItemPage } from "../store/itemActions";
import { showLayerPage, updateLayer } from "../store/layerActions";
import { editProduction } from "../store/productionStore";
import { deckContentOf, type DeckPatch } from "./lib/deckSync";

const followKey = (layerId: string): string => `follow:${layerId}`;

export const changeDeckInPreview = (layerId: string, patch: DeckPatch): void =>
  updateLayer<DeckLayer>(layerId, patch, { coalesceKey: followKey(layerId) });

/* Sends this one item to the Live screen. Other unsent changes in the scene still wait for GO LIVE. */
export const changeDeckLive = (layerId: string, patch: DeckPatch): void => {
  const editedSceneIds: string[] = [];
  editProduction(
    (production) => {
      const { program } = production;
      if (!program) return production;
      const scenes = production.scenes.map((scene) => {
        const layers = patchItem(scene.layers, layerId, patch);
        if (layers === scene.layers) return scene;
        editedSceneIds.push(scene.id);
        return { ...scene, layers, updatedAt: now() };
      });
      const changed = scenes
        .flatMap((scene) => scene.layers)
        .find((layer) => layer.id === layerId);
      if (!changed || !isDeckLayer(changed)) return production;
      return {
        ...production,
        scenes,
        program: {
          ...program,
          layers: patchItem(program.layers, layerId, deckContentOf(changed)),
        },
      };
    },
    { coalesceKey: followKey(layerId) },
  );
  editedSceneIds.forEach(trackSceneEdited);
};

export const showDeckPage = (
  layer: DeckLayer,
  position: ContentPosition,
  isLive: boolean,
): void =>
  isLive ? showItemPage(layer, position) : showLayerPage(layer, position);
