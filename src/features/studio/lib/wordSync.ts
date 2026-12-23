import type { Slide, SlideDeckDoc } from "../../../types";
import { replaceRange } from "../../../lib/inlineDocument";
import {
  parseInlineSegments,
  stripInlineFormatting,
} from "../../../lib/inlineFormat";
import { slideBodySyntax, type TextSyntax } from "../../../lib/textSyntax";
import { trimLineOverrides } from "../../editor/deckEditor/slideEditHelpers";

/* A change to the words of some neighbouring lines, without their formatting. */
export interface WordEdit {
  slideId: string;
  before: string[];
  after: string[];
}

const wordsOf = (lines: string[]): string[] => lines.map(stripInlineFormatting);

const sameLines = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((line, index) => line === b[index]);

const commonPrefix = (a: string[], b: string[], limit: number): number => {
  let count = 0;
  while (count < limit && a[count] === b[count]) count++;
  return count;
};

const commonSuffix = (a: string[], b: string[], limit: number): number => {
  let count = 0;
  while (count < limit && a[a.length - 1 - count] === b[b.length - 1 - count])
    count++;
  return count;
};

/* Lines added or removed: the changed run, with one unchanged neighbour kept when nothing else marks where it goes. */
const changedRun = (
  slideId: string,
  before: string[],
  after: string[],
): WordEdit | null => {
  const shortest = Math.min(before.length, after.length);
  let head = commonPrefix(before, after, shortest);
  let tail = commonSuffix(before, after, shortest - head);
  if (head + tail === before.length) {
    if (head > 0) head--;
    else if (tail > 0) tail--;
    else return null;
  }
  return {
    slideId,
    before: before.slice(head, before.length - tail),
    after: after.slice(head, after.length - tail),
  };
};

const slideWordEdits = (original: Slide, edited: Slide): WordEdit[] => {
  const before = wordsOf(original.lines);
  const after = wordsOf(edited.lines);
  if (sameLines(before, after)) return [];
  if (before.length !== after.length) {
    const run = changedRun(edited.id, before, after);
    return run ? [run] : [];
  }
  return before.flatMap((line, index) =>
    line === after[index]
      ? []
      : [{ slideId: edited.id, before: [line], after: [after[index]] }],
  );
};

/* Only the words that changed, so bold, colours and sizes stay out of it. */
export const wordEditsBetween = (
  original: SlideDeckDoc,
  edited: SlideDeckDoc,
): WordEdit[] =>
  edited.slides.flatMap((slide) => {
    const was = original.slides.find((entry) => entry.id === slide.id);
    return was ? slideWordEdits(was, slide) : [];
  });

const sharedStart = (a: string, b: string): number => {
  const limit = Math.min(a.length, b.length);
  let count = 0;
  while (count < limit && a[count] === b[count]) count++;
  return count;
};

const sharedEnd = (a: string, b: string, limit: number): number => {
  let count = 0;
  while (count < limit && a[a.length - 1 - count] === b[b.length - 1 - count])
    count++;
  return count;
};

const sourceOffsetInLine = (line: string, wordOffset: number): number => {
  let seen = 0;
  for (const segment of parseInlineSegments(line)) {
    const length = segment.text.length;
    if (wordOffset <= seen + length) {
      const inside = wordOffset - seen;
      const isPlain = segment.sourceEnd - segment.sourceStart === length;
      if (isPlain) return segment.sourceStart + inside;
      return inside === 0 ? segment.sourceStart : segment.sourceEnd;
    }
    seen += length;
  }
  return line.length;
};

/* Where a position in the bare words falls in the text with its formatting marks. */
const sourceOffset = (lines: string[], wordOffset: number): number => {
  let remaining = wordOffset;
  let lineStart = 0;
  for (const line of lines) {
    const words = stripInlineFormatting(line).length;
    if (remaining <= words)
      return lineStart + sourceOffsetInLine(line, remaining);
    remaining -= words + 1;
    lineStart += line.length + 1;
  }
  return lineStart - 1;
};

const findRun = (lines: string[], run: string[]): number => {
  const words = wordsOf(lines);
  for (let start = 0; start + run.length <= words.length; start++)
    if (run.every((line, offset) => words[start + offset] === line))
      return start;
  return -1;
};

/* Puts the new words in place of the old ones and keeps the formatting around them. Null when the old words are not there. */
export const applyWordEdit = (
  lines: string[],
  edit: Pick<WordEdit, "before" | "after">,
  syntax: TextSyntax,
): string[] | null => {
  const start = findRun(lines, edit.before);
  if (start < 0) return null;
  const run = lines.slice(start, start + edit.before.length);
  const before = edit.before.join("\n");
  const after = edit.after.join("\n");
  const head = sharedStart(before, after);
  const tail = sharedEnd(
    before,
    after,
    Math.min(before.length, after.length) - head,
  );
  const rewritten = replaceRange(
    run.join("\n"),
    sourceOffset(run, head),
    sourceOffset(run, before.length - tail),
    after.slice(head, after.length - tail),
    syntax,
  ).text.split("\n");
  return [
    ...lines.slice(0, start),
    ...rewritten,
    ...lines.slice(start + edit.before.length),
  ];
};

const slidesInSearchOrder = (slides: Slide[], slideId: string): Slide[] => {
  const same = slides.filter((slide) => slide.id === slideId);
  return [...same, ...slides.filter((slide) => slide.id !== slideId)];
};

const applyToSlides = (slides: Slide[], edit: WordEdit): Slide[] | null => {
  for (const slide of slidesInSearchOrder(slides, edit.slideId)) {
    const lines = applyWordEdit(slide.lines, edit, slideBodySyntax(slide));
    if (!lines) continue;
    return slides.map((entry) =>
      entry === slide
        ? {
            ...entry,
            lines,
            lineOverrides: trimLineOverrides(entry.lineOverrides, lines.length),
          }
        : entry,
    );
  }
  return null;
};

export interface WordSyncResult<T> {
  doc: T;
  applied: number;
  missed: number;
}

/* Copies word fixes into another copy of the same words, such as the one in the library, matching by the old words so its own formatting stays. */
export const syncWords = <T extends SlideDeckDoc>(
  target: T,
  edits: WordEdit[],
): WordSyncResult<T> => {
  let slides = target.slides;
  let applied = 0;
  for (const edit of edits) {
    const next = applyToSlides(slides, edit);
    if (!next) continue;
    slides = next;
    applied++;
  }
  return {
    doc: applied ? { ...target, slides } : target,
    applied,
    missed: edits.length - applied,
  };
};

/* The same fixes in a manuscript's source text, so making its slides again keeps them. */
export const syncWordsInText = (text: string, edits: WordEdit[]): string => {
  let lines = text.split("\n");
  for (const edit of edits)
    lines = applyWordEdit(lines, edit, "lists") ?? lines;
  return lines.join("\n");
};
