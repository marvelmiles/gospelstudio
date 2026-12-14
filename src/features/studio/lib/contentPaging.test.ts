import { describe, expect, it } from "vitest";
import type { Slide } from "../../../types";
import { THEMES } from "../../../data/themes";
import { buildScripturePassage } from "../../bible/lib/scripturePassage";
import { deckPages, pageIndexOf, pageName, pagesOf } from "./contentPaging";
import { JOHN_3_16 } from "./overlayPassage";

const [theme] = THEMES;
const doc = buildScripturePassage(JOHN_3_16, "john", false, theme.id);
const broken = { breakdown: true, fontLoads: 0 };
const whole = { breakdown: false, fontLoads: 0 };
const FULL = {
  dimensions: { width: 1920, height: 1080 },
  zoom: 100,
  fillFrame: true,
};

describe("paging through a deck", () => {
  const pages = pagesOf([1, 3, 1]);

  it("gives every part of every slide its own page", () => {
    expect(pages.map(({ slideIndex, part }) => [slideIndex, part])).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 0],
    ]);
  });

  it("finds the page of a slide's part, staying inside the deck", () => {
    expect(pageIndexOf(pages, { slideIndex: 2, part: 0 })).toBe(4);
    expect(pageIndexOf(pages, { slideIndex: 1, part: 9 })).toBe(3);
    expect(pageIndexOf(pages, { slideIndex: 9, part: 0 })).toBe(4);
    expect(pageIndexOf([], { slideIndex: 0, part: 0 })).toBe(0);
  });

  it("names a part after its slide", () => {
    const slides = [{ label: "Intro" }, { label: "" }] as Slide[];

    expect(pageName(slides, pages[0])).toBe("Intro");
    expect(pageName(slides, pages[2])).toBe("Slide 2, part 2 of 3");
  });

  it("adds pages when an item or one of its clones is zoomed in", () => {
    const zoomed = { ...FULL, zoom: 300 };
    const look = { doc, theme };
    const slideCount = doc.slides.length;

    expect(deckPages([FULL], look, broken)).toHaveLength(slideCount);
    expect(deckPages([FULL, zoomed], look, broken).length).toBeGreaterThan(
      slideCount,
    );
    expect(deckPages([FULL, zoomed], look, whole)).toHaveLength(slideCount);
  });
});
