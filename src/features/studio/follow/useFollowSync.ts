import type { DeckLayer } from "../types/layer";
import { useProgram } from "../store/productionStore";
import { changeDeckInPreview, changeDeckLive } from "./followActions";
import { endFollowSearch, useFollowStore } from "./followStore";
import { showsSameDeck, type DeckPatch } from "./lib/deckSync";

export interface FollowSync {
  /** The item is on the Live screen, so a finished search can go straight there. */
  isOnAir: boolean;
  /** The Live screen also shows the same words, so stepping moves both. */
  isInStep: boolean;
  step: (patch: DeckPatch) => void;
  submit: (patch: DeckPatch) => void;
}

export const useFollowSync = (layer: DeckLayer): FollowSync => {
  const liveLayer = useProgram()?.layers.find((entry) => entry.id === layer.id);
  const isOnAir = Boolean(liveLayer);
  const isInStep = showsSameDeck(layer, liveLayer);

  const change = (patch: DeckPatch, isLive: boolean) =>
    isLive
      ? changeDeckLive(layer.id, patch)
      : changeDeckInPreview(layer.id, patch);

  return {
    isOnAir,
    isInStep,
    step: (patch) => change(patch, isInStep),
    submit: (patch) => {
      change(patch, isOnAir);
      endFollowSearch();
    },
  };
};

export const keepFollowDraft = (): void => {
  const { draft } = useFollowStore.getState();
  if (draft) changeDeckInPreview(draft.layerId, draft.patch);
  endFollowSearch();
};
