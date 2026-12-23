import type {
  Manuscript,
  ScripturePassage,
  SlideDeckDoc,
} from "../../../types";
import { now } from "../../../lib/id";
import { useStore } from "../../../store/useStore";
import type { BibleLayer, DeckLayer, ManuscriptLayer } from "../types/layer";
import {
  libraryManuscriptOf,
  libraryPassageOf,
  ownDeckDoc,
} from "../lib/deckContent";
import {
  syncWords,
  syncWordsInText,
  wordEditsBetween,
  type WordEdit,
} from "../lib/wordSync";
import { updateSceneItem } from "./itemActions";
import {
  editProduction,
  useProductionStore,
  type OutsideChange,
} from "./productionStore";

interface LibrarySync {
  /* The library copy with the word fixes in, or null when the item has none. */
  doc: SlideDeckDoc | null;
  applied: number;
  missed: number;
  /* Puts the library copy back and forward again, for undo and redo. */
  change?: OutsideChange;
}

const NO_LIBRARY: LibrarySync = { doc: null, applied: 0, missed: 0 };

const libraryChange = <T extends SlideDeckDoc>(
  before: T,
  after: T,
  save: (doc: T) => void,
): OutsideChange => ({
  undo: () => save({ ...before, updatedAt: now() }),
  redo: () => save({ ...after, updatedAt: now() }),
});

const syncManuscript = (
  layer: ManuscriptLayer,
  edits: WordEdit[],
): LibrarySync => {
  const state = useStore.getState();
  const library = libraryManuscriptOf(layer, state);
  if (!library) return NO_LIBRARY;
  const { doc, applied, missed } = syncWords(library, edits);
  if (!applied) return { doc, applied, missed };
  const fixed: Manuscript = {
    ...doc,
    body: syncWordsInText(doc.body, edits),
    updatedAt: now(),
  };
  state.upsertManuscript(fixed);
  const save = (manuscript: Manuscript) =>
    useStore.getState().upsertManuscript(manuscript);
  return { doc, applied, missed, change: libraryChange(library, fixed, save) };
};

const syncPassage = (layer: BibleLayer, edits: WordEdit[]): LibrarySync => {
  const state = useStore.getState();
  const library = libraryPassageOf(layer, state);
  if (!library) return NO_LIBRARY;
  const { doc, applied, missed } = syncWords(library, edits);
  if (!applied) return { doc, applied, missed };
  const fixed: ScripturePassage = { ...doc, updatedAt: now() };
  state.upsertScripture(fixed);
  const save = (passage: ScripturePassage) =>
    useStore.getState().upsertScripture(passage);
  return { doc, applied, missed, change: libraryChange(library, fixed, save) };
};

const looksTheSame = (a: SlideDeckDoc, b: SlideDeckDoc): boolean =>
  JSON.stringify(a.style ?? null) === JSON.stringify(b.style ?? null) &&
  a.slides.length === b.slides.length &&
  a.slides.every(
    (slide, index) =>
      JSON.stringify(slide.lines) === JSON.stringify(b.slides[index].lines),
  );

const keepInProduction = (
  layer: DeckLayer,
  draft: SlideDeckDoc,
  outside: OutsideChange | undefined,
): void => {
  const copy = { ...draft, updatedAt: now() };
  if (layer.type === "manuscript")
    updateSceneItem<ManuscriptLayer>(
      layer.id,
      { manuscript: copy as Manuscript },
      { outside },
    );
  else
    updateSceneItem<BibleLayer>(
      layer.id,
      { passage: copy as ScripturePassage },
      { outside },
    );
};

const syncsWordFixes = (): boolean =>
  useProductionStore.getState().production?.settings.syncWordFixes ?? true;

const savedMessage = (
  layer: DeckLayer,
  sync: LibrarySync,
  keptHere: boolean,
  heldBack: boolean,
): string => {
  const noun = layer.type === "manuscript" ? "manuscript" : "passage";
  if (heldBack)
    return `Saved for this production. The ${noun} in your library stays as it was, as set in Studio settings.`;
  if (sync.missed)
    return `Saved here. ${sync.missed} word ${sync.missed === 1 ? "change" : "changes"} could not be found in the ${noun} in your library, so it was left as it was.`;
  if (sync.applied && keptHere)
    return `Saved. The word changes are in the ${noun} in your library too, and the look stays in this production.`;
  if (sync.applied)
    return `Saved. The word changes are in the ${noun} in your library too.`;
  return "Saved for this production.";
};

/* Word fixes go to the library copy as well, keeping its own formatting. Formatting and look changes stay in this production. */
export const saveDeckText = (
  layer: DeckLayer,
  original: SlideDeckDoc,
  draft: SlideDeckDoc,
): void => {
  if (looksTheSame(original, draft)) return;
  const edits = wordEditsBetween(original, draft);
  const heldBack = edits.length > 0 && !syncsWordFixes();
  const sync =
    edits.length && !heldBack
      ? layer.type === "manuscript"
        ? syncManuscript(layer, edits)
        : syncPassage(layer, edits)
      : NO_LIBRARY;
  const followsLibrary = !ownDeckDoc(layer);
  const libraryShowsDraft =
    followsLibrary &&
    !sync.missed &&
    sync.doc !== null &&
    looksTheSame(sync.doc, draft);
  const keptHere = !libraryShowsDraft;
  if (keptHere) keepInProduction(layer, draft, sync.change);
  else editProduction((production) => production, { outside: sync.change });
  useStore
    .getState()
    .pushToast(
      savedMessage(layer, sync, keptHere && Boolean(sync.applied), heldBack),
    );
};
