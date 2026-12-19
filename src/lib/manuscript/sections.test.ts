import { describe, expect, it } from "vitest";
import { canonicalSectionLabel, matchSectionHeader } from "./sections";

const labelOf = (line: string): string | null => {
  const header = matchSectionHeader(line);
  if (!header) return null;
  return canonicalSectionLabel(
    header.num === null ? header.base : `${header.base} ${header.num}`,
  );
};

describe("matchSectionHeader", () => {
  it.each([
    ["Verse 1", "Verse 1"],
    ["VERSE 1:", "Verse 1"],
    ["Verse One", "Verse 1"],
    ["1st Verse", "Verse 1"],
    ["Second verse", "Verse 2"],
    ["Verse II", "Verse 2"],
    ["Verse #2", "Verse 2"],
    ["Verse 2 of 4", "Verse 2"],
    ["V2", "Verse 2"],
    ["Vs. 2", "Verse 2"],
    ["Stanza Two", "Verse 2"],
    ["Cho.", "Chorus"],
    ["(Chorus)", "Chorus"],
    ["Chorus x2", "Chorus"],
    ["Bridge", "Bridge"],
    ["[Pre-Chorus]", "Pre-Chorus"],
  ])("reads %s as %s", (line, label) => expect(labelOf(line)).toBe(label));

  it.each([
    "First love",
    "ALL.",
    "Call.",
    "V",
    "One",
    "Holy, holy, holy",
    "Continued in prayer",
    "We continued",
  ])("leaves the lyric %s alone", (line) => expect(labelOf(line)).toBeNull());

  it("marks a part that carries on", () => {
    expect(matchSectionHeader("Verse 1 (cont.)")).toMatchObject({
      base: "Verse",
      num: 1,
      continued: true,
    });
    expect(matchSectionHeader("Chorus - continued")?.continued).toBe(true);
  });
});
