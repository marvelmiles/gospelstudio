import { buildFlowBlocks, type FlowParagraph } from "../flowBlocks";
import { PictureCollection } from "../pictureCollection";
import {
  UnreadableDocumentError,
  type SourceDocument,
} from "../sourceDocument";
import { openOfficePackage, type OfficePackage } from "./officePackage";
import { createWordNumbering, type NextMarker } from "./wordNumbering";
import { readWordStyles, type WordStyles } from "./wordStyles";
import {
  alternateChildren,
  attributeOf,
  childElements,
  childNamed,
  descendantsNamed,
  numberAttribute,
} from "./xml";

const EMU_PER_INCH = 914400;
const MIN_PICTURE_EMU = EMU_PER_INCH;
const LARGER_THAN_BODY = 1.15;

const SKIPPED_CONTENT = new Set(["del", "moveFrom", "instrText", "delText"]);

interface RunText {
  text: string;
  bold: boolean;
  size: number | null;
}

interface RawParagraph extends Omit<FlowParagraph, "emphasized"> {
  runs: RunText[];
}

const isOn = (toggle: Element | null): boolean | null =>
  toggle
    ? !["0", "false", "off"].includes(attributeOf(toggle, "val") ?? "")
    : null;

class WordBodyReader {
  readonly paragraphs: RawParagraph[] = [];

  constructor(
    private readonly styles: WordStyles,
    private readonly nextMarker: NextMarker,
    private readonly readPicture: (relationshipId: string) => string | null,
  ) {}

  readContainer(container: Element): void {
    for (const child of childElements(container)) {
      if (child.localName === "p") this.readParagraph(child);
      else if (child.localName === "tbl") this.readTable(child);
      else if (!SKIPPED_CONTENT.has(child.localName)) this.readContainer(child);
    }
  }

  private addBlankLine(): void {
    this.paragraphs.push({
      lines: [],
      marker: null,
      heading: null,
      startsParagraph: true,
      afterPageBreak: false,
      pictures: [],
      runs: [],
    });
  }

  private readTable(table: Element): void {
    for (const row of childElements(table))
      for (const cell of childElements(row)) {
        if (cell.localName !== "tc") continue;
        this.addBlankLine();
        this.readContainer(cell);
      }
    this.addBlankLine();
  }

  private readParagraph(node: Element): void {
    const properties = childNamed(node, "pPr");
    const style = this.styles.of(
      attributeOf(childNamed(properties, "pStyle"), "val"),
    );
    const runs: RunText[] = [];
    const pictures: string[] = [];
    const textBoxes: Element[] = [];
    let breaksAt: number | null = isOn(
      childNamed(properties, "pageBreakBefore"),
    )
      ? 0
      : null;
    let text = "";

    const readRun = (run: Element) => {
      const look = childNamed(run, "rPr");
      const before = text.length;
      for (const piece of childElements(run)) readPiece(piece);
      runs.push({
        text: text.slice(before),
        bold: isOn(childNamed(look, "b")) ?? style.bold,
        size: numberAttribute(childNamed(look, "sz"), "val") ?? style.size,
      });
    };

    const readPiece = (piece: Element) => {
      switch (piece.localName) {
        case "t":
          text += piece.textContent ?? "";
          return;
        case "tab":
          text += " ";
          return;
        case "noBreakHyphen":
          text += "-";
          return;
        case "br":
          if (attributeOf(piece, "type") === "page") breaksAt = text.length;
          else text += "\n";
          return;
        case "cr":
          text += "\n";
          return;
        case "AlternateContent":
          alternateChildren(piece).forEach(readPiece);
          return;
        case "drawing":
        case "pict":
        case "object":
          pictures.push(...this.picturesIn(piece));
          textBoxes.push(...descendantsNamed(piece, "txbxContent"));
      }
    };

    const readInline = (parent: Element) => {
      for (const child of childElements(parent)) {
        if (child.localName === "r") readRun(child);
        else if (child.localName === "AlternateContent")
          alternateChildren(child).forEach(readPiece);
        else if (!SKIPPED_CONTENT.has(child.localName)) readInline(child);
      }
    };
    readInline(node);

    const list = childNamed(properties, "numPr");
    const listId =
      attributeOf(childNamed(list, "numId"), "val") ?? style.listId;
    const listLevel =
      numberAttribute(childNamed(list, "ilvl"), "val") ?? style.listLevel;
    const outline = numberAttribute(
      childNamed(properties, "outlineLvl"),
      "val",
    );
    const shared = {
      heading:
        style.heading ?? (outline !== null && outline < 9 ? outline + 1 : null),
      startsParagraph: true,
    };
    const addPart = (part: string, isFirst: boolean, afterPageBreak: boolean) =>
      this.paragraphs.push({
        ...shared,
        lines: part.trim() ? part.trim().split("\n") : [],
        marker:
          isFirst && listId && part.trim()
            ? this.nextMarker(listId, listLevel)
            : null,
        afterPageBreak,
        pictures: isFirst ? pictures : [],
        runs,
      });

    if (breaksAt === null) addPart(text, true, false);
    else if (breaksAt === 0) addPart(text, true, true);
    else {
      addPart(text.slice(0, breaksAt), true, false);
      addPart(text.slice(breaksAt), false, true);
    }

    for (const box of textBoxes) {
      this.addBlankLine();
      this.readContainer(box);
      this.addBlankLine();
    }
  }

