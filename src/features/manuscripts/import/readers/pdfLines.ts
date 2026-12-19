import type { FlowParagraph } from "../flowBlocks";
import type { SlideText } from "../slideBlocks";
import type { SourceLine } from "../sourceDocument";
import { BULLET_MARKER } from "./listMarkers";

export interface PdfTextPiece {
  text: string;
  x: number;
  y: number;
  width: number;
  size: number;
  bold: boolean;
}

export interface PdfLine {
  text: string;
  x: number;
  y: number;
  size: number;
  bold: boolean;
}

const SAME_LINE_SHARE = 0.45;
const WORD_GAP_SHARE = 0.16;
const STANZA_GAP_RATIO = 1.4;
const HEADING_RATIO = 1.15;
const SLIDE_TITLE_RATIO = 1.15;
const RUNNING_LINE_MIN_PAGES = 3;
const RUNNING_LINE_SHARE = 0.4;

const PAGE_NUMBER =
  /^(?:page\s*)?[-–—]?\s*\d{1,4}\s*[-–—]?(?:\s*(?:of|\/)\s*\d{1,4})?$/i;
/* The two private-use letters are what Word's Symbol and Wingdings bullets turn into inside a PDF. */
const BULLET = /^[•▪◦‣●○■□\uF0B7\uF0A7]\s*/;
const NUMBERED = /^\(?(?:\d{1,3}|[ivxIVX]{1,5})[.)]\s+\S/;
const CARRIES_ON = /[,;:\-–—]$/;

const median = (values: number[]): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

export const joinPieces = (pieces: PdfTextPiece[]): PdfLine[] => {
  const lines: PdfLine[] = [];
  let open: (PdfLine & { endX: number }) | null = null;

  for (const piece of pieces) {
    const isBlank = !piece.text.trim();
    const size: number = piece.size || open?.size || 0;
    if (open && Math.abs(piece.y - open.y) <= size * SAME_LINE_SHARE) {
      const gap = piece.x - open.endX;
      const needsSpace =
        gap > size * WORD_GAP_SHARE &&
        !open.text.endsWith(" ") &&
        !piece.text.startsWith(" ");
      open.text += (needsSpace ? " " : "") + piece.text;
      open.endX = piece.x + piece.width;
      if (!isBlank) {
        open.bold = open.bold && piece.bold;
        open.size = Math.max(open.size, size);
      }
      continue;
    }
    if (isBlank) continue;
    open = { ...piece, size, endX: piece.x + piece.width };
    lines.push(open);
  }

  return lines
    .map(({ text, x, y, size, bold }) => ({
      text: text.replace(/\s+/g, " ").trim(),
      x,
      y,
      size,
      bold,
    }))
    .filter((line) => line.text);
};

const gapsOf = (lines: PdfLine[]): (number | null)[] =>
  lines.map((line, index) => {
    const above = lines[index - 1];
    if (!above || line.y >= above.y) return null;
    return (above.y - line.y) / Math.max(above.size, line.size, 1);
  });

const isNumber = (value: number | null): value is number => value !== null;

const startsStanza = (gap: number | null, usualGap: number): boolean =>
  gap === null || gap > usualGap * STANZA_GAP_RATIO;

const commonSize = (lines: PdfLine[]): number => {
  const letters = new Map<number, number>();
  for (const { size, text } of lines) {
    const rounded = Math.round(size * 2) / 2;
    letters.set(rounded, (letters.get(rounded) ?? 0) + text.length);
  }
  return [...letters].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
};

const runningKey = (text: string): string =>
  text.toLowerCase().replace(/\d+/g, "#");

/* Page numbers and the same words printed at the edge of most pages are not part of the text. */
const withoutPageFurniture = (pages: PdfLine[][]): PdfLine[][] => {
  const seen = new Map<string, number>();
  for (const lines of pages)
    for (const key of new Set(
      [lines[0], lines[lines.length - 1]]
        .filter(Boolean)
        .map((line) => runningKey(line.text)),
    ))
      seen.set(key, (seen.get(key) ?? 0) + 1);

  const isFurniture = (line: PdfLine | undefined): boolean => {
    if (!line) return false;
    if (PAGE_NUMBER.test(line.text)) return true;
    const count = seen.get(runningKey(line.text)) ?? 0;
    return (
      count >= RUNNING_LINE_MIN_PAGES &&
      count >= pages.length * RUNNING_LINE_SHARE
    );
  };

  return pages.map((lines) => {
    let start = 0;
    let end = lines.length;
    while (start < end && isFurniture(lines[start])) start += 1;
    while (end > start && isFurniture(lines[end - 1])) end -= 1;
    return lines.slice(start, end);
  });
};

const readMarker = (text: string): { text: string; marker: string | null } => {
  const bullet = text.match(BULLET);
  return bullet
    ? { text: text.slice(bullet[0].length), marker: BULLET_MARKER }
    : { text, marker: null };
};

