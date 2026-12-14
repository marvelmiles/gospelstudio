export interface TextFont {
  fontSize: number;
  fontFamily?: string;
  fontWeight?: number;
  letterSpacing?: number;
  uppercase?: boolean;
}

export type TextMeasure = (text: string) => number;

const AVERAGE_GLYPH_WIDTH_RATIO = 0.5;

const MEASURE_SCALE_PX = 100;

let measuringContext: CanvasRenderingContext2D | null | undefined;

const canvasContext = (): CanvasRenderingContext2D | null => {
  if (measuringContext !== undefined) return measuringContext;
  try {
    measuringContext =
      typeof document === "undefined"
        ? null
        : document.createElement("canvas").getContext("2d");
  } catch {
    measuringContext = null;
  }
  return measuringContext;
};

const canvasFont = (font: TextFont): string =>
  `${font.fontWeight ?? 400} ${font.fontSize * MEASURE_SCALE_PX}px '${font.fontFamily}', serif`;

const isFontReady = (cssFont: string): boolean => {
  try {
    return document.fonts?.check(cssFont) ?? true;
  } catch {
    return true;
  }
};

/* Starts loading a font that nothing on the page has used yet, so it can be measured properly. */
export const requestTextFont = (font: TextFont): void => {
  if (!font.fontFamily || typeof document === "undefined") return;
  const cssFont = canvasFont(font);
  if (!isFontReady(cssFont))
    void document.fonts?.load(cssFont).catch(() => undefined);
};

const estimatedMeasure =
  (font: TextFont, spacing: number): TextMeasure =>
  (text) =>
    text.length * (font.fontSize * AVERAGE_GLYPH_WIDTH_RATIO + spacing);

interface MeasurerOptions {
  /* Letter spacing keeps letters such as "Th" from joining, which makes words wider than the spacing alone. Slides split before this was known keep their old measure. */
  splitsLigatures?: boolean;
}

export const textMeasurer = (
  font: TextFont,
  { splitsLigatures = false }: MeasurerOptions = {},
): TextMeasure => {
  const spacing = font.letterSpacing ?? 0;
  const context = font.fontFamily ? canvasContext() : null;
  if (!context) return estimatedMeasure(font, spacing);

  const cssFont = canvasFont(font);
  if (!isFontReady(cssFont)) return estimatedMeasure(font, spacing);

  const spacesItself =
    splitsLigatures && spacing !== 0 && "letterSpacing" in context;
  const cache = new Map<string, number>();
  return (text) => {
    const cached = cache.get(text);
    if (cached !== undefined) return cached;
    context.font = cssFont;
    if (spacesItself) context.letterSpacing = `${spacing * MEASURE_SCALE_PX}px`;
    const shaped = font.uppercase ? text.toUpperCase() : text;
    const width =
      context.measureText(shaped).width / MEASURE_SCALE_PX +
      (spacesItself ? 0 : spacing * text.length);
    if (spacesItself) context.letterSpacing = "0px";
    cache.set(text, width);
    return width;
  };
};

export const wrappedRowCount = (
  text: string,
  maxWidth: number,
  measure: TextMeasure,
): number => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;

  const spaceWidth = measure(" ");
  let rows = 1;
  let rowWidth = 0;
  for (const word of words) {
    const wordWidth = measure(word);
    const widened =
      rowWidth === 0 ? wordWidth : rowWidth + spaceWidth + wordWidth;
    if (rowWidth === 0 || widened <= maxWidth) {
      rowWidth = widened;
    } else {
      rows += 1;
      rowWidth = wordWidth;
    }
    if (rowWidth > maxWidth) {
      rows += Math.ceil(rowWidth / maxWidth) - 1;
      rowWidth %= maxWidth;
    }
  }
  return rows;
};
