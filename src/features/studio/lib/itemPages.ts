import type {
  Manuscript,
  Prefs,
  ScripturePassage,
  Theme,
} from "../../../types";
import type { DeckLayer, Layer } from "../types/layer";
import {
  deckPages,
  pagesOf,
  type ContentPage,
  type PagedLayer,
} from "./contentPaging";
import { deckDocOf, fallbackThemeIdOf, isDeckLayer } from "./deckContent";
import type { DeckLook } from "./deckLayout";
import { linkedLayers } from "./linkedItems";
import type { TextFitting } from "./textFit";
import { layoutText } from "./textLayout";

export interface ContentLibrary {
  manuscripts: Manuscript[];
  scriptures: ScripturePassage[];
  themes: Theme[];
  prefs: Prefs;
}

export const isPagedLayer = (layer: Layer): layer is PagedLayer =>
  isDeckLayer(layer) || layer.type === "text";

export const deckLookOf = (
  layer: DeckLayer,
  library: ContentLibrary,
): DeckLook | null => {
  const doc = deckDocOf(layer, library);
  const themeId =
    doc?.defaultThemeId || fallbackThemeIdOf(layer, library.prefs);
  const theme =
    library.themes.find((entry) => entry.id === themeId) ?? library.themes[0];
  return doc && theme ? { doc, theme } : null;
};

/* Everything an item can show, one page at a time, counted for the group of clones it belongs to. */
export const itemPages = (
  layer: PagedLayer,
  layers: Layer[],
  library: ContentLibrary,
  fitting: TextFitting,
): ContentPage[] => {
  const group = [layer, ...linkedLayers(layers, layer)];
  if (layer.type === "text")
    return pagesOf([
      Math.max(
        ...group.map((entry) =>
          entry.type === "text" ? layoutText(entry, fitting).partCount : 1,
        ),
      ),
    ]);
  const look = deckLookOf(layer, library);
  return look ? deckPages(group.filter(isDeckLayer), look, fitting) : [];
};
