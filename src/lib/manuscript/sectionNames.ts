const NUMBER_WORDS = [
  ["one", "first"],
  ["two", "second"],
  ["three", "third"],
  ["four", "fourth"],
  ["five", "fifth"],
  ["six", "sixth"],
  ["seven", "seventh"],
  ["eight", "eighth"],
  ["nine", "ninth"],
  ["ten", "tenth"],
  ["eleven", "eleventh"],
  ["twelve", "twelfth"],
];
const ROMAN_NUMBERS = "i ii iii iv v vi vii viii ix x xi xii".split(" ");

const VERSE_NAMES = new Set([
  "v",
  "vs",
  "vrs",
  "ver",
  "verse",
  "stz",
  "stanza",
]);
const CHORUS_NAMES = new Set(["cho", "chor", "chorus"]);

const LEADING_ORDINAL =
  /^(?:(\d{1,2})(?:st|nd|rd|th)|([a-z]+))\s+([a-z][a-z -]*)$/i;
const TRAILING_NUMBER = /^([a-z][a-z -]*?)\s*(?:#|no\.?|number)?\s*(\d{1,2})$/i;
const TRAILING_WORD = /^([a-z][a-z -]*?)\s+([a-z]+)$/i;
const PART_COUNT = /^(.*\d)\s*(?:\/|\s+of\s+)\s*\d+$/i;
const CONTINUED =
  /^(.+?)\s*[-–—:,([]*\s*\b(?:cont(?:inued|inues|['’]?d)?|contd)\b\.?\s*[)\]]?$/i;
const SHORT_FORM_DOT = /^(v|vs|vrs|ver|stz|cho|chor)\.(?=\s*(?:\d|$|[:\-–—]))/i;

const numberOfWord = (word: string, form: 0 | 1): number | null => {
  const index = NUMBER_WORDS.findIndex(
    (forms) => forms[form] === word.toLowerCase(),
  );
  return index < 0 ? null : index + 1;
};

const fullName = (name: string, hasNumber: boolean): string => {
  const key = name.toLowerCase();
  /* A "V" on its own could be anything, so the short forms of verse need a number. */
  if (VERSE_NAMES.has(key) && (hasNumber || key.length > 3)) return "Verse";
  return CHORUS_NAMES.has(key) ? "Chorus" : name;
};

const numbered = (name: string, number: number | null): string | null =>
  number === null ? null : `${fullName(name, true)} ${number}`;

/** "1st Verse", "Verse One", "Verse II", "V2", "Stanza 2" and "Verse 2 of 4" all come out as "Verse 2" style names. */
export const canonicalSectionName = (written: string): string => {
  const name = written.trim().replace(PART_COUNT, "$1");

  const ordinal = name.match(LEADING_ORDINAL);
  if (ordinal) {
    const number = ordinal[1]
      ? Number(ordinal[1])
      : numberOfWord(ordinal[2], 1);
    const result = numbered(ordinal[3], number);
    if (result) return result;
  }

  const digits = name.match(TRAILING_NUMBER);
  if (digits) return `${fullName(digits[1], true)} ${digits[2]}`;

  const word = name.match(TRAILING_WORD);
  if (word) {
    const result = numbered(word[1], numberOfWord(word[2], 0));
    if (result) return result;
    const roman = ROMAN_NUMBERS.indexOf(word[2].toLowerCase()) + 1;
    if (roman && VERSE_NAMES.has(word[1].toLowerCase()))
      return `Verse ${roman}`;
  }
  return fullName(name, false);
};

export interface SectionLine {
  text: string;
  /** "Verse 1 (cont.)" carries on the verse above instead of starting one. */
  continued: boolean;
}

export const readSectionLine = (line: string): SectionLine => {
  const text = line.trim().replace(SHORT_FORM_DOT, "$1");
  const continued = text.match(CONTINUED);
  return continued
    ? { text: continued[1], continued: true }
    : { text, continued: false };
};
