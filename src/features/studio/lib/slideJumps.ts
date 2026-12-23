import type { ScripturePassage, Slide, SlideDeckDoc } from "../../../types";
import {
  FIXED_SHORTCUT_BY_LETTER,
  FIXED_SHORTCUT_BY_TYPE,
  computeTagGroups,
} from "../../../lib/tagGroups";

const isPassage = (doc: SlideDeckDoc): doc is ScripturePassage =>
  "verses" in doc;

/* The first slide of each run of slides that came from the same verses. */
const flowStarts = (slides: Slide[]): number[] =>
  slides.flatMap((slide, index) =>
    index === 0 || !slide.flowId || slide.flowId !== slides[index - 1].flowId
      ? [index]
      : [],
  );

const slideOfVerse = (passage: ScripturePassage, verse: number): number => {
  const at = passage.verses.findIndex((entry) => entry.v === verse);
  if (at < 0) return -1;
  const group = Math.floor(at / Math.max(1, passage.versesPerSlide));
  return flowStarts(passage.slides)[group] ?? -1;
};

/* The verses whose words are on a slide. */
export const versesOnSlide = (
  passage: ScripturePassage,
  slideIndex: number,
): number[] => {
  const perSlide = Math.max(1, passage.versesPerSlide);
  const group = flowStarts(passage.slides).filter(
    (start) => start <= slideIndex,
  ).length;
  return passage.verses
    .slice((group - 1) * perSlide, group * perSlide)
    .map((verse) => verse.v);
};

const numberedSlide = (doc: SlideDeckDoc, number: number): number => {
  if (isPassage(doc)) return slideOfVerse(doc, number);
  if (doc.shortcutMode === "all-slides") return number - 1;
  return (
    computeTagGroups(doc.slides).find((group) => group.shortcutNum === number)
      ?.firstIndex ?? -1
  );
};

/* Follows the numbers shown in the editor: verses in a passage or a song, slides otherwise. A number the editor doesn't use means that slide. */
export const slideForNumber = (
  doc: SlideDeckDoc,
  number: number,
): number | null => {
  const numbered = numberedSlide(doc, number);
  if (doc.slides[numbered]) return numbered;
  return doc.slides[number - 1] ? number - 1 : null;
};

export const slideForTagLetter = (
  doc: SlideDeckDoc,
  letter: string,
): number | null => {
  if (isPassage(doc)) return null;
  const tag = FIXED_SHORTCUT_BY_LETTER[letter];
  if (!tag) return null;
  return (
    computeTagGroups(doc.slides).find((group) => group.type === tag.type)
      ?.firstIndex ?? null
  );
};

export interface SlideShortcut {
  /** Hold Ctrl, type this number, then let go of Ctrl. */
  number?: number;
  /** Ctrl and this letter jumps to the first slide of a part of a song, such as the chorus. */
  tag?: { letter: string; label: string };
}

const passageShortcuts = (
  passage: ScripturePassage,
): Map<number, SlideShortcut> => {
  const shortcuts = new Map<number, SlideShortcut>();
  for (const { v } of passage.verses) {
    const slideIndex = slideOfVerse(passage, v);
    if (passage.slides[slideIndex] && !shortcuts.has(slideIndex))
      shortcuts.set(slideIndex, { number: v });
  }
  return shortcuts;
};

/* The Ctrl shortcut drawn on each slide, matching what slideForNumber and slideForTagLetter jump to. */
export const slideShortcuts = (
  doc: SlideDeckDoc,
): Map<number, SlideShortcut> => {
  if (isPassage(doc)) return passageShortcuts(doc);
  if (doc.shortcutMode === "all-slides")
    return new Map(
      doc.slides.map((_, index) => [index, { number: index + 1 }]),
    );
  const taggedTypes = new Set<string>();
  return new Map(
    computeTagGroups(doc.slides).flatMap((group): [number, SlideShortcut][] => {
      /* A letter only reaches the first chorus, bridge or other part of its kind. */
      const isFirstOfType = !taggedTypes.has(group.type);
      taggedTypes.add(group.type);
      const tag = isFirstOfType
        ? FIXED_SHORTCUT_BY_TYPE[group.type]
        : undefined;
      return group.shortcutNum === undefined && !tag
        ? []
        : [[group.firstIndex, { number: group.shortcutNum, tag }]];
    }),
  );
};
