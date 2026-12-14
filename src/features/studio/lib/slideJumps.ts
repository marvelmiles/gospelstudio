import type { ScripturePassage, Slide, SlideDeckDoc } from "../../../types";
import {
  FIXED_SHORTCUT_BY_LETTER,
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