  private picturesIn(drawing: Element): string[] {
    const extent = descendantsNamed(drawing, "extent")[0];
    const sides = [
      numberAttribute(extent, "cx"),
      numberAttribute(extent, "cy"),
    ];
    if (sides.some((side) => side !== null && side < MIN_PICTURE_EMU))
      return [];
    const relationshipIds = [
      ...descendantsNamed(drawing, "blip").map((blip) =>
        attributeOf(blip, "embed"),
      ),
      ...descendantsNamed(drawing, "imagedata").map((image) =>
        attributeOf(image, "id"),
      ),
    ];
    return relationshipIds.flatMap((id) => {
      const picture = id ? this.readPicture(id) : null;
      return picture ? [picture] : [];
    });
  }
}

const bodySizeOf = (paragraphs: RawParagraph[]): number | null => {
  const lettersBySize = new Map<number, number>();
  for (const { runs } of paragraphs)
    for (const { text, size } of runs)
      if (size !== null)
        lettersBySize.set(size, (lettersBySize.get(size) ?? 0) + text.length);
  const [common] = [...lettersBySize].sort((a, b) => b[1] - a[1]);
  return common?.[0] ?? null;
};

const withEmphasis = (paragraphs: RawParagraph[]): FlowParagraph[] => {
  const bodySize = bodySizeOf(paragraphs);
  return paragraphs.map(({ runs, ...paragraph }) => {
    const written = runs.filter((run) => run.text.trim());
    return {
      ...paragraph,
      emphasized:
        written.length > 0 &&
        written.every(
          ({ bold, size }) =>
            bold ||
            (size !== null &&
              bodySize !== null &&
              size >= bodySize * LARGER_THAN_BODY),
        ),
    };
  });
};

const mainPartOf = (office: OfficePackage): string =>
  [...office.relationships("").values()].find((path) =>
    /document\d*\.xml$/i.test(path),
  ) ?? "word/document.xml";

export const readWordDocument = async (
  bytes: Uint8Array,
): Promise<SourceDocument> => {
  const office = await openOfficePackage(bytes);
  const mainPart = mainPartOf(office);
  const body = childNamed(office.xml(mainPart), "body");
  if (!body) throw new UnreadableDocumentError("This isn't a Word document.");

  const relationships = office.relationships(mainPart);
  const partNamed = (name: RegExp): Element | null => {
    const path = [...relationships.values()].find((target) =>
      name.test(target),
    );
    return path ? office.xml(path) : null;
  };
  const pictures = new PictureCollection();
  const reader = new WordBodyReader(
    readWordStyles(partNamed(/\/styles\d*\.xml$/i)),
    createWordNumbering(partNamed(/\/numbering\d*\.xml$/i)),
    (relationshipId) => {
      const path = relationships.get(relationshipId);
      const file = path ? office.bytes(path) : null;
      return path && file ? pictures.add(path, file) : null;
    },
  );
  reader.readContainer(body);

  return {
    layout: "flow",
    ...buildFlowBlocks(withEmphasis(reader.paragraphs)),
    sections: [],
    pictures: pictures.files,
    unreadablePictures: pictures.unreadableCount,
  };
};
