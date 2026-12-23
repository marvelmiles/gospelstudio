import type { Manuscript, Slide, SlideDeckDoc } from "../../../../types";
import { stripInlineFormatting } from "../../../../lib/inlineFormat";
import { buildSearchIndex } from "../../../../lib/search";
import { slideForNumber } from "../../lib/slideJumps";

export interface ManuscriptIndexEntry {
  manuscript: Manuscript;
  titleIndex: string;
  slideIndexes: string[];
}

export interface ManuscriptMatch {
  manuscript: Manuscript;
  slideIndex: number;
}

const NUMBER_ONLY = /^(?:v\s*)?(\d+)$/i;
const MIN_LIBRARY_LETTERS = 2;

export const slideWords = (slide: Slide | undefined): string =>
  slide?.lines.map(stripInlineFormatting).join(" ") ?? "";

const hasEveryWord = (index: string, words: string[]): boolean =>
  words.every((word) => index.includes(word));

const searchWords = (query: string): string[] =>
  buildSearchIndex([query]).split(" ").filter(Boolean);

export const slideSearchIndexes = (doc: SlideDeckDoc): string[] =>
  doc.slides.map((slide) => buildSearchIndex([slide.label, slideWords(slide)]));

/* A number on its own means the slide with that number in the editor; anything else is matched against labels and words. */
export const matchSlides = (
  doc: SlideDeckDoc,
  slideIndexes: string[],
  query: string,
): number[] => {
  const number = NUMBER_ONLY.exec(query.trim());
  if (number) {
    const slideIndex = slideForNumber(doc, Number(number[1]));
    return slideIndex === null ? [] : [slideIndex];
  }
  const words = searchWords(query);
  if (words.length === 0) return [];
  return slideIndexes.flatMap((index, slideIndex) =>
    hasEveryWord(index, words) ? [slideIndex] : [],
  );
};

/* Preachers move forward, so the next match after the slide on screen is the likeliest one. */
export const likeliestMatch = (
  matches: number[],
  currentSlideIndex: number,
): number => {
  const ahead = matches.findIndex((slide) => slide > currentSlideIndex);
  return ahead < 0 ? 0 : ahead;
};

/* A library of hundreds of hymns takes a moment to index, so each manuscript is only read again once it changes. */
const indexed = new WeakMap<Manuscript, ManuscriptIndexEntry>();

const indexEntryOf = (manuscript: Manuscript): ManuscriptIndexEntry => {
  const known = indexed.get(manuscript);
  if (known) return known;
  const entry = {
    manuscript,
    titleIndex: buildSearchIndex([manuscript.title, manuscript.author]),
    slideIndexes: slideSearchIndexes(manuscript),
  };
  indexed.set(manuscript, entry);
  return entry;
};

export const manuscriptSearchIndex = (
  manuscripts: Manuscript[],
): ManuscriptIndexEntry[] =>
  manuscripts.filter((manuscript) => !manuscript.deleted).map(indexEntryOf);

/* Titles come first, then manuscripts with a slide that holds the words, opened on that slide. */
export const matchManuscripts = (
  entries: ManuscriptIndexEntry[],
  query: string,
  currentId: string | null,
  limit: number,
): ManuscriptMatch[] => {
  const words = searchWords(query);
  if (words.join("").length < MIN_LIBRARY_LETTERS) return [];
  const byTitle: ManuscriptMatch[] = [];
  const byWords: ManuscriptMatch[] = [];
  for (const { manuscript, titleIndex, slideIndexes } of entries) {
    if (manuscript.id === currentId) continue;
    if (hasEveryWord(titleIndex, words)) {
      byTitle.push({ manuscript, slideIndex: 0 });
      if (byTitle.length === limit) break;
      continue;
    }
    if (byWords.length === limit) continue;
    const slideIndex = slideIndexes.findIndex((index) =>
      hasEveryWord(index, words),
    );
    if (slideIndex >= 0) byWords.push({ manuscript, slideIndex });
  }
  return [...byTitle, ...byWords].slice(0, limit);
};
