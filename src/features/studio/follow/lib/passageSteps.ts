import type {
  BibleVerse,
  BibleVersionId,
  PassageRange,
} from "../../../../types";
import { bookById } from "../../../../data/bibleBooks";
import { getChapterVerses } from "../../../bible/lib/offlineBible";
import type { ScriptureSelection } from "../../../bible/lib/scripturePassage";
import { buildScriptureSelection } from "../../../bible/lib/scriptureSelection";
import type { PassageTarget } from "./passageQuery";

export type StepDirection = 1 | -1;

export const readPassage = async (
  version: BibleVersionId,
  { book, chapter, verseStart, verseEnd }: PassageTarget,
): Promise<ScriptureSelection | null> =>
  buildScriptureSelection({
    version,
    bookId: book.id,
    chapter,
    verseStart,
    verseEnd,
    verses: await getChapterVerses(version, book.id, chapter),
  });

const verseBeside = (
  verses: BibleVerse[],
  range: PassageRange,
  direction: StepDirection,
): BibleVerse | undefined =>
  direction === 1
    ? verses.find((verse) => verse.v > range.verseEnd)
    : [...verses].reverse().find((verse) => verse.v < range.verseStart);

/* The verse just before or after a passage, carrying on into the next chapter of the same book. */
export const readVerseBeside = async (
  version: BibleVersionId,
  range: PassageRange,
  direction: StepDirection,
): Promise<ScriptureSelection | null> => {
  const { bookId, chapter } = range;
  const select = (inChapter: number, verse: BibleVerse) =>
    buildScriptureSelection({
      version,
      bookId,
      chapter: inChapter,
      verseStart: verse.v,
      verses: [verse],
    });

  const here = verseBeside(
    await getChapterVerses(version, bookId, chapter),
    range,
    direction,
  );
  if (here) return select(chapter, here);

  const nextChapter = chapter + direction;
  if (nextChapter < 1 || nextChapter > (bookById(bookId)?.chapters ?? 0))
    return null;
  const verses = await getChapterVerses(version, bookId, nextChapter);
  const verse = verses[direction === 1 ? 0 : verses.length - 1];
  return verse ? select(nextChapter, verse) : null;
};
