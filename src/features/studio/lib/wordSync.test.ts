import { describe, expect, it } from "vitest";
import type { Slide, SlideDeckDoc } from "../../../types";
import {
  applyWordEdit,
  syncWords,
  syncWordsInText,
  wordEditsBetween,
} from "./wordSync";

const slide = (id: string, lines: string[], type = "verse"): Slide => ({
  id,
  type,
  label: id,
  lines,
  overrides: {},
  notes: "",
});

const deck = (slides: Slide[]): SlideDeckDoc => ({
  id: "deck",
  title: "Deck",
  slides,
  defaultThemeId: "theme",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
});

describe("wordEditsBetween", () => {
  it("ignores formatting changes", () => {
    const original = deck([slide("a", ["Amazing grace"])]);
    const styled = deck([slide("a", ["**Amazing** ++grace++"])]);
    expect(wordEditsBetween(original, styled)).toEqual([]);
  });

  it("finds a corrected word line by line", () => {
    const original = deck([slide("a", ["Amazng grace", "how sweet"])]);
    const fixed = deck([slide("a", ["**Amazing** grace", "how sweet"])]);
    expect(wordEditsBetween(original, fixed)).toEqual([
      { slideId: "a", before: ["Amazng grace"], after: ["Amazing grace"] },
    ]);
  });

  it("keeps a neighbouring line when a line is added", () => {
    const original = deck([slide("a", ["one", "three"])]);
    const edited = deck([slide("a", ["one", "two", "three"])]);
    expect(wordEditsBetween(original, edited)).toEqual([
      { slideId: "a", before: ["one"], after: ["one", "two"] },
    ]);
  });
});

describe("applyWordEdit", () => {
  it("fixes the words and keeps the formatting around them", () => {
    const lines = ["**Amazng** grace", "how sweet"];
    expect(
      applyWordEdit(
        lines,
        { before: ["Amazng grace"], after: ["Amazing grace"] },
        "lists",
      ),
    ).toEqual(["**Amazing** grace", "how sweet"]);
  });

  it("returns null when the old words are not there", () => {
    expect(
      applyWordEdit(
        ["something else"],
        { before: ["x"], after: ["y"] },
        "lists",
      ),
    ).toBeNull();
  });
});

describe("syncWords", () => {
  it("prefers the slide with the same id and counts what it could not place", () => {
    const library = deck([
      slide("a", ["Jesus loves me"]),
      slide("b", ["Jesus loves me", "this I know"]),
    ]);
    const result = syncWords(library, [
      { slideId: "b", before: ["this I know"], after: ["this I know,"] },
      { slideId: "a", before: ["missing"], after: ["gone"] },
    ]);
    expect(result.applied).toBe(1);
    expect(result.missed).toBe(1);
    expect(result.doc.slides[1].lines).toEqual([
      "Jesus loves me",
      "this I know,",
    ]);
    expect(result.doc.slides[0]).toBe(library.slides[0]);
  });

  it("finds the words on another slide when the slides are split differently", () => {
    const library = deck([
      slide("x", ["For God so lovd", "the world"], "scripture"),
    ]);
    const result = syncWords(library, [
      {
        slideId: "other",
        before: ["For God so lovd"],
        after: ["For God so loved"],
      },
    ]);
    expect(result.doc.slides[0].lines).toEqual([
      "For God so loved",
      "the world",
    ]);
  });
});

describe("syncWordsInText", () => {
  it("fixes the same words in a manuscript's source text", () => {
    expect(
      syncWordsInText("[Verse 1]\nAmazng grace\nhow sweet", [
        { slideId: "a", before: ["Amazng grace"], after: ["Amazing grace"] },
      ]),
    ).toBe("[Verse 1]\nAmazing grace\nhow sweet");
  });
});
