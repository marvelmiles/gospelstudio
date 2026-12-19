import { strToU8, zipSync } from "fflate";
import type { ManuscriptFormat } from "../../../types";
import { THEMES } from "../../../data/themes";
import { planManuscripts } from "./planManuscripts";
import type { SourceBlock, SourceDocument } from "./sourceDocument";

const RELATIONSHIP = "http://schemas.openxmlformats.org/officeDocument/2006";
const NAMESPACES = [
  'xmlns:w="urn:w"',
  'xmlns:p="urn:p"',
  'xmlns:a="urn:a"',
  'xmlns:wp="urn:wp"',
  `xmlns:r="${RELATIONSHIP}/relationships"`,
].join(" ");

type Parts = Record<string, string | Uint8Array>;

const zip = (parts: Parts): Uint8Array =>
  zipSync(
    Object.fromEntries(
      Object.entries(parts).map(([path, content]) => [
        path,
        typeof content === "string" ? strToU8(content) : content,
      ]),
    ),
  );

const relationships = (targets: Record<string, string>): string =>
  `<Relationships>${Object.entries(targets)
    .map(([id, target]) => `<Relationship Id="${id}" Target="${target}"/>`)
    .join("")}</Relationships>`;

/** Stands in for a picture: the readers only look at its name and bytes. */
const pictureBytes = (seed: number): Uint8Array =>
  new Uint8Array([seed, 1, 2, 3]);

interface WordOptions {
  styles?: string;
  numbering?: string;
  pictures?: number;
}

export const wordFile = (
  body: string,
  { styles = "", numbering = "", pictures = 0 }: WordOptions = {},
): Uint8Array => {
  const media = Array.from({ length: pictures }, (_, index) => index + 1);
  return zip({
    "_rels/.rels": relationships({ rId1: "word/document.xml" }),
    "word/document.xml": `<w:document ${NAMESPACES}><w:body>${body}</w:body></w:document>`,
    "word/styles.xml": `<w:styles ${NAMESPACES}>${styles}</w:styles>`,
    "word/numbering.xml": `<w:numbering ${NAMESPACES}>${numbering}</w:numbering>`,
    "word/_rels/document.xml.rels": relationships({
      styles: "styles.xml",
      numbering: "numbering.xml",
      ...Object.fromEntries(
        media.map((seed) => [`image${seed}`, `media/image${seed}.png`]),
      ),
    }),
    ...Object.fromEntries(
      media.map((seed) => [`word/media/image${seed}.png`, pictureBytes(seed)]),
    ),
  });
};

export const wordParagraph = (text = "", properties = "", run = ""): string =>
  `<w:p><w:pPr>${properties}</w:pPr>${text
    .split("\n")
    .map(
      (line, index) =>
        `<w:r><w:rPr>${run}</w:rPr>${index ? "<w:br/>" : ""}<w:t>${line}</w:t></w:r>`,
    )
    .join("")}</w:p>`;

export const wordPicture = (seed: number, size = 3000000): string =>
  `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${size}" cy="${size}"/><a:blip r:embed="image${seed}"/></wp:inline></w:drawing></w:r></w:p>`;

export interface TestSlide {
  title?: string;
  cover?: string;
  body?: string;
  /** Text boxes of their own, when the words are not in one box. */
  texts?: string[];
  picture?: number;
  background?: number;
  pictureSize?: number;
}

const slideShape = (placeholder: string, text: string): string =>
  `<p:sp><p:nvSpPr><p:nvPr>${placeholder ? `<p:ph type="${placeholder}"/>` : ""}</p:nvPr></p:nvSpPr><p:spPr/><p:txBody>${text
    .split("\n")
    .map((line) => `<a:p>${line ? `<a:r><a:t>${line}</a:t></a:r>` : ""}</a:p>`)
    .join("")}</p:txBody></p:sp>`;

export const powerPointFile = (
  slides: TestSlide[],
  sections: { name: string; slides: number[] }[] = [],
): Uint8Array => {
  const parts: Parts = {
    "ppt/presentation.xml": `<p:presentation ${NAMESPACES}><p:sldIdLst>${slides
      .map((_, index) => `<p:sldId id="${256 + index}" r:id="slide${index}"/>`)
      .join(
        "",
      )}</p:sldIdLst><p:sldSz cx="1000" cy="1000"/><p:sectionLst>${sections
      .map(
        (section) =>
          `<p:section name="${section.name}"><p:sldIdLst>${section.slides
            .map((index) => `<p:sldId id="${256 + index}"/>`)
            .join("")}</p:sldIdLst></p:section>`,
      )
      .join("")}</p:sectionLst></p:presentation>`,
    "ppt/_rels/presentation.xml.rels": relationships(
      Object.fromEntries(
        slides.map((_, index) => [`slide${index}`, `slides/slide${index}.xml`]),
      ),
    ),
  };
  slides.forEach((slide, index) => {
    const { pictureSize = 800 } = slide;
    const background = slide.background
      ? `<p:bg><p:bgPr><a:blipFill><a:blip r:embed="image${slide.background}"/></a:blipFill></p:bgPr></p:bg>`
      : "";
    const picture = slide.picture
      ? `<p:pic><p:blipFill><a:blip r:embed="image${slide.picture}"/></p:blipFill><p:spPr><a:xfrm><a:ext cx="${pictureSize}" cy="${pictureSize}"/></a:xfrm></p:spPr></p:pic>`
      : "";
    const shapes = [
      slide.cover && slideShape("ctrTitle", slide.cover),
      slide.title && slideShape("title", slide.title),
      slide.body && slideShape("", slide.body),
      ...(slide.texts ?? []).map((text) => slideShape("", text)),
    ]
      .filter(Boolean)
      .join("");
    parts[`ppt/slides/slide${index}.xml`] =
      `<p:sld ${NAMESPACES}><p:cSld>${background}<p:spTree>${picture}${shapes}</p:spTree></p:cSld></p:sld>`;
    const seeds = [slide.picture, slide.background].filter(
      (seed): seed is number => seed !== undefined,
    );
    parts[`ppt/slides/_rels/slide${index}.xml.rels`] = relationships(
      Object.fromEntries(
        seeds.map((seed) => [`image${seed}`, `../media/image${seed}.png`]),
      ),
    );
    for (const seed of seeds)
      parts[`ppt/media/image${seed}.png`] = pictureBytes(seed);
  });
  return zip(parts);
};

export const planFor = (
  document: SourceDocument,
  format: ManuscriptFormat = "song",
) =>
  planManuscripts(document, {
    format,
    theme: THEMES[0],
    fallbackTitle: "Sunday songs",
  });

/** Blocks written as plain text, with "# " in front of a heading. */
export const textDocument = (
  stanzas: string[],
  layout: SourceDocument["layout"] = "flow",
): SourceDocument => ({
  layout,
  sections: [],
  groupPictures: new Map(),
  pictures: new Map(),
  unreadablePictures: 0,
  blocks: stanzas.map((stanza, group): SourceBlock => {
    const isHeading = stanza.startsWith("# ");
    return {
      heading: isHeading ? 1 : null,
      group,
      afterPageBreak: false,
      lines: (isHeading ? stanza.slice(2) : stanza)
        .split("\n")
        .filter(Boolean)
        .map((text, index) => ({
          text,
          marker: null,
          startsParagraph: index === 0,
        })),
    };
  }),
});
