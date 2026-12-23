import { useEffect } from "react";
import { setFollowDraft } from "./followStore";
import type { DeckPatch } from "./lib/deckSync";

/* Draws what the search has found in the Preview for as long as the search is open. */
export const useFollowDraft = (
  layerId: string,
  patch: DeckPatch | null,
): void => {
  useEffect(() => {
    if (!patch) return;
    setFollowDraft({ layerId, patch });
    return () => setFollowDraft(null);
  }, [layerId, patch]);
};
