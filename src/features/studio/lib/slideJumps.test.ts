import { describe, expect, it } from "vitest";
import type { Slide, SlideDeckDoc } from "../../../types";
import { buildScripturePassage } from "../../bible/lib/scripturePassage";
import { slideForNumber, slideForTagLetter } from "./slideJumps";

const LONG_VERSE = Array.from({ length: 160 }, () => "grace").join(" ");

const passageOf = (versesPerSlide: number) =>
  buildScripturePassage(
    {
      version: "KJV",
      range: {
        bookId: 43,
        bookName: "John",
        chapter: 3,
        verseStart: 16,
        verseEnd: 19,
      },
      verses: [
        { v: 16, t: LONG_VERSE },
        { v: 17, t: "Short" },
        { v: 18, t: "Short" },
        { v: 19, t: "Short" },
      ],
      versesPerSlide,
      splitLongVerses: true,
    },
    "john",
    false,
  );

const slide = (type: string, label: string): Slide => ({
  id: label,
  type,
  label,
  lines: [label],
  overrides: {},
  notes: "",
});

const song: SlideDeckDoc = {
  id: "song",
  title: "Song",
  slides: [
    slide("verse", "Verse 1 · 1/2"),
    slide("verse", "Verse 1 · 2/2"),
    slide("chorus", "Chorus"),
    slide("verse", "Verse 2"),
    slide("verse", "Verse 3"),
  ],
  defaultThemeId: "theme",
  createdAt: "",
  updatedAt: "",
};

describe("jumping to a slide by number", () => {
  it("finds a verse of a passage even after an earlier verse was split", () => {
    const passage = passageOf(1);
    const target = slideForNumber(passage, 18);

    expect(passage.slides.length).toBeGreaterThan(4);
    expect(target).toBe(passage.slides.length - 2);
    expect(passage.slides[target ?? 0].label).toContain("18");
  });

  it("finds the slide that holds a verse shown with others", () => {
    const passage = passageOf(2);

    expect(slideForNumber(passage, 19)).toBe(passage.slides.length - 1);
    expect(slideForNumber(passage, 18)).toBe(passage.slides.length - 1);
  });

  it("follows a song's verse numbers, not its slide numbers", () => {
    expect(slideForNumber(song, 2)).toBe(3);
    expect(slideForNumber(song, 3)).toBe(4);
  });

  it("follows slide numbers when the manuscript numbers every slide", () => {
    expect(slideForNumber({ ...song, shortcutMode: "all-slides" }, 2)).toBe(1);
  });

  it("falls back to the slide number, and to nothing past the last slide", () => {
    expect(slideForNumber(song, 5)).toBe(4);
    expect(slideForNumber(song, 40)).toBeNull();
    expect(slideForNumber(passageOf(1), 1)).toBe(0);
  });

  it("finds a chorus by its letter, in songs only", () => {
    expect(slideForTagLetter(song, "c")).toBe(2);
    expect(slideForTagLetter(song, "b")).toBeNull();
    expect(slideForTagLetter(passageOf(1), "c")).toBeNull();
  });
});
