import type { ManuscriptFormat } from "../../../types";
import { matchDelimitedStanzaNumber } from "../../../lib/manuscript/numbering";
import { matchSectionHeader } from "../../../lib/manuscript/sections";
import {
  isCreditLine,
  isTitleText,
  matchTitleReference,
  titleUnderReference,
} from "../../../lib/manuscript/titles";
import { SERMON_COLLECTION } from "../../../data/collections";
import {
  blockText,
  textKey,
  type SourceBlock,
  type SourceDocument,
  type SourceLine,
} from "./sourceDocument";

export interface ManuscriptSegment {
  title: string | null;
  /** The heading as written ("SONG: Way Maker"), kept when it also names a collection. */
  declaration: string | null;
  blocks: SourceBlock[];
  titleBlock: SourceBlock | null;
}

interface Start {
  /** The first block that belongs to it, the title included. */
  from: number;
  /** Where the words begin. */
  index: number;
  title: string | null;
  declaration?: string;
  titleBlock: SourceBlock | null;
}

const SONG_DECLARATION =
  /^(?:(?:hymn|song)\s*[:\-–—]|(?:worship|praise|anthem|ministration)\s*:)\s*(\S.*)$/i;
const SERMON_DECLARATION = /^(?:sermon|message|homily)\s*:\s*(\S.*)$/i;
const CLOSING_SLIDE = /^(?:amen|the end|end|thank you|thanks)[.!]*$/i;

const SECTION_NUMBER = /^\s*\d+\s*[.):\-–—]?\s+(?=\S)/;
const UNNAMED_SECTION = /^(?:(?:default|untitled) section|section \d+)$/i;

const REFERENCE_REACH = 3;
const PRELUDE_MAX_LINES = 2;
const SIMILAR_TITLE_SHARE = 0.6;
const ALIGNED_STARTS_SHARE = 0.7;

const hasContent = (block: SourceBlock, document: SourceDocument): boolean =>
  block.lines.length > 0 || document.groupPictures.has(block.group);

const isPictureOnly = (block: SourceBlock, document: SourceDocument): boolean =>
  block.lines.length === 0 && document.groupPictures.has(block.group);

const lineWithMarker = ({ text, marker }: SourceLine): string =>
  marker && marker !== "-" ? `${marker} ${text}` : text;

const stanzaNumberOf = (block: SourceBlock): number | null =>
  block.lines.length
    ? matchDelimitedStanzaNumber(lineWithMarker(block.lines[0]))
    : null;

const sectionOf = (block: SourceBlock) =>
  block.lines.length ? matchSectionHeader(block.lines[0].text) : null;

const isTitleHeading = (block: SourceBlock): boolean =>
  block.heading !== null && !sectionOf(block);

const looksLikeTitle = (block: SourceBlock | undefined): boolean => {
  if (!block || block.lines.length === 0 || block.lines.length > 2)
    return false;
  const [first, second] = block.lines;
  if (second && !isCreditLine(second.text)) return false;
  return isTitleText(first.text) && stanzaNumberOf(block) === null;
};

const startAtTitle = (blocks: SourceBlock[], index: number): Start => ({
  from: index,
  index: index + 1,
  title:
    blocks[index].lines.length > 1
      ? blocks[index].lines[0].text
      : blockText(blocks[index]),
  titleBlock: blocks[index],
});

const hasPrelude = (blocks: SourceBlock[], first: Start): boolean =>
  blocks
    .slice(0, first.from)
    .filter((block) => !isTitleHeading(block))
    .reduce((total, block) => total + block.lines.length, 0) >
  PRELUDE_MAX_LINES;

const isEnough = (starts: Start[]): boolean => starts.length > 1;

