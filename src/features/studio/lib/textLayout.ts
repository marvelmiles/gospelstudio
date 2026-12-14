import { sliceInlineText } from "../../../lib/inlineDocument";
import type { TextLayer } from "../types/layer";
import { CANVAS_WIDTH } from "./canvasCoordinates";
import { measureWords } from "./measureWords";
import { clampIndex } from "./slidePosition";
import {
  fitText,
  type FitLine,
  type TextFitting,
  type TextPart,
} from "./textFit";

export interface TextLayout {
  /* In canvas pixels. */
  fontSize: number;
  scale: number;
  partCount: number;
  overflows: boolean;
  contentAt: (part: number) => string;
}

type FittedTextLayer = Pick<
  TextLayer,
  "content" | "text" | "dimensions" | "zoom" | "fillFrame"
>;

const FILLED_RANGE = { minScale: 0.6, maxScale: 3 };
const DESIGNED_RANGE = { minScale: 0.4, maxScale: 1 };

const contentOfPart = (
  content: string,
  lines: FitLine[],
  { from, to }: TextPart,
): string => {
  const shown = lines
    .slice(from.line, to.word > 0 ? to.line + 1 : to.line)
    .flatMap(({ words }, at) => {
      const index = from.line + at;
      return words.slice(
        index === from.line ? from.word : 0,
        index === to.line ? to.word : words.length,
      );
    });
  if (shown.length === 0) return "";
  return sliceInlineText(content, shown[0].start, shown[shown.length - 1].end);
};

export const layoutText = (
  { content, text, dimensions, zoom, fillFrame }: FittedTextLayer,
  { breakdown }: TextFitting,
): TextLayout => {
  const lines = measureWords(
    content,
    {
      fontFamily: text.fontFamily,
      fontSize: text.fontSize,
      fontWeight: text.fontWeight,
      letterSpacing: 0,
      lineHeight: text.lineHeight,
      uppercase: text.uppercase,
    },
    { keepsSpaces: true, inlineUnit: CANVAS_WIDTH / 100 },
  );
  const fit = fitText({
    body: lines,
    box: {
      width: dimensions.width - text.padding * 2,
      height: dimensions.height - text.padding * 2,
    },
    ...(fillFrame ? FILLED_RANGE : DESIGNED_RANGE),
    zoom: zoom / 100,
    breakdown,
  });
  return {
    fontSize: text.fontSize * fit.scale,
    scale: fit.scale,
    partCount: fit.parts.length,
    overflows: fit.overflows,
    contentAt: (part) =>
      fit.parts.length > 1
        ? contentOfPart(
            content,
            lines,
            fit.parts[clampIndex(part, fit.parts.length)],
          )
        : content,
  };
};
