import { SERMON_COLLECTION, type Collection } from "../../data/collections";
import { matchDelimitedStanzaNumber, readStanzaOpener } from "./numbering";
import { matchSectionHeader } from "./sections";

const REFERENCE_KINDS: Record<string, Collection> = {
  hymn: "Hymns",
  sdah: "Hymns",
  sda: "Hymns",
  ghb: "Hymns",
  gh: "Hymns",
  chb: "Hymns",
  rhb: "Hymns",
  mhb: "Hymns",
  song: "Worship",
  worship: "Worship",
  praise: "Praise",
  anthem: "Choir Ministration",
  ministration: "Choir Ministration",
  sermon: SERMON_COLLECTION,
  message: SERMON_COLLECTION,
  homily: SERMON_COLLECTION,
  teaching: SERMON_COLLECTION,
  devotional: SERMON_COLLECTION,
};

const REFERENCE = new RegExp(
  `^((${Object.keys(REFERENCE_KINDS).join("|")})\\s*(?:no\\b\\.?|number|num\\b\\.?|#)?\\s*[:.]?\\s*\\d{1,4})(?!\\d)\\s*([:.)\\-–—|]*)\\s*(.*)$`,
  "i",
);

const CREDIT =
  /^(?:(?:by|words|music|author|composer|lyrics|artiste?|written|arranged|tune)\b|\(.*\)$)/i;

const TITLE_MAX_WORDS = 12;
const TITLE_MAX_CHARS = 80;
const SMALL_WORD_LENGTH = 3;

/** Letters and digits only, so the same words match however they were typed. */
export const textKey = (text: string): string =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

export const isCreditLine = (text: string): boolean => CREDIT.test(text.trim());

/** True for a line that could stand above the words as their title. */
export const isTitleText = (line: string): boolean => {
  const text = line.trim();
  return (
    text.length <= TITLE_MAX_CHARS &&
    text.split(/\s+/).length <= TITLE_MAX_WORDS &&
    /\p{L}/u.test(text) &&
    !/[,;]$/.test(text) &&
    !isCreditLine(text) &&
    matchSectionHeader(text) === null &&
    matchDelimitedStanzaNumber(text) === null
  );
};

/** "Great Is Thy Faithfulness" is written as a title, "Great is Thy faithfulness" as a lyric. */
export const isTitleCase = (line: string): boolean =>
  (line.match(/\p{L}[\p{L}'’]*/gu) ?? []).every(
    (word, index) =>
      (index > 0 && word.length <= SMALL_WORD_LENGTH) || /^\p{Lu}/u.test(word),
  );

export interface TitleReference {
  /** The number as written, such as "HYMN 02". */
  reference: string;
  /** The title when it is on the same line. */
  title: string | null;
  collection: Collection;
}

/** Reads "HYMN 02", "Hymn No. 2 - Holy, Holy, Holy" or "SERMON 3: Grace", which point at a title instead of being one. */
export const matchTitleReference = (line: string): TitleReference | null => {
  const match = line.trim().match(REFERENCE);
  if (!match) return null;
  const [, reference, kind, separator, title] = match;
  if (title && !separator && !/^["'“‘(]?\p{Lu}/u.test(title)) return null;
  return {
    reference,
    title: title || null,
    collection: REFERENCE_KINDS[kind.toLowerCase()],
  };
};

export interface ReferencedTitle {
  title: string;
  /** The line it was read from. */
  index: number;
  /** False when a song has no title of its own and is named after its first line, which is still sung. */
  standsAlone: boolean;
}

/** Finds the title under a reference such as "HYMN 02" at `referenceIndex`. */
export const titleUnderReference = (
  lines: string[],
  referenceIndex: number,
): ReferencedTitle | null => {
  const index = lines.findIndex(
    (line, at) => at > referenceIndex && line.trim() !== "",
  );
  const line = lines[index]?.trim();
  if (
    !line ||
    matchSectionHeader(line) ||
    isCreditLine(line) ||
    matchTitleReference(line)
  )
    return null;

  const below = lines[index + 1]?.trim() ?? "";
  const isSetApart =
    !below ||
    isCreditLine(below) ||
    matchSectionHeader(below) !== null ||
    matchDelimitedStanzaNumber(below) !== null ||
    textKey(below) === textKey(line);
  if (isTitleText(line)) {
    const standsAlone =
      isSetApart || (isTitleCase(line) && !isTitleCase(below));
    return { title: line, index, standsAlone };
  }

  const firstLine = (readStanzaOpener(line, false)?.text ?? line).replace(
    /[\s,;:.]+$/,
    "",
  );
  return isTitleText(firstLine)
    ? { title: firstLine, index, standsAlone: false }
    : null;
};

/** Many songs also sing their title, as in "Leaning on the everlasting arms.", so the way it is written tells the two apart. */
export const isWrittenAsTitle = (line: string, title: string): boolean => {
  const text = line.trim();
  return (
    text === title.trim() || (isTitleCase(text) && !/[.,;:!?]$/.test(text))
  );
};

const isAllCaps = (text: string): boolean =>
  /\p{Lu}/u.test(text) && !/\p{Ll}/u.test(text);

/** Song sheets often print the title again above each part. There it is a header, not words to sing. */
export const withoutRunningTitles = (
  lines: string[],
  title: string,
): string[] => {
  const key = textKey(title);
  return lines.filter((line, index) => {
    if (!key || textKey(line) !== key) return true;
    const below = lines.slice(index + 1).find((next) => next.trim() !== "");
    if (!below || matchSectionHeader(below) === null) return true;
    const above = lines[index - 1]?.trim() ?? "";
    const isHeader = above
      ? isAllCaps(line) && !isAllCaps(above)
      : isWrittenAsTitle(line, title);
    return !isHeader;
  });
};
