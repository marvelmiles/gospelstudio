import type { FittedBody } from "../../../components/SlideCanvas";
import { sliceInlineText } from "../../../lib/inlineDocument";
import {
  analyzeLines,
  listMarkerLabel,
  type ListLine,
} from "../../../lib/lists";
import { resolveLineStyle, resolveStyle } from "../../../lib/resolve";
import {
  LIST_INDENT_CQW,
  LIST_MARKER_GAP_CQW,
  LIST_MARKER_MIN_CQW,
  SLIDE_ASPECT,
  SLIDE_BODY_PADDING_X_CQW,
  SLIDE_BODY_PADDING_Y_CQW,
} from "../../../lib/slideLayout";
import { textMeasurer } from "../../../lib/textMeasure";
import { SCRIPTURE_SLIDE_TYPE, slideBodySyntax } from "../../../lib/textSyntax";
import type { ResolvedStyle, Slide, SlideDeckDoc, Theme } from "../../../types";
import type { DeckLayer, Dimensions } from "../types/layer";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./canvasCoordinates";
import { measureWords } from "./measureWords";
import { clampIndex } from "./slidePosition";
import {
  fitText,
  type FitLine,
  type TextFitting,
  type TextPart,
} from "./textFit";

export interface DeckLook {
  doc: SlideDeckDoc;
  theme: Theme;
}

export interface DeckLayout {
  partCount: number;
  bodyAt: (part: number) => FittedBody;
}

type FittedDeck = Pick<DeckLayer, "dimensions" | "zoom" | "fillFrame">;

interface Edges {
  x: number;
  y: number;
}

interface DeckLine {
  item: ListLine;
  style: ResolvedStyle;
  words: FitLine;
}

/* Slide text is set in hundredths of the slide's width, so one unit here is a hundredth of the full canvas. */
const UNIT = CANVAS_WIDTH / 100;
const FULL_AREA = CANVAS_WIDTH * CANVAS_HEIGHT;

const FILLED_PADDING_X = 0.045;
const FILLED_PADDING_Y = 0.05;
const LARGEST_SCALE = 2;
const SMALLEST_SCALE = 0.85;
/* Keeps the last row clear of the edge when a browser rounds row heights up. */
const ROW_ROOM = 0.985;

const KEPT_LAYOUTS = 12;

/* Pictures and text boxes are placed by hand, so those slides keep the design they were given. */
export const hasPlacedContent = (slide: Slide): boolean =>
  Boolean(slide.media?.length || slide.textBoxes?.length);

const containedWidth = ({ width, height }: Dimensions): number =>
  Math.min(width, height * SLIDE_ASPECT);

const edgesOf = (frame: Dimensions, fillFrame: boolean): Edges => {
  if (fillFrame)
    return {
      x: frame.width * FILLED_PADDING_X,
      y: frame.height * FILLED_PADDING_Y,
    };
  const slideWidth = containedWidth(frame);
  return {
    x: (slideWidth * SLIDE_BODY_PADDING_X_CQW) / 100,
    y: (slideWidth * SLIDE_BODY_PADDING_Y_CQW) / 100,
  };
};

const scaleRange = (frame: Dimensions, fillFrame: boolean) => {
  if (!fillFrame) {
    const designed = containedWidth(frame) / CANVAS_WIDTH;
    return { minScale: designed * SMALLEST_SCALE, maxScale: designed };
  }
  const share = Math.min(
    1,
    Math.sqrt((frame.width * frame.height) / FULL_AREA),
  );
  return {
    minScale: SMALLEST_SCALE * Math.sqrt(share),
    maxScale: LARGEST_SCALE,
  };
};

const measuredLine = (item: ListLine, style: ResolvedStyle): DeckLine => {
  const isLeft = (style.align || "center") === "left";
  const marker = item.kind
    ? textMeasurer(style)(listMarkerLabel(item.kind, item.index, item.level))
    : 0;
  const hanging =
    item.kind && isLeft
      ? Math.max(LIST_MARKER_MIN_CQW, marker) + LIST_MARKER_GAP_CQW
      : 0;
  const [words] = measureWords(
    item.content.replace(/\n/g, " "),
    {
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      letterSpacing: style.letterSpacing || 0,
      lineHeight: style.lineHeight,
      uppercase: style.uppercase,
    },
    { indent: item.level * LIST_INDENT_CQW + hanging },
  );
  if (item.kind && !isLeft && words.words.length > 0)
    words.words[0].width += marker + LIST_MARKER_GAP_CQW;
  return { item, style, words };
};

