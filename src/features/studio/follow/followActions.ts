import { now } from "../../../lib/id";
import type { DeckLayer } from "../types/layer";
import { isDeckLayer } from "../lib/deckContent";
import type { ContentPosition } from "../lib/contentPaging";
import { patchItem } from "../lib/linkedItems";
import { trackSceneEdited } from "../lib/studioAnalytics";
import { showItemPage } from "../store/itemActions";
import {
  revealLayerInPreview,
  showLayerPage,
  updateLayer,
} from "../store/layerActions";
import { selectLayer, useEditorStore } from "../store/editorStore";
import { previewSceneOf } from "../lib/productionFactory";
import { editProduction, useProductionStore } from "../store/productionStore";
import { chooseFollowTarget } from "./followStore";
import { deckContentOf, type DeckPatch } from "./lib/deckSync";

const followKey = (layerId: string): string => `follow:${layerId}`;

/* Following a deck item that is selected moves the selection too, so the sidebar and the bar agree. */
export const switchFollowTarget = (
  layer: DeckLayer,
  takesFocus: boolean,
): void => {
  chooseFollowTarget(layer.id, takesFocus);
  const { selectedLayerId } = useEditorStore.getState();
  const { production } = useProductionStore.getState();
  const selected =
    production &&
    previewSceneOf(production).layers.find(
      (entry) => entry.id === selectedLayerId,
    );
  if (selected && isDeckLayer(selected)) selectLayer(layer.id);
};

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

/* A tile picked in the tray. The Preview shows it straight away: its item is shown, brought in front of anything covering it and selected. The Live screen keeps what it shows until GO LIVE sends exactly this. */
export const prepareDeckPage = (
  layer: DeckLayer,
  position: ContentPosition,
): void => {
  showLayerPage(layer, position);
  revealLayerInPreview(layer.id);
  selectLayer(layer.id);
};

export const prepareDeck = (layerId: string, patch: DeckPatch): void => {
  changeDeckInPreview(layerId, patch);
  revealLayerInPreview(layerId);
  selectLayer(layerId);
};

export const showDeckPage = (
  layer: DeckLayer,
  position: ContentPosition,
  isLive: boolean,
): void =>
  isLive ? showItemPage(layer, position) : showLayerPage(layer, position);
