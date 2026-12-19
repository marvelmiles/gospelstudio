import { PictureCollection } from "../pictureCollection";
import {
  buildSlideBlocks,
  type SlideContent,
  type SlideText,
} from "../slideBlocks";
import {
  UnreadableDocumentError,
  type SourceDocument,
  type SourceLine,
  type SourceSection,
} from "../sourceDocument";
import { BULLET_MARKER, listMarker } from "./listMarkers";
import { openOfficePackage, type OfficePackage } from "./officePackage";
import {
  alternateChildren,
  attributeOf,
  childElements,
  childNamed,
  descendantsNamed,
  numberAttribute,
} from "./xml";

const PRESENTATION_PART = "ppt/presentation.xml";
const DEFAULT_SLIDE_AREA = 12192000 * 6858000;
/* Smaller pictures are logos and ornaments, not what the slide is showing. */
const MIN_PICTURE_SHARE = 0.1;
const BACKDROP_SHARE = 0.6;

const FURNITURE_PLACEHOLDERS = new Set(["sldNum", "dt", "ftr", "hdr"]);
const BULLETED_PLACEHOLDERS = new Set(["body", "obj"]);

interface PlacedPicture {
  relationshipId: string;
  share: number;
}

interface ShapeTree {
  texts: SlideText[];
  pictures: PlacedPicture[];
}

const paragraphText = (paragraph: Element): string =>
  childElements(paragraph)
    .map((piece) => {
      if (piece.localName === "br") return "\n";
      if (piece.localName !== "r" && piece.localName !== "fld") return "";
      return childNamed(piece, "t")?.textContent ?? "";
    })
    .join("")
    .replace(/\v|_x000B_/g, "\n");

const textLines = (body: Element, bulletedByDefault: boolean): SourceLine[] => {
  const counts = new Map<string, number>();

  const markerOf = (paragraph: Element): string | null => {
    const properties = childNamed(paragraph, "pPr");
    const automatic = childNamed(properties, "buAutoNum");
    if (automatic) {
      const format = attributeOf(automatic, "type") ?? "arabicPeriod";
      const key = `${attributeOf(properties, "lvl") ?? 0}:${format}`;
      const start = numberAttribute(automatic, "startAt") ?? 1;
      const value = counts.has(key) ? (counts.get(key) ?? 0) + 1 : start;
      counts.set(key, value);
      return listMarker(format, value);
    }
    if (childNamed(properties, "buNone")) return null;
    const isBulleted = childNamed(properties, "buChar") || bulletedByDefault;
    return isBulleted ? BULLET_MARKER : null;
  };

  return childElements(body)
    .filter((child) => child.localName === "p")
    .flatMap((paragraph) => {
      const text = paragraphText(paragraph);
      if (!text.trim())
        return [{ text: "", marker: null, startsParagraph: true }];
      const marker = markerOf(paragraph);
      return text
        .trim()
        .split("\n")
        .map((line, index) => ({
          text: line.trim(),
          marker: index === 0 ? marker : null,
          startsParagraph: index === 0,
        }));
    });
};

const shareOf = (shape: Element, slideArea: number, scale: number): number => {
  const properties = childNamed(shape, "spPr");
  const size = childNamed(childNamed(properties, "xfrm"), "ext");
  const width = numberAttribute(size, "cx");
  const height = numberAttribute(size, "cy");
  /* A picture without a size of its own fills the placeholder its layout gives it. */
  return width && height ? (width * height * scale) / slideArea : 1;
};

const groupScale = (group: Element): number => {
  const frame = childNamed(childNamed(group, "grpSpPr"), "xfrm");
  const outer = childNamed(frame, "ext");
  const inner = childNamed(frame, "chExt");
  const area = (node: Element | null) =>
    (numberAttribute(node, "cx") ?? 0) * (numberAttribute(node, "cy") ?? 0);
  return area(outer) && area(inner) ? area(outer) / area(inner) : 1;
};

const readShapeTree = (tree: Element, slideArea: number): ShapeTree => {
  const texts: SlideText[] = [];
  const pictures: PlacedPicture[] = [];

  const addPicture = (fill: Element | null, shape: Element, scale: number) => {
    const relationshipId = attributeOf(childNamed(fill, "blip"), "embed");
    if (relationshipId)
      pictures.push({
        relationshipId,
        share: shareOf(shape, slideArea, scale),
      });
  };

  const readShape = (shape: Element, scale: number) => {
    const placeholder = descendantsNamed(childNamed(shape, "nvSpPr"), "ph")[0];
    const kind = placeholder ? (attributeOf(placeholder, "type") ?? "obj") : "";
    if (FURNITURE_PLACEHOLDERS.has(kind)) return;
    addPicture(childNamed(childNamed(shape, "spPr"), "blipFill"), shape, scale);
    const body = childNamed(shape, "txBody");
    if (body)
      texts.push({
        lines: textLines(body, BULLETED_PLACEHOLDERS.has(kind)),
        role:
          kind === "ctrTitle" ? "cover" : kind === "title" ? "title" : "body",
      });
  };

  const walk = (nodes: Element[], scale: number) => {
    for (const node of nodes) {
      switch (node.localName) {
        case "sp":
          readShape(node, scale);
          break;
        case "pic":
          addPicture(childNamed(node, "blipFill"), node, scale);
          break;
        case "grpSp":
          walk(childElements(node), scale * groupScale(node));
          break;
        case "AlternateContent":
          walk(alternateChildren(node), scale);
          break;
        case "graphicFrame":
          for (const body of descendantsNamed(node, "txBody"))
            texts.push({ lines: textLines(body, false), role: "body" });
      }
    }
  };
  walk(childElements(tree), 1);

  return {
    texts: [
      ...texts.filter((text) => text.role !== "body"),
      ...texts.filter((text) => text.role === "body"),
    ],
    pictures,
  };
};

