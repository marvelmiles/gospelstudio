/* Sizes words to fill a box, and breaks what doesn't fit into parts shown one after another. Lengths share one unit, chosen by the caller, and describe the words at scale 1. */

export interface FitWord {
  width: number;
  /* The space before the word, dropped when the word starts a row. */
  gap: number;
  endsClause: boolean;
  /* Where the word sits in the text it was measured from. */
  start: number;
  end: number;
}

export interface FitLine {
  words: FitWord[];
  rowHeight: number;
  indent: number;
}

export interface FitBox {
  width: number;
  height: number;
}

export interface TextCursor {
  line: number;
  word: number;
}

/* From the first word shown up to, but not including, the last. */
export interface TextPart {
  from: TextCursor;
  to: TextCursor;
}

interface FitOptions {
  body: FitLine[];
  /* Repeated under every part, such as a passage's reference. */
  footer?: FitLine[];
  box: FitBox;
  /* The range the words are sized in before zooming. */
  minScale: number;
  maxScale: number;
  zoom: number;
  breakdown: boolean;
}

/* What every text layout depends on besides the words themselves. */
export interface TextFitting {
  breakdown: boolean;
  /* Counts font loads, so sizes estimated without a font are not kept. */
  fontLoads: number;
}

export interface TextFit {
  scale: number;
  /* The footer shrinks with the words but never grows with a zoom, so it doesn't take their room. */
  footerScale: number;
  parts: TextPart[];
  overflows: boolean;
}

const EPSILON = 0.001;
const SEARCH_STEPS = 18;
const BALANCE_STEPS = 7;
const SMALLEST_SCALE = 0.02;
/* A part at least this full ends at the next line break instead of cutting a line in two. */
const FULL_ENOUGH = 0.5;
/* How much of a cut line must stay before the cut may move back to the end of a clause. */
const CLAUSE_KEEPS = 0.6;

const rowStarts = (
  { words, indent }: FitLine,
  from: number,
  width: number,
): number[] => {
  const available = width - indent;
  const starts = [from];
  let used = 0;
  for (let index = from; index < words.length; index += 1) {
    const word = words[index];
    const widened = index === from ? word.width : used + word.gap + word.width;
    if (index > from && widened > available + EPSILON) {
      starts.push(index);
      used = word.width;
    } else used = widened;
  }
  return starts;
};

const heightOf = (lines: FitLine[], width: number): number =>
  lines.reduce(
    (height, line) =>
      height + rowStarts(line, 0, width).length * line.rowHeight,
    0,
  );

/* The largest scale at which every word still fits on a row of its own, so no word is ever cut. */
const widestWordScale = (lines: FitLine[], box: FitBox): number =>
  lines.reduce((scale, { words, indent }) => {
    const widest = words.reduce(
      (width, word) => Math.max(width, word.width),
      0,
    );
    return widest > 0 ? Math.min(scale, box.width / (widest + indent)) : scale;
  }, Number.POSITIVE_INFINITY);

const fitsWhole = (lines: FitLine[], box: FitBox, scale: number): boolean =>
  heightOf(lines, box.width / scale) <= box.height / scale + EPSILON;

const largestFittingScale = (
  lines: FitLine[],
  box: FitBox,
  limit: number,
): number => {
  if (fitsWhole(lines, box, limit)) return limit;
  let low = Math.min(SMALLEST_SCALE, limit);
  let high = limit;
  for (let step = 0; step < SEARCH_STEPS; step += 1) {
    const middle = (low + high) / 2;
    if (fitsWhole(lines, box, middle)) low = middle;
    else high = middle;
  }
  return low;
};

const cutAtClause = (words: FitWord[], from: number, end: number): number => {
  const earliest = from + Math.ceil((end - from) * CLAUSE_KEEPS);
  for (let index = end - 1; index >= earliest; index -= 1)
    if (words[index].endsClause) return index + 1;
  return end;
};

const endOfPart = (
  lines: FitLine[],
  from: TextCursor,
  width: number,
  capacity: number,
): TextCursor => {
  let used = 0;
  for (let index = from.line; index < lines.length; index += 1) {
    const line = lines[index];
    const firstWord = index === from.line ? from.word : 0;
    const starts = rowStarts(line, firstWord, width);
    const height = starts.length * line.rowHeight;
    if (used + height <= capacity + EPSILON) {
      used += height;
      continue;
    }
    const room = Math.floor((capacity - used + EPSILON) / line.rowHeight);
    if (used > 0 && (room < 1 || used >= capacity * FULL_ENOUGH))
      return { line: index, word: 0 };
    const rowsKept = Math.max(1, room);
    if (rowsKept >= starts.length) {
      used += height;
      continue;
    }
    return {
      line: index,
      word: cutAtClause(line.words, firstWord, starts[rowsKept]),
    };
  }
  return { line: lines.length, word: 0 };
};

