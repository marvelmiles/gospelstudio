import { describe, expect, it } from "vitest";
import type { Slide } from "../../../types";
import { stripInlineFormatting } from "../../../lib/inlineFormat";
import { THEMES } from "../../../data/themes";
import { buildScripturePassage } from "../../bible/lib/scripturePassage";
import { layoutDeckSlide, type DeckLayout } from "./deckLayout";
import { JOHN_3_16 } from "./overlayPassage";

const FULL = { width: 1920, height: 1080 };
const CORNER = { width: 640, height: 360 };
const TALL = { width: 600, height: 1080 };

const [theme] = THEMES;
const doc = buildScripturePassage(JOHN_3_16, "john", false, theme.id);
const look = { doc, theme };

const slideOf = (lines: string[], extra: Partial<Slide> = {}): Slide => ({
  id: "slide",
  type: "verse",
  label: "Verse 1",
  lines,
  overrides: {},
  notes: "",
  ...extra,
});

const deck = (
  changes: Partial<Parameters<typeof layoutDeckSlide>[0]> = {},
) => ({
  dimensions: FULL,
  zoom: 100,
  fillFrame: true,
  ...changes,
});

const layoutOf = (
  slide: Slide,
  changes: Parameters<typeof deck>[0] = {},
  breakdown = true,
): DeckLayout => {
  const layout = layoutDeckSlide(deck(changes), slide, look, {
    breakdown,
    fontLoads: 0,
  });
  if (!layout) throw new Error("This slide keeps its own design");
  return layout;
};

const fontPx = (layout: DeckLayout, width: number): number => {
  const { scale, lineStyles } = layout.bodyAt(0);
  return (lineStyles[0].fontSize * scale * width) / 100;
};

const wordsShown = (layout: DeckLayout): string[] =>
  Array.from({ length: layout.partCount }, (_, part) =>
    layout.bodyAt(part).items.map((item) => item.content),
  )
    .flat()
    .flatMap((content) => stripInlineFormatting(content).split(/\s+/))
    .filter(Boolean);

const SERMON = Array.from(
  { length: 12 },
  (_, index) =>
    `Point ${index} is that grace came first and the law came after it, so nobody can boast.`,
);

describe("laying out a slide in its frame", () => {
  it("draws a short slide larger than its design to fill the frame", () => {
    const slide = slideOf(["Amazing grace", "How sweet the sound"]);
    const designed = fontPx(layoutOf(slide, { fillFrame: false }), 1920);

    expect(fontPx(layoutOf(slide), 1920)).toBeGreaterThan(designed * 1.4);
  });

  it("uses the whole height of a tall frame instead of a small slide in its middle", () => {
    const [slide] = doc.slides;
    const contained = fontPx(
      layoutOf(slide, { dimensions: TALL, fillFrame: false }),
      TALL.width,
    );
    const filled = layoutOf(slide, { dimensions: TALL });

    expect(fontPx(filled, TALL.width)).toBeGreaterThan(contained * 1.8);
  });

  it("keeps words readable in a small frame by breaking them into parts", () => {
    const slide = slideOf(SERMON.slice(0, 4));
    const layout = layoutOf(slide, { dimensions: CORNER });

    expect(layout.partCount).toBeGreaterThan(1);
    expect(fontPx(layout, CORNER.width)).toBeGreaterThan(40);
  });

  it("shows every word once across the parts, in order", () => {
    const layout = layoutOf(slideOf(SERMON));

    expect(layout.partCount).toBeGreaterThan(1);
    expect(wordsShown(layout)).toEqual(SERMON.join(" ").split(" "));
  });

  it("puts everything in one part when breaking text down is off", () => {
    const layout = layoutOf(slideOf(SERMON), { zoom: 200 }, false);

    expect(layout.partCount).toBe(1);
    expect(layout.bodyAt(0).verticalAlign).toBe("top");
  });

  it("repeats the reference under every part of a passage", () => {
    const [slide] = doc.slides;
    const layout = layoutOf(slide, { zoom: 250 });

    expect(layout.partCount).toBeGreaterThan(1);
    for (let part = 0; part < layout.partCount; part += 1)
      expect(layout.bodyAt(part).items.slice(-1)[0].content).toContain(
        "John 3:16",
      );
  });

  it("keeps list numbers after a list is broken into parts", () => {
    const points = SERMON.map((point, index) => `${index + 1}. ${point}`);
    const layout = layoutOf(slideOf(points));
    const [last] = layout.bodyAt(layout.partCount - 1).items.slice(-1);

    expect(last.index).toBe(12);
  });

  it("leaves slides with placed pictures or text boxes as they were designed", () => {
    const slide = slideOf(["Welcome"], {
      textBoxes: [
        {
          id: "box",
          frame: { x: 10, y: 10, width: 40, height: 20 },
          lines: ["Join us"],
        },
      ],
    });

    expect(
      layoutDeckSlide(deck(), slide, look, { breakdown: true, fontLoads: 0 }),
    ).toBeNull();
  });

  it("shows the last part when asked for one past the end", () => {
    const layout = layoutOf(slideOf(SERMON));

    expect(layout.bodyAt(99)).toEqual(layout.bodyAt(layout.partCount - 1));
  });
});
