import type {
  Manuscript,
  ScripturePassage,
  SlideDeckDoc,
} from "../../../types";
import type { DeckLayer, Layer } from "../types/layer";
import {
  deckDocOf,
  isDeckLayer,
  libraryDeckDoc,
  ownDeckDoc,
  type DeckLibrary,
} from "./deckContent";

const withDeckDoc = (layer: DeckLayer, doc: SlideDeckDoc | null): Layer =>
  layer.type === "manuscript"
    ? { ...layer, manuscript: doc as Manuscript | null }
    : { ...layer, passage: doc as ScripturePassage | null };

/* Live items that follow a library passage or manuscript keep the words they had when it changes, so the room sees the change only on GO LIVE. */
export const holdLibraryWords = (
  layers: Layer[],
  before: DeckLibrary,
  after: DeckLibrary,
): Layer[] => {
  let held = false;
  const next = layers.map((layer) => {
    if (!isDeckLayer(layer) || ownDeckDoc(layer)) return layer;
    const shown = libraryDeckDoc(layer, before);
    if (!shown || shown === libraryDeckDoc(layer, after)) return layer;
    held = true;
    return withDeckDoc(layer, shown);
  });
  return held ? next : layers;
};

const withoutSaveTime = (doc: SlideDeckDoc): SlideDeckDoc => {
  const { updatedAt: _savedAt, ...words } = doc;
  return words as SlideDeckDoc;
};

/* What an item puts on screen, whether its words are its own copy or the library's, so the two can be compared. */
export const shownLayerOf = (layer: Layer, library: DeckLibrary): Layer => {
  if (!isDeckLayer(layer)) return layer;
  const doc = deckDocOf(layer, library);
  return withDeckDoc(layer, doc ? withoutSaveTime(doc) : null);
};