/* "HYMN 02" points at the title beside it on the slide, on the same line, or on the line after it. */
const referencedStart = (
  blocks: SourceBlock[],
  index: number,
  format: ManuscriptFormat,
): Start | null => {
  const block = blocks[index];
  const found = matchTitleReference(block.lines[0].text);
  const isSermon = found?.collection === SERMON_COLLECTION;
  if (!found || isSermon !== (format === "sermon")) return null;

  const { reference, title } = found;
  const start: Start = {
    from: index,
    index: index + 1,
    title: title ?? reference,
    declaration: block.lines[0].text,
    titleBlock: block,
  };
  if (title || block.lines.length > 1) return start;

  const above = blocks[index - 1];
  if (above?.group === block.group && isTitleHeading(above)) {
    const named = startAtTitle(blocks, index - 1);
    return {
      ...named,
      index: index + 1,
      declaration: `${reference}\n${named.title}`,
    };
  }

  const nearby = blocks.slice(index, index + REFERENCE_REACH);
  const titled = titleUnderReference(
    nearby.flatMap((entry) => [...entry.lines.map(lineWithMarker), ""]),
    0,
  );
  if (!titled) return start;
  const next = blocks[index + 1];
  return titled.standsAlone && looksLikeTitle(next)
    ? {
        ...start,
        title: titled.title,
        index: index + 2,
        declaration: `${reference}\n${titled.title}`,
        titleBlock: next,
      }
    : { ...start, title: titled.title };
};

/* "HYMN: Title", "Song: Title" or "Hymn 12" written above the words is the clearest sign there is. */
const declaredStarts = (
  blocks: SourceBlock[],
  format: ManuscriptFormat,
): Start[] =>
  blocks.flatMap((block, index): Start[] => {
    if (!block.lines.length) return [];
    const { text } = block.lines[0];
    const pattern = format === "song" ? SONG_DECLARATION : SERMON_DECLARATION;
    const declared = text.match(pattern);
    if (declared)
      return [
        {
          from: index,
          index: index + 1,
          title: declared[1],
          declaration: text,
          titleBlock: block,
        },
      ];

    const referenced = referencedStart(blocks, index, format);
    return referenced ? [referenced] : [];
  });

/* A heading straight above another heading names a group of songs, so only headings with words under them count. */
const headingStarts = (
  blocks: SourceBlock[],
  deepest = Number.POSITIVE_INFINITY,
): Start[] => {
  const titled = blocks.flatMap((block, index) => {
    const next = blocks[index + 1];
    return isTitleHeading(block) && next && !isTitleHeading(next)
      ? [{ level: block.heading ?? 0, index }]
      : [];
  });
  const levels = [...new Set(titled.map(({ level }) => level))]
    .filter((level) => level <= deepest)
    .sort((a, b) => a - b);
  for (const level of levels) {
    const starts = titled.filter((entry) => entry.level <= level);
    if (starts.length > 1)
      return starts.map(({ index }) => startAtTitle(blocks, index));
  }
  return [];
};