const startsItem = (text: string): boolean =>
  BULLET.test(text) || NUMBERED.test(text);

const continuesOverPage = (
  last: PdfLine | undefined,
  first: PdfLine | undefined,
): boolean =>
  Boolean(
    last &&
    first &&
    !startsItem(first.text) &&
    Math.abs(last.size - first.size) < 1 &&
    (CARRIES_ON.test(last.text) || /^\p{Ll}/u.test(first.text)),
  );

const BLANK_LINE: FlowParagraph = {
  lines: [],
  marker: null,
  heading: null,
  emphasized: false,
  startsParagraph: true,
  afterPageBreak: false,
  pictures: [],
};

export interface PdfPicture {
  id: string;
  /** How much of the page it covers, from 0 to 1. */
  share: number;
  centerY: number;
}

export interface PdfPageContent {
  lines: PdfLine[];
  pictures: PdfPicture[];
}

const BACKDROP_SHARE = 0.6;

const pictureParagraph = ({ id }: PdfPicture): FlowParagraph => ({
  ...BLANK_LINE,
  pictures: [id],
});

/* A picture filling the page sits behind all its words. Any other picture goes with the words under it. */
export const flowParagraphs = (pages: PdfPageContent[]): FlowParagraph[] => {
  const texts = withoutPageFurniture(pages.map((page) => page.lines));
  const written = texts.flat();
  const bodySize = commonSize(written);
  const gaps = texts.map(gapsOf);
  const usualGap = median(gaps.flat().filter(isNumber));
  const headingSizes = [
    ...new Set(
      written
        .map((line) => Math.round(line.size))
        .filter((size) => size >= bodySize * HEADING_RATIO),
    ),
  ].sort((a, b) => b - a);
  const headingOf = (line: PdfLine): number | null => {
    const rank = headingSizes.indexOf(Math.round(line.size));
    return rank < 0 ? null : rank + 1;
  };

  const paragraphs: FlowParagraph[] = [];
  texts.forEach((lines, page) => {
    const backdrop = pages[page].pictures.find(
      (picture) => picture.share >= BACKDROP_SHARE,
    );
    const placed = pages[page].pictures
      .filter((picture) => picture !== backdrop)
      .sort((a, b) => b.centerY - a.centerY);
    if (!lines.length && backdrop) paragraphs.push(pictureParagraph(backdrop));

    const previousLines = texts[page - 1] ?? [];
    const isContinued = continuesOverPage(
      previousLines[previousLines.length - 1],
      lines[0],
    );
    if (page > 0 && !isContinued) paragraphs.push(BLANK_LINE);

    lines.forEach((line, index) => {
      let isNew =
        index === 0 ? !isContinued : startsStanza(gaps[page][index], usualGap);
      while (placed.length && placed[0].centerY > line.y) {
        paragraphs.push(...placed.splice(0, 1).map(pictureParagraph));
        isNew = true;
      }
      const heading = headingOf(line);
      const above = paragraphs[paragraphs.length - 1];
      if (heading !== null && !isNew && above?.heading === heading) {
        above.lines = [`${above.lines.join(" ")} ${line.text}`];
        return;
      }
      if (isNew && index > 0) paragraphs.push(BLANK_LINE);
      const { text, marker } = readMarker(line.text);
      paragraphs.push({
        ...BLANK_LINE,
        lines: [text],
        marker,
        heading,
        emphasized: line.bold,
        startsParagraph: isNew || startsItem(line.text),
        pictures: backdrop ? [backdrop.id] : [],
      });
    });
    paragraphs.push(...placed.map(pictureParagraph));
  });
  return paragraphs;
};

/* On a slide page the largest line at the top is its title when other words sit under it. */
export const slideTexts = (lines: PdfLine[]): SlideText[] => {
  const gaps = gapsOf(lines);
  const usualGap = Math.min(...gaps.filter(isNumber));
  const toSource = (line: PdfLine, index: number): SourceLine[] => {
    const isNew = startsStanza(gaps[index], usualGap);
    const source: SourceLine = {
      ...readMarker(line.text),
      startsParagraph: isNew || startsItem(line.text),
    };
    return isNew && index > 0
      ? [{ text: "", marker: null, startsParagraph: true }, source]
      : [source];
  };

  const [first, ...rest] = lines;
  const hasTitle =
    rest.length > 0 &&
    rest.every((line) => first.size >= line.size * SLIDE_TITLE_RATIO);
  if (!hasTitle) return [{ role: "body", lines: lines.flatMap(toSource) }];
  return [
    { role: "title", lines: toSource(first, 0) },
    {
      role: "body",
      lines: rest.flatMap((line, index) => toSource(line, index + 1)),
    },
  ];
};
