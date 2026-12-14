import { parseInlineSegments } from "../../../lib/inlineFormat";
import { RAISED_SCALE, boldWeight } from "../../../lib/inlineStyle";
import {
  requestTextFont,
  textMeasurer,
  type TextFont,
  type TextMeasure,
} from "../../../lib/textMeasure";
import type { FitLine, FitWord } from "./textFit";

export interface WordStyle extends Required<TextFont> {
  lineHeight: number;
}

interface MeasureOptions {
  indent?: number;
  /* Runs of spaces keep their width, as typed. */
  keepsSpaces?: boolean;
  /* How many of the caller's units make one of the units sizes inside the text are set in. */
  inlineUnit?: number;
}

/* Browsers round glyph positions, so words are measured a hair wider than they are and a full row never wraps early. */
const ROUNDING_ROOM = 1.01;
const CLAUSE_END = /[,;:.!?]["'”’)]*$/;
const PIECES = /\n|[^\S\n]+|\S+/g;

const createMeasurers = () => {
  const measurers = new Map<string, TextMeasure>();
  return (font: TextFont): TextMeasure => {
    const key = JSON.stringify(font);
    const known = measurers.get(key);
    if (known) return known;
    requestTextFont(font);
    const measure = textMeasurer(font, { splitsLigatures: true });
    measurers.set(key, measure);
    return measure;
  };
};

/* Measures formatted text word by word, starting a new line at every line break. */
export const measureWords = (
  text: string,
  style: WordStyle,
  { indent = 0, keepsSpaces = false, inlineUnit = 1 }: MeasureOptions = {},
): FitLine[] => {
  const measurerOf = createMeasurers();
  const lines: FitLine[] = [];
  let words: FitWord[] = [];
  let tallest = style.fontSize;
  let gap = 0;
  let word: (FitWord & { text: string }) | null = null;

  const endWord = () => {
    if (!word) return;
    const { text: shown, ...measured } = word;
    words.push({ ...measured, endsClause: CLAUSE_END.test(shown) });
    word = null;
  };
  const endLine = () => {
    endWord();
    lines.push({ words, rowHeight: tallest * style.lineHeight, indent });
    words = [];
    tallest = style.fontSize;
    gap = 0;
  };

  for (const segment of parseInlineSegments(text)) {
    const inline = segment.style ?? {};
    const size =
      inline.fontSize === undefined
        ? style.fontSize
        : inline.fontSize * inlineUnit;
    const weight = inline.fontWeight ?? style.fontWeight;
    const measure = measurerOf({
      fontFamily: inline.fontFamily ?? style.fontFamily,
      fontSize:
        inline.raised && inline.fontSize === undefined
          ? size * RAISED_SCALE
          : size,
      fontWeight: segment.bold ? boldWeight(weight) : weight,
      letterSpacing:
        inline.letterSpacing === undefined
          ? style.letterSpacing
          : inline.letterSpacing * inlineUnit,
      uppercase: inline.uppercase ?? style.uppercase,
    });
    const isVerbatim =
      segment.sourceEnd - segment.sourceStart === segment.text.length;
    for (const match of segment.text.matchAll(PIECES)) {
      const [piece] = match;
      if (piece === "\n") {
        endLine();
        continue;
      }
      if (!piece.trim()) {
        endWord();
        const space = measure(keepsSpaces ? piece : " ") * ROUNDING_ROOM;
        gap = keepsSpaces ? gap + space : space;
        continue;
      }
      const start = isVerbatim
        ? segment.sourceStart + match.index
        : segment.sourceStart;
      const end = isVerbatim ? start + piece.length : segment.sourceEnd;
      const width = measure(piece) * ROUNDING_ROOM;
      if (!inline.raised) tallest = Math.max(tallest, size);
      if (word) {
        word.width += width;
        word.end = end;
        word.text += piece;
      } else {
        const leading = keepsSpaces && words.length === 0 ? gap : 0;
        word = {
          width: width + leading,
          gap,
          start,
          end,
          endsClause: false,
          text: piece,
        };
        gap = 0;
      }
    }
  }
  endLine();
  return lines;
};
