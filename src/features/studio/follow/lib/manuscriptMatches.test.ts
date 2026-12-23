import { describe, expect, it } from "vitest";
import type { Manuscript, Slide } from "../../../../types";
import {
  likeliestMatch,
  manuscriptSearchIndex,
  matchManuscripts,
  matchSlides,
  slideSearchIndexes,
} from "./manuscriptMatches";

const slide = (type: string, label: string, words: string): Slide => ({
  id: `${label}:${words}`,
  type,
  label,
  lines: [words],
  overrides: {},
  notes: "",
});

const manuscript = (
  id: string,
  title: string,
  slides: Slide[],
  extra: Partial<Manuscript> = {},
): Manuscript => ({
  id,
  title,
  slides,
  body: "",
  defaultThemeId: "theme",
  createdAt: "",
  updatedAt: "",
  ...extra,
});

const hymn = manuscript("amazing", "Amazing Grace!", [
  slide("verse", "Verse 1", "Amazing **grace**! How sweet the sound"),
  slide("chorus", "Chorus", "My chains are gone"),
  slide("verse", "Verse 2", "’Twas grace that taught my heart to fear"),
]);

const find = (query: string) =>
  matchSlides(hymn, slideSearchIndexes(hymn), query);

describe("finding a slide in the manuscript on screen", () => {
  it("matches every typed word, whatever its formatting or order", () => {
    expect(find("grace")).toEqual([0, 2]);
    expect(find("heart taught")).toEqual([2]);
    expect(find("grace gone")).toEqual([]);
  });

  it("matches a section by name and a verse by number", () => {
    expect(find("chorus")).toEqual([1]);
    expect(find("2")).toEqual([2]);
    expect(find("v2")).toEqual([2]);
    expect(find("40")).toEqual([]);
  });

  it("finds nothing before any word is typed", () => {
    expect(find("  ")).toEqual([]);
  });

  it("prefers the next match ahead of the slide on screen", () => {
    expect(likeliestMatch([0, 2, 5], 2)).toBe(2);
    expect(likeliestMatch([0, 2], 4)).toBe(0);
    expect(likeliestMatch([], 4)).toBe(0);
  });
});

describe("finding another manuscript", () => {
  const library = manuscriptSearchIndex([
    hymn,
    manuscript("sermon", "The shepherd", [
      slide("body", "Slide 1", "He leaves the ninety-nine"),
      slide("body", "Slide 2", "Grace finds us first"),
    ]),
    manuscript("marvellous", "Grace Greater Than Our Sin", [
      slide("verse", "Verse 1", "Marvelous grace of our loving Lord"),
    ]),
    manuscript("old", "Grace, deleted", [slide("verse", "Verse 1", "Gone")], {
      deleted: true,
    }),
  ]);
  const ids = (query: string, currentId: string | null = null) =>
    matchManuscripts(library, query, currentId, 5).map(
      ({ manuscript: { id }, slideIndex }) => [id, slideIndex],
    );

  it("puts titles first and opens the others on the matching slide", () => {
    expect(ids("grace")).toEqual([
      ["amazing", 0],
      ["marvellous", 0],
      ["sermon", 1],
    ]);
  });

  it("leaves out the manuscript already on screen and deleted ones", () => {
    expect(ids("grace", "amazing")).toEqual([
      ["marvellous", 0],
      ["sermon", 1],
    ]);
  });

  it("waits for more than one letter", () => {
    expect(ids("g")).toEqual([]);
  });

  it("stops at the limit", () => {
    expect(matchManuscripts(library, "grace", null, 1)).toHaveLength(1);
  });
});
