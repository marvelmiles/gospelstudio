import type { ManuscriptFormat } from "../../../types";
import { matchSectionHeader } from "../../../lib/manuscript/sections";
import {
  isTitleText,
  isWrittenAsTitle,
  matchTitleReference,
} from "../../../lib/manuscript/titles";
import type { ManuscriptSegment } from "./splitDocument";
import {
  blockText,
  textKey,
  type SourceBlock,
  type SourceLine,
} from "./sourceDocument";

const SONG_MARKER = /^(?:\d+|[IVXLC]+)\.$/;
const PART_COUNT =
  /^\W*(?:\d+\s*(?:(?:\/|of)\s*\d+)?|cont(?:inued|['’]?d)?\.?)?\W*$/i;

const songLine = ({ text, marker }: SourceLine): string =>
  marker && SONG_MARKER.test(marker) ? `${marker} ${text}` : text;

const markedLine = ({ text, marker }: SourceLine): string =>
  marker ? `${marker} ${text}` : text;

const PLAIN_NUMBER = /^\W*\d+\W*$/;
const MIN_SHORT_TITLE = 6;

const isShortTitle = (text: string, title: string | null): boolean => {
  const key = textKey(text);
  return (
    title !== null &&
    key.length >= MIN_SHORT_TITLE &&
    textKey(title).startsWith(key)
  );
};

/* "HYMN 02" beside the title, kept so the song can still be found by its number. */
const referenceOf = ({ blocks: [first] }: ManuscriptSegment): string | null => {
  if (first?.lines.length !== 1) return null;
  const found = matchTitleReference(first.lines[0].text);
  return found && !found.title ? found.reference : null;
};

const isSlideNumber = ({ heading, lines }: SourceBlock): boolean =>
  heading === null && lines.length === 1 && PLAIN_NUMBER.test(lines[0].text);

const isTag = ({ heading, lines }: SourceBlock): boolean => {
  if (heading !== null || lines.length !== 1) return false;
  const header = matchSectionHeader(lines[0].text);
  return header !== null && !header.content;
};

/* Lyric decks repeat the song title on every slide. "Title (2)" says nothing new, while "Title - Verse 2" names the part. */
const repeatedHeading = (text: string, title: string | null): string | null => {
  const titleKey = title ? textKey(title) : "";
  if (isShortTitle(text, title)) return null;
  if (!titleKey || !textKey(text).startsWith(titleKey)) return text;
  for (let end = text.length; end > 0; end -= 1)
    if (textKey(text.slice(0, end)) === titleKey) {
      const rest = text.slice(end).replace(/^[\s\-–—:(,|]+|[\s)]+$/g, "");
      if (PART_COUNT.test(rest)) return null;
      if (matchSectionHeader(rest)) return `[${rest}]`;
    }
  return text;
};

const songBlock = (
  block: SourceBlock,
  { above, next }: { above?: SourceBlock; next?: SourceBlock },
  title: string | null,
): string | null => {
  if (block.heading !== null) return repeatedHeading(blockText(block), title);
  const standsAbove =
    next?.group === block.group &&
    (above?.group !== block.group || isTag(next));
  const isTitleLine =
    block.lines.length === 1 &&
    standsAbove &&
    title !== null &&
    isShortTitle(block.lines[0].text, title) &&
    isWrittenAsTitle(block.lines[0].text, title);
  return isTitleLine ? null : block.lines.map(songLine).join("\n");
};

const composeSong = (segment: ManuscriptSegment): string => {
  const { blocks, title } = segment;
  const written = (
    title && referenceOf(segment) ? blocks.slice(1) : blocks
  ).filter((block) => !isSlideNumber(block));
  return written
    .map((block, index) => {
      const next = written[index + 1];
      const text = songBlock(block, { above: written[index - 1], next }, title);
      if (!text) return "";
      const headsNext = isTag(block) && next?.group === block.group;
      return `${text}${headsNext ? "\n" : "\n\n"}`;
    })
    .join("")
    .trimEnd();
};

const sermonBlock = (block: SourceBlock): string => {
  if (block.heading !== null) return `## ${blockText(block)}`;
  return block.lines
    .map((line, index) => {
      const above = block.lines[index - 1];
      const isSameList = Boolean(line.marker && above?.marker);
      const needsGap = index > 0 && line.startsParagraph && !isSameList;
      return `${needsGap ? "\n" : ""}${markedLine(line)}`;
    })
    .join("\n");
};

/* A heading printed on every slide is only needed where it first appears. */
const composeSermon = ({ blocks }: ManuscriptSegment): string =>
  blocks
    .filter((block) => block.lines.length > 0)
    .filter((block, index, written) => {
      if (block.heading === null) return true;
      const last = written
        .slice(0, index)
        .filter(({ heading }) => heading !== null)
        .pop();
      return !last || textKey(blockText(last)) !== textKey(blockText(block));
    })
    .map(sermonBlock)
    .join("\n\n");

/** The text a person would have typed for this manuscript, so it can be edited and turned into slides again later. */
export const composeText = (
  segment: ManuscriptSegment,
  format: ManuscriptFormat,
): string => {
  const { title, declaration } = segment;
  const isSong = format === "song";
  const words = isSong ? composeSong(segment) : composeSermon(segment);
  const reference = isSong ? referenceOf(segment) : null;
  const titled =
    title && reference && isTitleText(title)
      ? `${reference}\n${title}`
      : title && `${isSong ? "HYMN" : "SERMON"}: ${title}`;
  const heading = declaration ?? titled;
  return [heading, words].filter(Boolean).join("\n\n");
};
