import { describe, expect, it } from "vitest";
import { matchTitleReference } from "./titles";

describe("matchTitleReference", () => {
  it.each([
    ["HYMN 02", "HYMN 02", null],
    ["Hymn No. 2 - Holy, Holy, Holy", "Hymn No. 2", "Holy, Holy, Holy"],
    ["Song #7: Way Maker", "Song #7", "Way Maker"],
    ["SDAH 73 Holy, Holy, Holy", "SDAH 73", "Holy, Holy, Holy"],
  ])("reads %s", (line, reference, title) => {
    expect(matchTitleReference(line)).toMatchObject({ reference, title });
  });

  it.each(["Hymn of praise", "Praise 100 times", "Songs 2", "HYMN: Grace"])(
    "leaves %s alone",
    (line) => expect(matchTitleReference(line)).toBeNull(),
  );
});
