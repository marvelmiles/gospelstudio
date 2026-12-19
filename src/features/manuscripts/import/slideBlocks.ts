import { matchSectionHeader } from "../../../lib/manuscript/sections";
import { textKey, type SourceBlock, type SourceLine } from "./sourceDocument";

export interface SlideText {
  /** An empty line separates stanzas inside one text box. */
  lines: SourceLine[];
  role: "cover" | "title" | "body";
}

export interface SlideContent {
  texts: SlideText[];
  picture: string | null;
}

const HEADING_MAX_WORDS = 14;
const COMMON_COVER_SHARE = 0.5;

const stanzasOf = (lines: SourceLine[]): SourceLine[][] => {
  const stanzas: SourceLine[][] = [[]];
  for (const line of lines) {
    if (line.text.trim()) stanzas[stanzas.length - 1].push(line);
    else stanzas.push([]);
  }
  return stanzas.filter((stanza) => stanza.length > 0);
};

const isShortLine = (lines: SourceLine[]): boolean =>
  lines.length === 1 &&
  lines[0].text.trim().split(/\s+/).length <= HEADING_MAX_WORDS;

const writtenTexts = ({ texts }: SlideContent): SlideText[] =>
  texts.filter((text) => stanzasOf(text.lines).length > 0);

const firstLineOf = ({ lines }: SlideText): string =>
  lines.find((line) => line.text.trim())?.text.trim() ?? "";

/* A song title in small print above the words, in a box of its own. */
const runningTitleOf = (written: SlideText[]): string | null => {
  const [first, second] = written;
  if (!second || first.role !== "body") return null;
  const lines = stanzasOf(first.lines).flat();
  const text = firstLineOf(first);
  const isTitle =
    isShortLine(lines) && /\p{L}/u.test(text) && !matchSectionHeader(text);
  return isTitle ? text : null;
};

const runningTitleCheck = (
  slides: SlideContent[],
): ((written: SlideText[]) => boolean) => {
  const counts = new Map<string, number>();
  for (const slide of slides) {
    const title = runningTitleOf(writtenTexts(slide));
    if (title)
      counts.set(textKey(title), (counts.get(textKey(title)) ?? 0) + 1);
  }
  return (written) => {
    const title = runningTitleOf(written);
    if (!title) return false;
    const isRepeated = (counts.get(textKey(title)) ?? 0) > 1;
    return isRepeated || matchSectionHeader(firstLineOf(written[1])) !== null;
  };
};

export interface SlideBlocks {
  blocks: SourceBlock[];
  groupPictures: Map<number, string>;
}

/* Many lyric decks type the words straight into the title box, so a title only counts as one when it heads other words or sits on a cover slide. */
export const buildSlideBlocks = (slides: SlideContent[]): SlideBlocks => {
  const coverCount = slides.filter(({ texts }) =>
    texts.some((text) => text.role === "cover" && stanzasOf(text.lines).length),
  ).length;
  const coversAreRare =
    coverCount === 1 || coverCount <= slides.length * COMMON_COVER_SHARE;

  const headingOf = (
    { role, lines }: SlideText,
    hasOtherText: boolean,
  ): number | null => {
    if (role === "body" || !isShortLine(lines)) return null;
    if (role === "cover" && coversAreRare) return 0;
    return hasOtherText ? 1 : null;
  };

  const hasRunningTitle = runningTitleCheck(slides);
  const groupPictures = new Map<number, string>();
  const blocks = slides.flatMap((slide, group): SourceBlock[] => {
    if (slide.picture) groupPictures.set(group, slide.picture);
    const written = writtenTexts(slide);
    if (!written.length)
      return [{ lines: [], heading: null, group, afterPageBreak: false }];
    const isTitledAbove = hasRunningTitle(written);
    return written.flatMap((text, index) => {
      const heading =
        index === 0 && isTitledAbove ? 1 : headingOf(text, written.length > 1);
      return stanzasOf(text.lines).map((lines) => ({
        lines,
        heading,
        group,
        afterPageBreak: false,
      }));
    });
  });
  return { blocks, groupPictures };
};