const isReferenceLine = (slide: Slide, style: ResolvedStyle): boolean => {
  const last = slide.lines.length - 1;
  const size = slide.lineOverrides?.[last]?.fontSize;
  return (
    slide.type === SCRIPTURE_SLIDE_TYPE &&
    last > 0 &&
    size !== undefined &&
    size < style.fontSize
  );
};

const isBlank = ({ item }: DeckLine): boolean => item.content.trim() === "";

const withoutTrailingBlanks = (lines: DeckLine[]): DeckLine[] => {
  let end = lines.length;
  while (end > 1 && isBlank(lines[end - 1])) end -= 1;
  return lines.slice(0, end);
};

/* A line cut in two keeps its marker on the first part only. */
const linesOfPart = (lines: DeckLine[], { from, to }: TextPart): DeckLine[] =>
  lines
    .slice(from.line, to.word > 0 ? to.line + 1 : to.line)
    .map((line, at) => {
      const index = from.line + at;
      const { words } = line.words;
      const first = index === from.line ? from.word : 0;
      const end = index === to.line ? to.word : words.length;
      if (first === 0 && end === words.length) return line;
      const { content, kind } = line.item;
      return {
        ...line,
        item: {
          ...line.item,
          kind: first > 0 ? null : kind,
          content: sliceInlineText(
            content,
            first === 0 ? 0 : words[first].start,
            end === words.length ? content.length : words[end - 1].end,
          ),
        },
      };
    });

const measureDeck = (
  slide: Slide,
  style: ResolvedStyle,
  lineStyles: ResolvedStyle[],
  { dimensions: frame, zoom, fillFrame }: FittedDeck,
  breakdown: boolean,
): DeckLayout => {
  const items = analyzeLines(
    slide.lines.length > 0 ? slide.lines : [""],
    slideBodySyntax(slide),
  );
  const lines = items.map((item, index) =>
    measuredLine(item, lineStyles[index] ?? style),
  );
  const bodyCount = lines.length - (isReferenceLine(slide, style) ? 1 : 0);
  const body = lines.slice(0, bodyCount);
  const footer = lines.slice(bodyCount);
  const edges = edgesOf(frame, fillFrame);
  const fit = fitText({
    body: body.map((line) => line.words),
    footer: footer.map((line) => line.words),
    box: {
      width: (frame.width - edges.x * 2) / UNIT,
      height: ((frame.height - edges.y * 2) / UNIT) * ROW_ROOM,
    },
    ...scaleRange(frame, fillFrame),
    zoom: zoom / 100,
    breakdown,
  });
  const footerRatio = fit.footerScale / fit.scale;
  const shownFooter = footer.map(({ item, style: look }) => ({
    item,
    style: {
      ...look,
      fontSize: look.fontSize * footerRatio,
      letterSpacing: (look.letterSpacing || 0) * footerRatio,
    },
  }));
  const inFrame = (length: number) => `${(length / frame.width) * 100}cqw`;

  return {
    partCount: fit.parts.length,
    bodyAt: (part) => {
      const shown = linesOfPart(
        body,
        fit.parts[clampIndex(part, fit.parts.length)],
      );
      const partLines = [
        ...(fit.parts.length > 1 ? withoutTrailingBlanks(shown) : shown),
        ...shownFooter,
      ];
      return {
        items: partLines.map((line) => line.item),
        lineStyles: partLines.map((line) => line.style),
        scale: (fit.scale * CANVAS_WIDTH) / frame.width,
        padding: `${inFrame(edges.y)} ${inFrame(edges.x)}`,
        verticalAlign: fit.overflows ? "top" : style.verticalAlign,
      };
    },
  };
};

const layouts = new WeakMap<Slide, Map<string, DeckLayout>>();

/* Where a slide's words go in a frame, or null for a slide that keeps its own design. */
export const layoutDeckSlide = (
  layer: FittedDeck,
  slide: Slide,
  { doc, theme }: DeckLook,
  { breakdown, fontLoads }: TextFitting,
): DeckLayout | null => {
  if (hasPlacedContent(slide)) return null;
  const style = resolveStyle(slide, doc, theme);
  const lineStyles = slide.lines.map((_, index) =>
    resolveLineStyle(slide, index, doc, theme),
  );
  const { dimensions, zoom, fillFrame } = layer;
  const key = JSON.stringify([
    dimensions.width,
    dimensions.height,
    zoom,
    fillFrame,
    breakdown,
    fontLoads,
    style,
    lineStyles,
  ]);
  const kept = layouts.get(slide) ?? new Map<string, DeckLayout>();
  const known = kept.get(key);
  if (known) return known;
  if (kept.size >= KEPT_LAYOUTS) kept.clear();
  const layout = measureDeck(slide, style, lineStyles, layer, breakdown);
  kept.set(key, layout);
  layouts.set(slide, kept);
  return layout;
};
