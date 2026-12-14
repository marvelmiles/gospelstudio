import { useMemo } from "react";
import { useStore } from "../../../store/useStore";
import type { Layer } from "../types/layer";
import type { Production } from "../types/production";
import {
  pageIndexOf,
  positionOf,
  type ContentPage,
  type PagedLayer,
} from "../lib/contentPaging";
import { itemPages, type ContentLibrary } from "../lib/itemPages";
import { useProductionStore } from "../store/productionStore";
import { useTextFitting } from "./useTextFitting";

const NO_LAYERS: Layer[] = [];

const layersAround = (production: Production | null, layer: Layer): Layer[] =>
  [
    production?.program?.layers,
    ...(production?.scenes.map((scene) => scene.layers) ?? []),
  ].find((layers) => layers?.includes(layer)) ?? NO_LAYERS;

export const useContentLibrary = (): ContentLibrary => {
  const manuscripts = useStore((state) => state.manuscripts);
  const scriptures = useStore((state) => state.scriptures);
  const themes = useStore((state) => state.themes);
  const prefs = useStore((state) => state.prefs);
  return useMemo(
    () => ({ manuscripts, scriptures, themes, prefs }),
    [manuscripts, scriptures, themes, prefs],
  );
};

export interface ContentPages {
  pages: ContentPage[];
  pageIndex: number;
}

export const useContentPages = (layer: PagedLayer): ContentPages => {
  const library = useContentLibrary();
  const fitting = useTextFitting();
  const layers = useProductionStore((state) =>
    layersAround(state.production, layer),
  );
  return useMemo(() => {
    const pages = itemPages(layer, layers, library, fitting);
    return { pages, pageIndex: pageIndexOf(pages, positionOf(layer)) };
  }, [layer, layers, library, fitting]);
};
