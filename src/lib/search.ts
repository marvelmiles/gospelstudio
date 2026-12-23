const APOSTROPHES = /['\u2018\u2019]/g;
const ACCENTS = /\p{M}+/gu;
const NON_SEARCHABLE = /[^\p{L}\p{N}]+/gu;

/* "Blessèd" is found by typing "blessed", and "God's" by typing "gods". */
const normalizeSearchText = (value: string): string =>
  value
    .normalize("NFD")
    .replace(ACCENTS, "")
    .replace(APOSTROPHES, "")
    .toLowerCase()
    .replace(NON_SEARCHABLE, " ")
    .trim();

export const buildSearchIndex = (
  fields: (string | undefined | null)[],
): string => normalizeSearchText(fields.filter(Boolean).join(" "));

export const matchesSearch = (index: string, term: string): boolean => {
  const needle = normalizeSearchText(term);
  return needle ? index.includes(needle) : true;
};
