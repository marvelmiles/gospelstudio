import type { Slide } from "../../../types";
import { uid } from "../../../lib/id";
import type { ManuscriptSegment } from "./splitDocument";
import {
  blockText,
  textKey,
  type SourceBlock,
  type SourceDocument,
} from "./sourceDocument";

export interface PicturePlan {
  slides: Slide[];
  /** The only picture of the manuscript, shown behind every slide. */
  sharedPicture: string | null;
  /** Otherwise, the picture each slide shows, by slide id. */
  slidePictures: Map<string, string>;
}

interface PictureGroup {
  key: string;
  /** The title, when this is the slide that opens the manuscript. */
  titleLines: string[];
  picture: string | null;
}

const MIN_KEY_LENGTH = 2;

const slideLines = (slide: Slide): string[] => [
  ...slide.lines,
  ...(slide.textBoxes ?? []).flatMap((box) => box.lines),
];

/* A first slide with nothing on it but the title opens the manuscript, also when the title is kept with the words. */
const openingTitleOf = ({
  title,
  titleBlock,
  blocks: [first, second],
}: ManuscriptSegment): SourceBlock | null => {
  if (titleBlock || !title || !first) return titleBlock;
  const isTitle =
    first.heading !== null &&
    first.group !== second?.group &&
    textKey(blockText(first)) === textKey(title);
  return isTitle ? first : null;
};

const groupsOf = (
  segment: ManuscriptSegment,
  document: SourceDocument,
): PictureGroup[] => {
  const groups = new Map<number, PictureGroup>();
  const { titleBlock, blocks } = segment;
  const openingTitle = openingTitleOf(segment);
  for (const block of titleBlock ? [titleBlock, ...blocks] : blocks) {
    const group = groups.get(block.group) ?? {
      key: "",
      titleLines: [],
      picture: document.groupPictures.get(block.group) ?? null,
    };
    group.key += textKey(blockText(block));
    if (block === openingTitle)
      group.titleLines.push(...block.lines.map((line) => line.text));
    groups.set(block.group, group);
  }
  return [...groups.values()];
};

/* The same chorus can sit on several source slides, so a tie goes to the next one after the last match. */
const matchSlides = (
  slides: Slide[],
  groups: PictureGroup[],
): (number | null)[] => {
  let reached = 0;
  return slides.map((slide) => {
    const keys = slideLines(slide)
      .map(textKey)
      .filter((key) => key.length >= MIN_KEY_LENGTH);
    const scores = groups.map((group) =>
      keys.reduce(
        (total, key) => total + (group.key.includes(key) ? key.length : 0),
        0,
      ),
    );
    const best = Math.max(0, ...scores);
    if (best === 0) return null;
    const ahead = scores.findIndex(
      (score, index) => score === best && index >= reached,
    );
    reached = ahead >= 0 ? ahead : scores.indexOf(best);
    return reached;
  });
};

/* A picture on a slide of its own goes behind the words that follow it, or else the closest words before it. */
const wordsBeside = (
  group: number,
  matches: (number | null)[],
  hasPicture: (group: number) => boolean,
): number | null => {
  const free = matches.filter(
    (match): match is number => match !== null && !hasPicture(match),
  );
  const after = free.filter((match) => match > group);
  if (after.length) return Math.min(...after);
  return free.length ? Math.max(...free) : null;
};

const pictureSlide = (lines: string[], number: number): Slide => ({
  id: uid(),
  type: lines.length ? "title" : "picture",
  label: lines.length ? "Title" : `Picture ${number}`,
  lines,
  overrides: {},
  notes: "",
});

export const planPictures = (
  wordSlides: Slide[],
  segment: ManuscriptSegment,
  document: SourceDocument,
): PicturePlan => {
  const groups = groupsOf(segment, document);
  const pictures = new Set(
    groups.flatMap(({ picture }) => (picture ? [picture] : [])),
  );
  const slidePictures = new Map<string, string>();

  if (pictures.size === 0 || (pictures.size === 1 && wordSlides.length > 0)) {
    const [sharedPicture = null] = pictures;
    return { slides: wordSlides, sharedPicture, slidePictures };
  }

  const matches = matchSlides(wordSlides, groups);
  const shown = groups.map(({ picture }) => picture);
  const unplaced: number[] = [];
  groups.forEach(({ picture, titleLines }, index) => {
    if (!picture || matches.includes(index)) return;
    const words = titleLines.length
      ? null
      : wordsBeside(index, matches, (group) => shown[group] !== null);
    if (words === null) unplaced.push(index);
    else shown[words] = picture;
  });
  matches.forEach((group, index) => {
    const picture = group === null ? null : shown[group];
    if (picture) slidePictures.set(wordSlides[index].id, picture);
  });

  const slides = [...wordSlides];
  const order = [...matches];
  unplaced.forEach((groupIndex) => {
    const group = groups[groupIndex];
    /* Words that no slide matched are already on a slide under another copy of them. */
    const repeatsWords = group.key && !group.titleLines.length;
    if (!group.picture || (repeatsWords && wordSlides.length)) return;
    const added = pictureSlide(group.titleLines, groupIndex + 1);
    slidePictures.set(added.id, group.picture);
    const before = order.findIndex(
      (match) => match !== null && match > groupIndex,
    );
    const position = before < 0 ? slides.length : before;
    slides.splice(position, 0, added);
    order.splice(position, 0, groupIndex);
  });
  return { slides, sharedPicture: null, slidePictures };
};
