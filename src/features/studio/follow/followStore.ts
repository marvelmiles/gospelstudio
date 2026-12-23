import { useMemo } from "react";
import { create } from "zustand";
import type { Scene } from "../types/scene";
import { patchItem } from "../lib/linkedItems";
import { usePreviewScene } from "../store/productionStore";
import type { DeckPatch } from "./lib/deckSync";

const RECENT_LIMIT = 4;

/* What a search would show, drawn in the Preview only and gone again when the search is cancelled. */
export interface FollowDraft {
  layerId: string;
  patch: DeckPatch;
}

interface FollowStoreState {
  chosenLayerId: string | null;
  query: string;
  draft: FollowDraft | null;
  recentPassages: string[];
  /* Set while switching targets, so the search box of the next one carries on from the same keys. */
  takesFocus: boolean;
}

export const useFollowStore = create<FollowStoreState>()(() => ({
  chosenLayerId: null,
  query: "",
  draft: null,
  recentPassages: [],
  takesFocus: false,
}));

export const chooseFollowTarget = (
  chosenLayerId: string,
  takesFocus: boolean,
): void => useFollowStore.setState({ chosenLayerId, takesFocus, draft: null });

export const claimFollowFocus = (): boolean => {
  const { takesFocus } = useFollowStore.getState();
  if (takesFocus) useFollowStore.setState({ takesFocus: false });
  return takesFocus;
};

export const setFollowQuery = (query: string): void =>
  useFollowStore.setState({ query });

export const setFollowDraft = (draft: FollowDraft | null): void =>
  useFollowStore.setState({ draft });

export const endFollowSearch = (): void =>
  useFollowStore.setState({ query: "", draft: null });

export const rememberPassages = (references: string[]): void =>
  useFollowStore.setState(({ recentPassages }) => ({
    recentPassages: [...new Set([...references, ...recentPassages])].slice(
      0,
      RECENT_LIMIT,
    ),
  }));

/* The scene as the Preview draws it, with what is being searched for already in place. */
export const useShownScene = (): Scene | null => {
  const scene = usePreviewScene();
  const draft = useFollowStore((state) => state.draft);
  return useMemo(
    () =>
      scene && draft
        ? {
            ...scene,
            layers: patchItem(scene.layers, draft.layerId, draft.patch),
          }
        : scene,
    [scene, draft],
  );
};
