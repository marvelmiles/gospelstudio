import { describe, expect, it } from "vitest";
import type { TextLayer } from "../types/layer";
import { createLayer } from "./layerDefaults";
import { layoutText } from "./textLayout";

const text = (content: string, changes: Partial<TextLayer> = {}): TextLayer =>
  createLayer("text", { content, ...changes });

const broken = { breakdown: true, fontLoads: 0 };
const whole = { breakdown: false, fontLoads: 0 };
const FULL = { width: 1920, height: 1080 };
const LONG = Array.from({ length: 160 }, (_, index) => `word${index}`).join(
  " ",
);

describe("laying out a text item", () => {
  it("grows with its frame", () => {
    const small = layoutText(text("Welcome home"), broken);
    const large = layoutText(
      text("Welcome home", { dimensions: FULL }),
      broken,
    );

    expect(large.fontSize).toBeGreaterThan(small.fontSize * 1.5);
  });

  it("keeps the chosen size when it doesn't fill its frame", () => {
    const layer = text("Welcome home", { dimensions: FULL, fillFrame: false });

    expect(layoutText(layer, broken).fontSize).toBe(layer.text.fontSize);
  });

  it("breaks long text into parts that hold every word", () => {
    const layout = layoutText(text(LONG), broken);
    const parts = Array.from({ length: layout.partCount }, (_, part) =>
      layout.contentAt(part),
    );

    expect(layout.partCount).toBeGreaterThan(1);
    expect(parts.join(" ")).toBe(LONG);
  });

  it("makes more parts as it is zoomed in, and one when breaking down is off", () => {
    const resting = layoutText(text(LONG), broken);
    const zoomed = layoutText(text(LONG, { zoom: 200 }), broken);
    const unbroken = layoutText(text(LONG, { zoom: 200 }), whole);

    expect(zoomed.partCount).toBeGreaterThan(resting.partCount);
    expect(unbroken.partCount).toBe(1);
    expect(unbroken.overflows).toBe(true);
    expect(unbroken.contentAt(0)).toBe(LONG);
  });

  it("keeps line breaks and formatting in the parts", () => {
    const lines = Array.from({ length: 12 }, (_, index) => `**Line** ${index}`);
    const layout = layoutText(text(lines.join("\n")), broken);
    const parts = Array.from({ length: layout.partCount }, (_, part) =>
      layout.contentAt(part),
    );

    expect(layout.partCount).toBeGreaterThan(1);
    expect(parts.join("\n")).toBe(lines.join("\n"));
  });
});