class SlideReader {
  readonly pictures = new PictureCollection();

  constructor(
    private readonly office: OfficePackage,
    private readonly slideArea: number,
  ) {}

  read(slidePart: string): SlideContent {
    const { texts, pictures } = this.shapesOf(slidePart);
    const main = this.largest(slidePart, pictures, MIN_PICTURE_SHARE);
    return { texts, picture: main ?? this.backdropOf(slidePart) };
  }

  private slideData(part: string): Element | null {
    return childNamed(this.office.xml(part), "cSld");
  }

  private shapesOf(part: string): ShapeTree {
    const tree = childNamed(this.slideData(part), "spTree");
    return tree
      ? readShapeTree(tree, this.slideArea)
      : { texts: [], pictures: [] };
  }

  private load(part: string, relationshipId: string | null): string | null {
    const path = relationshipId
      ? this.office.relationships(part).get(relationshipId)
      : undefined;
    const bytes = path ? this.office.bytes(path) : null;
    return path && bytes ? this.pictures.add(path, bytes) : null;
  }

  private largest(
    part: string,
    pictures: PlacedPicture[],
    minShare: number,
  ): string | null {
    const candidates = pictures
      .filter((picture) => picture.share >= minShare)
      .sort((a, b) => b.share - a.share);
    for (const { relationshipId } of candidates) {
      const picture = this.load(part, relationshipId);
      if (picture) return picture;
    }
    return null;
  }

  /* A slide without a picture of its own shows the one behind its layout, then its master. */
  private backdropOf(slidePart: string): string | null {
    const layout = this.relatedPart(slidePart, /\/slideLayouts\//);
    const master = layout && this.relatedPart(layout, /\/slideMasters\//);
    for (const part of [slidePart, layout, master]) {
      if (!part) continue;
      const background = childNamed(this.slideData(part), "bg");
      const blip = descendantsNamed(background, "blip")[0];
      const picture =
        this.load(part, attributeOf(blip, "embed")) ??
        (part === slidePart
          ? null
          : this.largest(part, this.shapesOf(part).pictures, BACKDROP_SHARE));
      if (picture) return picture;
      if (background) return null;
    }
    return null;
  }

  private relatedPart(part: string, folder: RegExp): string | null {
    return (
      [...this.office.relationships(part).values()].find((path) =>
        folder.test(path),
      ) ?? null
    );
  }
}

const readSections = (
  presentation: Element,
  groupOfSlide: Map<string, number>,
): SourceSection[] =>
  descendantsNamed(presentation, "section").flatMap((section) => {
    const groups = descendantsNamed(section, "sldId").flatMap((slide) => {
      const group = groupOfSlide.get(attributeOf(slide, "id") ?? "");
      return group === undefined ? [] : [group];
    });
    return groups.length
      ? [
          {
            name: attributeOf(section, "name") ?? "",
            firstGroup: Math.min(...groups),
          },
        ]
      : [];
  });

export const readPowerPoint = async (
  bytes: Uint8Array,
): Promise<SourceDocument> => {
  const office = await openOfficePackage(bytes);
  const presentation = office.xml(PRESENTATION_PART);
  if (!presentation)
    throw new UnreadableDocumentError("This isn't a PowerPoint presentation.");

  const size = childNamed(presentation, "sldSz");
  const slideArea =
    (numberAttribute(size, "cx") ?? 0) * (numberAttribute(size, "cy") ?? 0) ||
    DEFAULT_SLIDE_AREA;
  const relationships = office.relationships(PRESENTATION_PART);
  const reader = new SlideReader(office, slideArea);
  const groupOfSlide = new Map<string, number>();
  const slides: SlideContent[] = [];

  for (const entry of childElements(
    childNamed(presentation, "sldIdLst") ?? presentation,
  )) {
    if (entry.localName !== "sldId") continue;
    const part = Array.from(entry.attributes)
      .map((attribute) => relationships.get(attribute.value))
      .find(Boolean);
    if (!part || attributeOf(office.xml(part), "show") === "0") continue;
    const slideId = entry.getAttribute("id");
    if (slideId) groupOfSlide.set(slideId, slides.length);
    slides.push(reader.read(part));
  }

  return {
    layout: "slides",
    ...buildSlideBlocks(slides),
    sections: readSections(presentation, groupOfSlide),
    pictures: reader.pictures.files,
    unreadablePictures: reader.pictures.unreadableCount,
  };
};
