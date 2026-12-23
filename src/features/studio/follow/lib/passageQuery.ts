import type { PassageRange } from "../../../../types";
import type { BibleBook } from "../../../../data/bibleBooks";
import { parseReference, referenceSpan } from "../../../bible/lib/reference";
import {
  matchBooks,
  referenceGroups,
  type ChapterHit,
} from "../../../bible/lib/searchGroups";

export interface PassageTarget {
  book: BibleBook;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}

export interface PassageQuery {
  target: PassageTarget | null;
  /** Other books the typed letters could mean. */
  books: BibleBook[];
  /** The same chapter in those other books. */
  chapters: ChapterHit[];
}

const MIN_BOOK_LETTERS = 2;

const SPOKEN_WORDS = /\b(?:chapter|chap|verses?|vs?)(?:\b\.?|(?=\d))/gi;
const SPOKEN_RANGE = /(\d)\s*(?:to|through)\s*(?=\d)/gi;
const UNFINISHED_END = /[\s:.,\-–—]+$/;
const NUMBERS_ONLY = /^(\d+)(?:[\s:.]+(\d+))?(?:\s*[-–—]\s*(\d+))?$/;
const BOOK_AND_NUMBERS =
  /^(\d?\s*[a-z][a-z\s.]*?)\s*(\d+)[\s:.]+(\d+)(?:[\s\-–—]+(\d+))?$/i;

const BOOK_AND_NUMBER = /^(\d?\s*[a-z][a-z\s.]*?)\s*(\d+)$/i;

const verses = (start: string, end: string | undefined): string =>
  end ? `${start}-${end}` : start;

/* A book with one chapter is quoted by verse alone, as in Jude 24. */
const withOnlyChapter = (text: string): string => {
  const match = BOOK_AND_NUMBER.exec(text);
  if (!match) return text;
  const [, book, number] = match;
  return parseReference(book)?.book.chapters === 1
    ? `${book} 1:${number}`
    : text;
};

/* Writes what an operator types in a hurry ("rom 8 28", "verse 17", "4 2") as a full reference. */
export const writtenReference = (
  query: string,
  current: PassageRange | null,
): string => {
  const text = query
    .replace(SPOKEN_WORDS, " ")
    .replace(SPOKEN_RANGE, "$1-")
    .replace(UNFINISHED_END, "")
    .trim();

  const numbers = NUMBERS_ONLY.exec(text);
  if (numbers) {
    if (!current) return text;
    const [, first, second, last] = numbers;
    return second
      ? `${current.bookName} ${first}:${verses(second, last)}`
      : `${current.bookName} ${current.chapter}:${verses(first, last)}`;
  }

  const reference = BOOK_AND_NUMBERS.exec(text);
  if (!reference) return withOnlyChapter(text);
  const [, book, chapter, start, end] = reference;
  return `${book} ${chapter}:${verses(start, end)}`;
};

export const readPassageQuery = (
  query: string,
  current: PassageRange | null,
): PassageQuery => {
  const reference = writtenReference(query, current);
  const isLongEnough =
    reference.replace(/[^a-z]/gi, "").length >= MIN_BOOK_LETTERS;
  const parsed = isLongEnough ? parseReference(reference) : null;
  if (!parsed) return { target: null, books: [], chapters: [] };

  const { book, chapter, verseStart } = parsed;
  const span = referenceSpan(parsed);
  const groups = referenceGroups(reference);
  return {
    target: {
      book,
      chapter,
      verseStart: span.start,
      verseEnd: verseStart ? span.end : span.start,
    },
    books: parsed.hasChapter ? [] : matchBooks(reference),
    chapters: parsed.hasChapter
      ? groups.chapters.filter((hit) => hit.book.id !== book.id)
      : [],
  };
};