const skipBlankLines = (lines: FitLine[], from: TextCursor): TextCursor => {
  let { line } = from;
  while (
    from.word === 0 &&
    line < lines.length &&
    lines[line].words.length === 0
  )
    line += 1;
  return { line, word: from.word };
};

const partsWithin = (
  lines: FitLine[],
  width: number,
  capacity: number,
): TextPart[] => {
  const parts: TextPart[] = [];
  let from = skipBlankLines(lines, { line: 0, word: 0 });
  while (from.line < lines.length) {
    const to = endOfPart(lines, from, width, capacity);
    parts.push({ from, to });
    from = skipBlankLines(lines, to);
  }
  return parts;
};

const wholeText = (lines: FitLine[]): TextPart => ({
  from: { line: 0, word: 0 },
  to: { line: lines.length, word: 0 },
});

/* Uses as few parts as the box allows, then evens them out so the last one isn't left with a word or two. */
const breakIntoParts = (
  lines: FitLine[],
  width: number,
  capacity: number,
): TextPart[] => {
  const fullest = partsWithin(lines, width, capacity);
  if (fullest.length < 2) return [wholeText(lines)];
  const tallestRow = Math.max(...lines.map((line) => line.rowHeight));
  let balanced = fullest;
  let low = Math.max(capacity * FULL_ENOUGH, tallestRow);
  let high = capacity;
  for (let step = 0; step < BALANCE_STEPS && low < high; step += 1) {
    const middle = (low + high) / 2;
    const parts = partsWithin(lines, width, middle);
    if (parts.length <= fullest.length) {
      balanced = parts;
      high = middle;
    } else low = middle;
  }
  return balanced;
};

/* One row of words and the footer always stay inside the box. */
const oneRowScale = (
  body: FitLine[],
  footer: FitLine[],
  box: FitBox,
  limit: number,
): number => {
  const tallestRow = Math.max(0, ...body.map((line) => line.rowHeight));
  if (tallestRow === 0) return limit;
  const row: FitLine = { words: [], rowHeight: tallestRow, indent: 0 };
  return largestFittingScale([row, ...footer], box, limit);
};

/* Once the words are broken into parts, they grow until another part would be needed, so no part is left half empty. */
const grownScale = (
  countParts: (scale: number) => number,
  from: number,
  limit: number,
): number => {
  if (limit <= from) return from;
  const partCount = countParts(from);
  if (countParts(limit) <= partCount) return limit;
  let low = from;
  let high = limit;
  for (let step = 0; step < SEARCH_STEPS; step += 1) {
    const middle = (low + high) / 2;
    if (countParts(middle) <= partCount) low = middle;
    else high = middle;
  }
  return low;
};

export const fitText = ({
  body,
  footer = [],
  box,
  minScale,
  maxScale,
  zoom,
  breakdown,
}: FitOptions): TextFit => {
  const lines = [...body, ...footer];
  if (box.width <= 0 || box.height <= 0 || lines.length === 0)
    return {
      scale: minScale,
      footerScale: minScale,
      parts: [wholeText(body)],
      overflows: false,
    };

  const footerHeight = (scale: number) =>
    heightOf(footer, box.width / scale) * scale;
  const wordLimit = widestWordScale(lines, box);
  const limit = Math.min(maxScale, wordLimit);
  const whole = largestFittingScale(lines, box, limit);
  if (!breakdown) {
    const scale = Math.min(whole * zoom, wordLimit);
    const footerScale = Math.min(scale, whole);
    const room = box.height - footerHeight(footerScale);
    return {
      scale,
      footerScale,
      parts: [wholeText(body)],
      overflows: !fitsWhole(body, { ...box, height: room }, scale),
    };
  }

  const roomAt = (scale: number, footerScale: number) =>
    (box.height - footerHeight(footerScale)) / scale;
  const smallest = Math.min(minScale, limit);
  const resting =
    whole >= smallest
      ? whole
      : grownScale(
          (scale) =>
            partsWithin(body, box.width / scale, roomAt(scale, scale)).length,
          oneRowScale(body, footer, box, smallest),
          oneRowScale(body, footer, box, limit),
        );
  const restingFooter = footerHeight(resting);
  const scale = oneRowScale(
    body,
    [],
    { ...box, height: box.height - restingFooter },
    Math.min(resting * zoom, wordLimit),
  );
  const footerScale = Math.min(scale, resting);
  return {
    scale,
    footerScale,
    parts: breakIntoParts(body, box.width / scale, roomAt(scale, footerScale)),
    overflows: false,
  };
};
