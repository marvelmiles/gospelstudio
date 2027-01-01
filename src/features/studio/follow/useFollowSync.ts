import type { DeckLayer } from "../types/layer";
import { isDeckLayer } from "../lib/deckContent";
import { useProgram } from "../store/productionStore";
import { changeDeckInPreview, changeDeckLive } from "./followActions";
import { endFollowSearch, useFollowStore } from "./followStore";
import { showsSameDeck, type DeckPatch } from "./lib/deckSync";

export interface FollowSync {
  /** The item is on the Live screen, so a finished search can go straight there. */
  isOnAir: boolean;
  /** The Live screen also shows the same words, so stepping moves both. */
  isInStep: boolean;
  /** The slide the Live screen shows while it is in step, so the tray can mark it apart from the Preview's. */
  liveSlideIndex: number | null;
  submit: (patch: DeckPatch) => void;
}

export const useFollowSync = (layer: DeckLayer): FollowSync => {
  const liveLayer = useProgram()?.layers.find((entry) => entry.id === layer.id);
  const isOnAir = Boolean(liveLayer);
  const isInStep = showsSameDeck(layer, liveLayer);
  const liveSlideIndex =
    isInStep && liveLayer && isDeckLayer(liveLayer)
      ? liveLayer.slideIndex
      : null;

  return {
    isOnAir,
    isInStep,
    liveSlideIndex,
    submit: (patch) => {
      if (isOnAir) changeDeckLive(layer.id, patch);
      else changeDeckInPreview(layer.id, patch);
      endFollowSearch();
    },
  };
};

export const keepFollowDraft = (): void => {
  const { draft } = useFollowStore.getState();
  if (draft) changeDeckInPreview(draft.layerId, draft.patch);
  endFollowSearch();
};
