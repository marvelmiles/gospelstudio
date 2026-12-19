export interface SourceLine {
  text: string;
  /** "1." or "-" for a numbered or bulleted line, kept apart so a song can leave bullets out. */
  marker: string | null;
  startsParagraph: boolean;
}

/** A run of lines with a gap around it: a stanza, a paragraph, a heading or an empty slide. */
export interface SourceBlock {
  lines: SourceLine[];
  /** 0 is a document title or cover slide, higher numbers are smaller headings, null is body text. */
  heading: number | null;
  /** The page, slide or paragraph the block came from. Pictures are kept per group. */
  group: number;
  afterPageBreak: boolean;
}

export interface SourceSection {
  name: string;
  firstGroup: number;
}

export interface SourceDocument {
  /** "slides" when every group is one screen, "flow" when the text runs on. */
  layout: "slides" | "flow";
  blocks: SourceBlock[];
  sections: SourceSection[];
  groupPictures: Map<number, string>;
  pictures: Map<string, File>;
  unreadablePictures: number;
}

/** Bold or larger text that is not a real heading style. Always the weakest heading. */
export const EMPHASIS_HEADING = 9;

export const blockText = (block: SourceBlock): string =>
  block.lines
    .map((line) => line.text.trim())
    .filter(Boolean)
    .join(" ");

export { textKey } from "../../../lib/manuscript/titles";

export class UnreadableDocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnreadableDocumentError";
  }
}
