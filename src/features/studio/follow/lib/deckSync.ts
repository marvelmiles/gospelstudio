import type {
  BibleLayer,
  DeckLayer,
  Layer,
  LayerPatch,
  ManuscriptLayer,
} from "../../types/layer";
import { isDeckLayer, ownDeckDoc } from "../../lib/deckContent";

export type DeckPatch = LayerPatch<BibleLayer> | LayerPatch<ManuscriptLayer>;

/* What an item shows, without where it sits or how it looks. */
export const deckContentOf = (layer: DeckLayer): DeckPatch => {
  const { name, slideIndex, part } = layer;
  return layer.type === "bible"
    ? {
        name,
        slideIndex,
        part,
        passageId: layer.passageId,
        passage: layer.passage,
      }
    : {
        name,
        slideIndex,
        part,
        manuscriptId: layer.manuscriptId,
        manuscript: layer.manuscript,
      };
};

const libraryIdOf = (layer: DeckLayer): string | null =>
  layer.type === "bible" ? layer.passageId : layer.manuscriptId;

/* True while the live item holds the same words as the one in the Preview, whichever slide each is on. */
export const showsSameDeck = (
  layer: DeckLayer,
  liveLayer: Layer | undefined,
): boolean => {
  if (!liveLayer || !isDeckLayer(liveLayer) || liveLayer.type !== layer.type)
    return false;
  const doc = ownDeckDoc(layer);
  const liveDoc = ownDeckDoc(liveLayer);
  return (
    libraryIdOf(layer) === libraryIdOf(liveLayer) &&
    doc?.id === liveDoc?.id &&
    doc?.updatedAt === liveDoc?.updatedAt
  );
};
