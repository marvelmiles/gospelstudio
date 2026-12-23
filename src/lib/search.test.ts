import { describe, expect, it } from "vitest";
import { buildSearchIndex, matchesSearch } from "./search";

describe("searching words", () => {
  it("finds accented words typed without the accents, and the reverse", () => {
    const index = buildSearchIndex(["Blessèd Assurance"]);
    expect(matchesSearch(index, "blessed assurance")).toBe(true);
    expect(matchesSearch(index, "Blessèd")).toBe(true);
  });

  it("ignores apostrophes", () => {
    const index = buildSearchIndex(["’Tis God's Love"]);
    expect(matchesSearch(index, "tis gods love")).toBe(true);
    expect(matchesSearch(index, "'tis god’s")).toBe(true);
  });

  it("ignores punctuation, and matches everything when nothing is typed", () => {
    const index = buildSearchIndex(["Holy, Holy, Holy!", undefined]);
    expect(matchesSearch(index, "holy holy")).toBe(true);
    expect(matchesSearch(index, "!")).toBe(true);
    expect(matchesSearch(index, "lamb")).toBe(false);
  });
});
