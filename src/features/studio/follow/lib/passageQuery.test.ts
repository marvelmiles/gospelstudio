import { describe, expect, it } from "vitest";
import type { PassageRange } from "../../../../types";
import { formatRange } from "../../../bible/lib/reference";
import { readPassageQuery, writtenReference } from "./passageQuery";

const JOHN_3_16: PassageRange = {
  bookId: 43,
  bookName: "John",
  chapter: 3,
  verseStart: 16,
  verseEnd: 16,
};

const read = (query: string, current: PassageRange | null = JOHN_3_16) => {
  const { target } = readPassageQuery(query, current);
  return (
    target &&
    formatRange({
      bookId: target.book.id,
      bookName: target.book.name,
      chapter: target.chapter,
      verseStart: target.verseStart,
      verseEnd: target.verseEnd,
    })
  );
};

describe("reading what the operator types for a passage", () => {
  it.each([
    ["rom 8 28", "Romans 8:28"],
    ["rom 8:28", "Romans 8:28"],
    ["Romans 8 28-30", "Romans 8:28-30"],
    ["rom 8 28 30", "Romans 8:28-30"],
    ["rom 8 28 to 30", "Romans 8:28-30"],
    ["1 john 4 8", "1 John 4:8"],
    ["jn3 16", "John 3:16"],
    ["romans chapter 8 verse 28", "Romans 8:28"],
    ["song of solomon 2 1", "Song of Solomon 2:1"],
  ])("reads %s", (query, reference) => {
    expect(read(query)).toBe(reference);
  });

  it("opens a book or a chapter on its first verse", () => {
    expect(read("rom")).toBe("Romans 1:1");
    expect(read("rom 8")).toBe("Romans 8:1");
  });

  it("keeps the last full reading while the next number is being typed", () => {
    expect(read("rom 8 ")).toBe("Romans 8:1");
    expect(read("rom 8:")).toBe("Romans 8:1");
    expect(read("rom 8 28-")).toBe("Romans 8:28");
  });

  it("takes a lone number as a verse of the chapter on screen", () => {
    expect(read("17")).toBe("John 3:17");
    expect(read("verse 17")).toBe("John 3:17");
    expect(read("v17")).toBe("John 3:17");
    expect(read("17-19")).toBe("John 3:17-19");
    expect(read("4 2")).toBe("John 4:2");
  });

  it("needs a passage on screen before a lone number means anything", () => {
    expect(read("17", null)).toBeNull();
  });

  it("reads a one-chapter book by its verse", () => {
    expect(read("jude 24")).toBe("Jude 1:24");
    expect(read("jude 1 3")).toBe("Jude 1:3");
  });

  it("leaves words, single letters and missing verses alone", () => {
    expect(read("living water")).toBeNull();
    expect(read("r")).toBeNull();
    expect(read("john 3 99")).toBeNull();
    expect(read("")).toBeNull();
  });

  it("offers the other books the letters could mean", () => {
    const byBook = readPassageQuery("john", null);
    expect(byBook.books.map((book) => book.name)).toEqual([
      "John",
      "1 John",
      "2 John",
      "3 John",
    ]);
    const byChapter = readPassageQuery("john 3", null);
    expect(byChapter.books).toEqual([]);
    expect(byChapter.chapters.map((hit) => hit.book.name)).toContain("1 John");
  });

  it("writes the reference out in full", () => {
    expect(writtenReference("4 2", JOHN_3_16)).toBe("John 4:2");
    expect(writtenReference("by grace", JOHN_3_16)).toBe("by grace");
  });
});
