import { describe, expect, it } from "vitest";
import { measureWords } from "./measureWords";

const style = {
  fontFamily: "Outfit",
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: 0,
  lineHeight: 1.2,
  uppercase: false,
};

const textOf = (text: string) =>
  measureWords(text, style).map(({ words }) =>
    words.map(({ start, end }) => text.slice(start, end)),
  );

describe("measuring words", () => {
  it("splits text into lines and words, remembering where each one sits", () => {
    expect(textOf("For God so\n\nloved  the world")).toEqual([
      ["For", "God", "so"],
      [],
      ["loved", "the", "world"],
    ]);
  });

  it("measures the words without their formatting marks", () => {
    const [plain] = measureWords("grace", style);
    const [marked] = measureWords("**grace**", style);

    expect(marked.words).toHaveLength(1);
    expect(marked.words[0].width).toBeCloseTo(plain.words[0].width);
  });

  it("keeps a word together when only part of it is formatted", () => {
    expect(measureWords("un**break**able", style)[0].words).toHaveLength(1);
  });

  it("notices where a clause ends", () => {
    const [{ words }] = measureWords('Come, "all of you." Now', style);

    expect(words.map((word) => word.endsClause)).toEqual([
      true,
      false,
      false,
      true,
      false,
    ]);
  });

  it("makes a row taller for larger words inside it", () => {
    const [row] = measureWords("small [[size=20]]large[[/]]", style);

    expect(row.rowHeight).toBeCloseTo(24);
  });

  it("converts sizes set inside the text into the caller's units", () => {
    const [row] = measureWords("[[size=5]]large[[/]]", style, {
      inlineUnit: 4,
    });

    expect(row.rowHeight).toBeCloseTo(24);
  });

  it("only keeps runs of spaces when asked to", () => {
    const [collapsed] = measureWords("a    b", style);
    const [typed] = measureWords("a    b", style, { keepsSpaces: true });

    expect(typed.words[1].gap).toBeCloseTo(collapsed.words[1].gap * 4);
  });
});
