import type { Slide } from "../../../types";
import type { DeckLayer, TextLayer } from "../types/layer";
import { layoutDeckSlide, type DeckLook } from "./deckLayout";
import { clampIndex } from "./slidePosition";
import type { TextFitting } from "./textFit";

export interface ContentPosition {
  slideIndex: number;
  part: number;
}

export interface ContentPage extends ContentPosition {
  partCount: number;
}

export type PagedLayer = DeckLayer | TextLayer;

type PagedDeck = Pick<DeckLayer, "dimensions" | "zoom" | "fillFrame">;

export const pagesOf = (partCounts: number[]): ContentPage[] =>
  partCounts.flatMap((partCount, slideIndex) =>
    Array.from({ length: partCount }, (_, part) => ({
      slideIndex,
      part,
      partCount,
    })),
  );

/* Clones share the part they show, so a slide has as many parts as the clone that needs the most. */
export const deckPages = (
  layers: PagedDeck[],
  look: DeckLook,
  fitting: TextFitting,
): ContentPage[] =>
  pagesOf(
    look.doc.slides.map((slide) =>
      Math.max(
        1,
        ...layers.map(
          (layer) =>
            layoutDeckSlide(layer, slide, look, fitting)?.partCount ?? 1,
        ),
      ),
    ),
  );

export const positionOf = (layer: PagedLayer): ContentPosition => ({
  slideIndex: layer.type === "text" ? 0 : layer.slideIndex,
  part: layer.part,
});

export const positionPatch = (
  layer: PagedLayer,
  { slideIndex, part }: ContentPosition,
): Partial<ContentPosition> =>
  layer.type === "text" ? { part } : { slideIndex, part };

export const pageIndexOf = (
  pages: ContentPage[],
  { slideIndex, part }: ContentPosition,
): number => {
  const slideCount = (pages[pages.length - 1]?.slideIndex ?? -1) + 1;
  const shown = clampIndex(slideIndex, slideCount);
  const first = pages.findIndex((page) => page.slideIndex === shown);
  return first < 0 ? 0 : first + clampIndex(part, pages[first].partCount);
};

export const slideName = (slide: Slide | undefined, index: number): string =>
  slide?.label || `Slide ${index + 1}`;

export const pageName = (slides: Slide[], page: ContentPage): string => {
  const name = slideName(slides[page.slideIndex], page.slideIndex);
  return page.partCount > 1
    ? `${name}, part ${page.part + 1} of ${page.partCount}`
    : name;
};
