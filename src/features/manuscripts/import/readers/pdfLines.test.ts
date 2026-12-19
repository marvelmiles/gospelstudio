import { describe, expect, it } from "vitest";
import { buildFlowBlocks } from "../flowBlocks";
import { buildSlideBlocks } from "../slideBlocks";
import { blockText } from "../sourceDocument";
import {
  flowParagraphs,
  joinPieces,
  slideTexts,
  type PdfLine,
} from "./pdfLines";

const line = (text: string, y: number, size = 12, bold = false): PdfLine => ({
  text,
  x: 50,
  y,
  size,
  bold,
});

const blocksOf = (pages: PdfLine[][]) =>
  buildFlowBlocks(
    flowParagraphs(pages.map((lines) => ({ lines, pictures: [] }))),
  ).blocks;

describe("joinPieces", () => {
  it("joins the pieces of a line and adds the spaces between words", () => {
    const piece = (text: string, x: number, y: number) => ({
      text,
      x,
      y,
      width: text.length * 6,
      size: 12,
      bold: false,
    });
    expect(
      joinPieces([
        piece("Amaz", 0, 100),
        piece("ing", 24, 100),
        piece("grace", 46, 100),
        piece("how sweet", 0, 85),
      ]).map((entry) => entry.text),
    ).toEqual(["Amazing grace", "how sweet"]);
  });
});

describe("flowParagraphs", () => {
  it("reads gaps as stanzas and larger words as headings", () => {
    const blocks = blocksOf([
      [
        line("Way Maker", 700, 20),
        line("You are here", 670),
        line("moving in our midst", 656),
        line("I worship you", 628),
        line("I worship you", 614),
      ],
    ]);
    expect(blocks.map((block) => [block.heading, blockText(block)])).toEqual([
      [1, "Way Maker"],
      [null, "You are here moving in our midst"],
      [null, "I worship you I worship you"],
    ]);
  });

  it("drops page numbers and running headers", () => {
    const page = (number: number) => [
      line("Church Hymnal", 780),
      line(`Words of page ${"abc"[number - 1]}`, 700),
      line("and the next line", 686),
      line(`Page ${number} of 3`, 30),
    ];
    const text = blocksOf([page(1), page(2), page(3)])
      .map(blockText)
      .join("|");
    expect(text).not.toMatch(/Hymnal|Page \d/);
  });

  it("carries a stanza over to the next page when its sentence goes on", () => {
    expect(
      blocksOf([
        [line("Amazing grace,", 60), line("how sweet the sound,", 46)],
        [line("that saved a wretch", 700), line("like me", 686)],
      ]),
    ).toHaveLength(1);
  });
});

describe("slideTexts", () => {
  it("takes the larger line at the top as the title", () => {
    const { blocks } = buildSlideBlocks([
      {
        texts: slideTexts([
          line("Way Maker", 400, 40),
          line("You are here", 300, 28),
          line("moving", 266, 28),
        ]),
        picture: null,
      },
    ]);
    expect(blocks.map((block) => block.heading)).toEqual([1, null]);
  });
});
