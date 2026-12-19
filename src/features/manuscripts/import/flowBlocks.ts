import {
  EMPHASIS_HEADING,
  type SourceBlock,
  type SourceLine,
} from "./sourceDocument";

export interface FlowParagraph {
  /** No lines at all is a blank line. */
  lines: string[];
  marker: string | null;
  heading: number | null;
  /** Every word is bold or larger than the body text. */
  emphasized: boolean;
  /** False for a printed line that carries on the paragraph above it. */
  startsParagraph: boolean;
  afterPageBreak: boolean;
  pictures: string[];
}

const HEADING_MAX_WORDS = 14;
const COMMON_HEADING_SHARE = 0.5;

const isBlank = (paragraph: FlowParagraph | undefined): boolean =>
  !paragraph || paragraph.lines.every((line) => !line.trim());

const fitsHeading = ({ lines }: FlowParagraph): boolean =>
  lines.join(" ").trim().split(/\s+/).length <= HEADING_MAX_WORDS;

const isLoneEmphasis = (
  paragraphs: FlowParagraph[],
  index: number,
): boolean => {
  const isEmphasized = (at: number): boolean =>
    !isBlank(paragraphs[at]) && paragraphs[at].emphasized;
  return (
    isEmphasized(index) &&
    paragraphs[index].lines.length === 1 &&
    !isEmphasized(index - 1) &&
    !isEmphasized(index + 1)
  );
};

/* When most of a document is styled as a heading, the style says nothing about where things start. */
const headingsOf = (paragraphs: FlowParagraph[]): (number | null)[] => {
  const written = paragraphs.filter((paragraph) => !isBlank(paragraph)).length;
  const dropCommon = (headings: (number | null)[]): (number | null)[] =>
    headings.filter((heading) => heading !== null).length >
    written * COMMON_HEADING_SHARE
      ? headings.map(() => null)
      : headings;

  const styled = dropCommon(
    paragraphs.map((paragraph) =>
      !isBlank(paragraph) && fitsHeading(paragraph) ? paragraph.heading : null,
    ),
  );
  const emphasized = dropCommon(
    paragraphs.map((paragraph, index) =>
      isLoneEmphasis(paragraphs, index) && fitsHeading(paragraph)
        ? EMPHASIS_HEADING
        : null,
    ),
  );
  return paragraphs.map((_, index) => styled[index] ?? emphasized[index]);
};

const sourceLines = (paragraph: FlowParagraph): SourceLine[] =>
  paragraph.lines
    .filter((line) => line.trim())
    .map((text, index) => ({
      text: text.trim(),
      marker: index === 0 ? paragraph.marker : null,
      startsParagraph: index === 0 && paragraph.startsParagraph,
    }));

export interface FlowBlocks {
  blocks: SourceBlock[];
  groupPictures: Map<number, string>;
}

/** A picture belongs to the words it stands in or above, or to the last words when nothing follows it. */
export const buildFlowBlocks = (paragraphs: FlowParagraph[]): FlowBlocks => {
  const headings = headingsOf(paragraphs);
  const blocks: SourceBlock[] = [];
  const groupPictures = new Map<number, string>();
  let open: SourceBlock | null = null;
  let waitingPicture: string | null = null;
  let pageBroke = false;

  const addBlock = (heading: number | null): SourceBlock => {
    const block: SourceBlock = {
      lines: [],
      heading,
      group: blocks.length,
      afterPageBreak: pageBroke,
    };
    pageBroke = false;
    blocks.push(block);
    return block;
  };
  const placeWaitingPicture = (block: SourceBlock) => {
    if (waitingPicture) groupPictures.set(block.group, waitingPicture);
    waitingPicture = null;
  };

  paragraphs.forEach((paragraph, index) => {
    if (paragraph.afterPageBreak) {
      pageBroke = true;
      open = null;
    }
    if (isBlank(paragraph)) {
      open = null;
      for (const picture of paragraph.pictures) {
        if (waitingPicture) placeWaitingPicture(addBlock(null));
        waitingPicture = picture;
      }
      return;
    }

    const heading = headings[index];
    const standsAlone = heading !== null || paragraph.lines.length > 1;
    if (!open || standsAlone) {
      open = addBlock(heading);
      if (heading === null) placeWaitingPicture(open);
    }
    open.lines.push(...sourceLines(paragraph));
    if (paragraph.pictures.length && !groupPictures.has(open.group))
      groupPictures.set(open.group, paragraph.pictures[0]);
    if (standsAlone) open = null;
  });

  if (waitingPicture) {
    const last = blocks[blocks.length - 1];
    placeWaitingPicture(
      last && !groupPictures.has(last.group) ? last : addBlock(null),
    );
  }
  return { blocks, groupPictures };
};