const PART_NUMBER =
  /\s*(?:[-–—:(]\s*)?(?:\d+\s*(?:\/|of)\s*\d+|cont(?:inued|['’]?d)?\.?|\(\d+\)|\bv(?:erse)?\s*\d+|\d+\s*\))\s*\)?\s*$/i;
const PART_NAME = /^(.+?)\s*(?:\s[-–—]\s|[:(|])\s*([^:(|]+?)\s*\)?\s*$/;

/* "Way Maker (2)", "Way Maker 1/4" and "Way Maker - Chorus" are all slides of "Way Maker". */
const songTitleOf = (slideTitle: string): string => {
  const named = slideTitle.match(PART_NAME);
  if (named && matchSectionHeader(named[2])) return named[1];
  return slideTitle.replace(PART_NUMBER, "") || slideTitle;
};

/* The title stays with the words here, because it may also name the part ("Way Maker - Verse 1"). A slide before it with only the title on it opens the same song. */
const startAtSlideTitle = (blocks: SourceBlock[], index: number): Start => {
  const title = songTitleOf(blockText(blocks[index]));
  const above = blocks[index - 1];
  const isOpenedAbove =
    above &&
    above.group !== blocks[index].group &&
    blocks[index - 2]?.group !== above.group &&
    textKey(blockText(above)) === textKey(title);
  return {
    from: isOpenedAbove ? index - 1 : index,
    index,
    title,
    titleBlock: isOpenedAbove ? above : null,
  };
};

const repeatedTitleStarts = (blocks: SourceBlock[]): Start[] => {
  const groups = new Set(
    blocks.filter((block) => block.lines.length).map((block) => block.group),
  );
  const titled = blocks.flatMap((block, index) =>
    block.heading !== null && isTitleHeading(block) ? [index] : [],
  );
  const starts: Start[] = [];
  let currentKey: string | null = null;
  for (const index of titled) {
    const key = textKey(songTitleOf(blockText(blocks[index])));
    if (key === currentKey) continue;
    currentKey = key;
    starts.push(startAtSlideTitle(blocks, index));
  }
  const titlesRepeat = titled.length > starts.length;
  const untitledSlides = groups.size - titled.length;
  return titlesRepeat || untitledSlides >= starts.length ? starts : [];
};

/* A deck where every one-line slide is followed by a fuller one uses those slides as song titles. */
const titleSlideStarts = (blocks: SourceBlock[]): Start[] => {
  const slides = new Map<number, number[]>();
  blocks.forEach((block, index) => {
    if (block.lines.length)
      slides.set(block.group, [...(slides.get(block.group) ?? []), index]);
  });
  const groups = [...slides.values()];
  const isOneLine = (group: number[] | undefined): boolean =>
    Boolean(group && group.length === 1 && blocks[group[0]].lines.length === 1);
  const oneLiners = groups.filter(
    (group) =>
      isOneLine(group) && !CLOSING_SLIDE.test(blockText(blocks[group[0]])),
  );
  const titles = new Set(
    oneLiners.map((group) => textKey(blockText(blocks[group[0]]))),
  );
  const allAreTitles = oneLiners.every((group) => {
    const next = groups[groups.indexOf(group) + 1];
    return looksLikeTitle(blocks[group[0]]) && next && !isOneLine(next);
  });
  return isOneLine(groups[0]) &&
    allAreTitles &&
    titles.size === oneLiners.length
    ? oneLiners.map(([index]) => startAtTitle(blocks, index))
    : [];
};

/* Verses counting from 1 again means another song has started. */
const renumberedStarts = (blocks: SourceBlock[]): Start[] => {
  const starts: Start[] = [];
  let hasFirstVerse = false;
  blocks.forEach((block, index) => {
    const section = sectionOf(block);
    const isNamedVerse = section?.base.toLowerCase() === "verse";
    const number = isNamedVerse ? section?.num : stanzaNumberOf(block);
    if (number !== 1) return;
    const hasTitle = looksLikeTitle(blocks[index - 1]);
    /* "Verse 1" is also written again to sing it twice, so it needs a title above it to count. */
    if (hasFirstVerse && isNamedVerse && !hasTitle) return;
    hasFirstVerse = true;
    starts.push(
      hasTitle
        ? startAtTitle(blocks, index - 1)
        : { from: index, index, title: null, titleBlock: null },
    );
  });
  return starts;
};

/* "Leaning on the Everlastng Arms" and "Leaning on the Everlasting Arms" are one title with a slip in it. */
const isSimilarTitle = (one: string, other: string): boolean => {
  const [a, b] = [textKey(one), textKey(other)];
  const length = Math.max(a.length, b.length);
  let shared = 0;
  while (shared < length && a[shared] === b[shared]) shared += 1;
  return length > 0 && shared / length >= SIMILAR_TITLE_SHARE;
};

const sectionStart = (
  blocks: SourceBlock[],
  index: number,
  name: string | null,
): Start => {
  const block = blocks[index];
  const isAlone = blocks[index + 1]?.group !== block.group;
  const text = blockText(block);
  const namesThisSong = name !== null && isSimilarTitle(name, text);
  const opensWithTitle =
    isTitleHeading(block) ||
    (isAlone && looksLikeTitle(block) && (namesThisSong || name === null));
  if (!opensWithTitle)
    return { from: index, index, title: name, titleBlock: null };
  const start =
    songTitleOf(text) === text
      ? startAtTitle(blocks, index)
      : startAtSlideTitle(blocks, index);
  return namesThisSong ? { ...start, from: index, title: name } : start;
};

const sectionStarts = ({ sections, blocks }: SourceDocument): Start[] =>
  sections.flatMap(({ name, firstGroup }) => {
    const index = blocks.findIndex((block) => block.group >= firstGroup);
    const title = name.replace(SECTION_NUMBER, "").trim();
    const isNamed = Boolean(title) && !UNNAMED_SECTION.test(name.trim());
    if (index < 0 || (isNamed && matchSectionHeader(title))) return [];
    return [sectionStart(blocks, index, isNamed ? title : null)];
  });

/* Someone who gave every song a section already split the deck, including the songs whose slides carry no title. */
const alignedSectionStarts = (
  document: SourceDocument,
  found: Start[],
): Start[] => {
  const { blocks } = document;
  const sections = sectionStarts(document);
  const groups = new Set(sections.map(({ from }) => blocks[from].group));
  const aligned = found.filter(({ from }) => groups.has(blocks[from].group));
  return sections.length >= found.length &&
    aligned.length >= found.length * ALIGNED_STARTS_SHARE
    ? sections
    : [];
};

/* A short slide before the first song, such as "Hymns for Sunday", is the cover of the deck and not a song. */
const withoutCover = (blocks: SourceBlock[], starts: Start[]): Start[] => {
  const [first, second] = starts;
  const isCover =
    first &&
    second &&
    blocks[second.from - 1]?.group === blocks[first.from].group &&
    !hasPrelude(blocks.slice(first.from), {
      ...second,
      from: second.from - first.from,
    });
  return isCover ? starts.slice(1) : starts;
};

const pageStarts = (blocks: SourceBlock[]): Start[] =>
  blocks.flatMap((block, index) =>
    (index === 0 || block.afterPageBreak) &&
    looksLikeTitle(block) &&
    blocks[index + 1] &&
    !looksLikeTitle(blocks[index + 1])
      ? [startAtTitle(blocks, index)]
      : [],
  );

const blankSlideStarts = (
  blocks: SourceBlock[],
  document: SourceDocument,
): Start[] =>
  blocks.flatMap((block, index) => {
    const isFirst = index === 0 || !hasContent(blocks[index - 1], document);
    return isFirst && looksLikeTitle(block) && blocks[index + 1]
      ? [startAtTitle(blocks, index)]
      : [];
  });

const findStarts = (
  document: SourceDocument,
  blocks: SourceBlock[],
  format: ManuscriptFormat,
): Start[] => {
  const isSlides = document.layout === "slides";
  const signs: (() => Start[])[] =
    format === "sermon"
      ? [() => declaredStarts(blocks, format), () => headingStarts(blocks, 0)]
      : isSlides
        ? [
            () => declaredStarts(blocks, format),
            () => headingStarts(blocks, 0),
            () => repeatedTitleStarts(blocks),
            () => titleSlideStarts(blocks),
            () => renumberedStarts(blocks),
            () => sectionStarts({ ...document, blocks }),
            () => blankSlideStarts(blocks, document),
          ]
        : [
            () => declaredStarts(blocks, format),
            () => headingStarts(blocks),
            () => renumberedStarts(blocks),
            () => pageStarts(blocks),
          ];
  for (const findSign of signs) {
    const starts = findSign();
    if (!isEnough(starts)) continue;
    if (!isSlides || format === "sermon") return starts;
    const sections = alignedSectionStarts({ ...document, blocks }, starts);
    return withoutCover(blocks, isEnough(sections) ? sections : starts);
  }
  const declared = format === "song" ? declaredStarts(blocks, format) : [];
  return declared.length && hasPrelude(blocks, declared[0]) ? declared : [];
};

const SLASH = /\s+\/\s+/;
const SLASHES_IN_VERSE = 3;

/* "Line one / line two / line three. Next verse" is a song pasted as one line. A sentence that ends inside a line ends its verse too. */
const splitAtSlashes = (line: SourceLine): SourceLine[][] => {
  const pieces = line.text.split(SLASH);
  if (pieces.length <= SLASHES_IN_VERSE) return [[line]];
  const stanzas: SourceLine[][] = [[]];
  const add = (text: string) =>
    stanzas[stanzas.length - 1].push({ ...line, text, marker: null });
  for (const piece of pieces) {
    const [end, ...next] = piece.split(/(?<=[.!?]["'”’]?)\s+(?=\p{Lu})/u);
    add(end);
    for (const opening of next) {
      stanzas.push([]);
      add(opening);
    }
  }
  return stanzas;
};

const withSlashesSplit = (blocks: SourceBlock[]): SourceBlock[] =>
  blocks.flatMap((block) => {
    if (block.lines.length !== 1) return [block];
    return splitAtSlashes(block.lines[0]).map((lines, index) => ({
      ...block,
      lines,
      afterPageBreak: index === 0 && block.afterPageBreak,
    }));
  });

/* The lines of a block that name a song: "HYMN 02", the title under it, or "HYMN: Title". */
const titleLinesOf = ({ lines }: SourceBlock): Set<number> => {
  const texts = lines.map(lineWithMarker);
  const titles = new Set<number>();
  texts.forEach((text, index) => {
    const found = matchTitleReference(text);
    if (found || /^(?:hymn|song)\s*:\s*\S/i.test(text)) titles.add(index);
    const below =
      found && !found.title ? titleUnderReference(texts, index) : null;
    if (below?.standsAlone) titles.add(below.index);
  });
  return titles;
};

/* Songs typed without gaps run together, so each title, numbered verse or named part gets a block of its own first. */
const separateStanzas = (blocks: SourceBlock[]): SourceBlock[] =>
  blocks.flatMap((block) => {
    const parts: SourceLine[][] = [[]];
    const titleLines = titleLinesOf(block);
    for (const [index, line] of block.lines.entries()) {
      const current = parts[parts.length - 1];
      const number = matchDelimitedStanzaNumber(lineWithMarker(line));
      const isTitleEdge = titleLines.has(index) || titleLines.has(index - 1);
      const opens =
        isTitleEdge ||
        number !== null ||
        matchSectionHeader(line.text) !== null;
      if (!opens || !current.length) {
        current.push(line);
        continue;
      }
      if (number === 1 && current.length > 1) {
        const title = current.pop();
        if (title) parts.push([title]);
      }
      parts.push([line]);
    }
    return parts.map((lines, index) => ({
      ...block,
      lines,
      heading: index === 0 ? block.heading : null,
      afterPageBreak: index === 0 && block.afterPageBreak,
    }));
  });

const singleSegment = (
  document: SourceDocument,
  blocks: SourceBlock[],
  format: ManuscriptFormat,
): ManuscriptSegment => {
  const declared = declaredStarts(blocks, format)[0];
  const [first, second] = blocks;
  const isTitled =
    first &&
    (isTitleHeading(first) ||
      (format === "song" &&
        looksLikeTitle(first) &&
        second &&
        (second.lines.length > 1 || stanzaNumberOf(second) !== null)));
  const isSlideTitle =
    format === "song" &&
    document.layout === "slides" &&
    first &&
    isTitleHeading(first);
  const start = ((): Start => {
    if (declared && declared.index <= 2) return declared;
    if (isSlideTitle) return startAtSlideTitle(blocks, 0);
    if (isTitled) return startAtTitle(blocks, 0);
    return { from: 0, index: 0, title: null, titleBlock: null };
  })();
  return {
    title: start.title,
    declaration: start.declaration ?? null,
    blocks: blocks.slice(start.index),
    titleBlock: start.titleBlock,
  };
};

/* A picture slide between two songs belongs to the one before it, unless the document opens with its pictures above the titles. */
const picturesAboveTitles = (
  document: SourceDocument,
  blocks: SourceBlock[],
  starts: Start[],
): SourceBlock[][] => {
  const above = starts.map(({ from }, position) => {
    const lowest = starts[position - 1]?.index ?? 0;
    let first = from;
    while (first > lowest && isPictureOnly(blocks[first - 1], document))
      first -= 1;
    return blocks.slice(first, from);
  });
  return above[0]?.length ? above : above.map(() => []);
};

const creditLinesOf = (titleBlock: SourceBlock | null): SourceBlock[] =>
  titleBlock && titleBlock.lines.length > 1 && titleBlock.heading === null
    ? [{ ...titleBlock, lines: titleBlock.lines.slice(1) }]
    : [];

/** Finds where each song or sermon in a document begins, most certain sign first. */
export const splitDocument = (
  document: SourceDocument,
  format: ManuscriptFormat,
): ManuscriptSegment[] => {
  const blocks =
    format === "song"
      ? separateStanzas(withSlashesSplit(document.blocks))
      : document.blocks;
  const starts = findStarts(document, blocks, format);
  const picturesAbove = picturesAboveTitles(document, blocks, starts);
  const segments: ManuscriptSegment[] = starts.length
    ? starts.map((start, position) => {
        const next = starts[position + 1];
        const end = next && next.from - picturesAbove[position + 1].length;
        return {
          title: start.title,
          declaration: start.declaration ?? null,
          titleBlock: start.titleBlock,
          blocks: [
            ...picturesAbove[position],
            ...blocks.slice(start.index, end),
          ],
        };
      })
    : [singleSegment(document, blocks, format)];

  if (starts.length && hasPrelude(blocks, starts[0]))
    segments.unshift(
      singleSegment(document, blocks.slice(0, starts[0].from), format),
    );

  return segments
    .map((segment) => ({
      ...segment,
      blocks: [...creditLinesOf(segment.titleBlock), ...segment.blocks],
    }))
    .filter(
      (segment, _index, all) =>
        all.length === 1 ||
        segment.blocks.some((block) => hasContent(block, document)),
    );
};
