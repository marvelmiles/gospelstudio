import { describe, expect, it } from "vitest";
import type { PassageRange } from "../../../../types";
import { formatRange } from "../../../bible/lib/reference";
import { readVerseBeside, type StepDirection } from "./passageSteps";

const john = (
  chapter: number,
  verseStart: number,
  verseEnd = verseStart,
): PassageRange => ({
  bookId: 43,
  bookName: "John",
  chapter,
  verseStart,
  verseEnd,
});

const beside = async (range: PassageRange, direction: StepDirection) => {
  const selection = await readVerseBeside("KJV", range, direction);
  return selection && formatRange(selection.range);
};

describe("stepping to the verse beside a passage", () => {
  it("moves past both ends of the passage", async () => {
    expect(await beside(john(3, 16, 18), 1)).toBe("John 3:19");
    expect(await beside(john(3, 16, 18), -1)).toBe("John 3:15");
  });

  it("carries on into the chapter beside it", async () => {
    expect(await beside(john(3, 36), 1)).toBe("John 4:1");
    expect(await beside(john(4, 1), -1)).toBe("John 3:36");
  });

  it("stops at the ends of the book", async () => {
    expect(await beside(john(1, 1), -1)).toBeNull();
    expect(await beside(john(21, 25), 1)).toBeNull();
  });
});
