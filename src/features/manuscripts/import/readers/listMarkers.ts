const ROMAN_PARTS: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

export const BULLET_MARKER = "-";

const toRoman = (value: number): string => {
  let rest = value;
  let roman = "";
  for (const [amount, letters] of ROMAN_PARTS)
    while (rest >= amount) {
      roman += letters;
      rest -= amount;
    }
  return roman;
};

const toLetter = (value: number): string =>
  String.fromCharCode(97 + ((value - 1) % 26));

/** Reads both the Word names ("upperRoman") and the PowerPoint ones ("romanUcPeriod"). */
export const listMarker = (format: string, value: number): string | null => {
  if (format === "bullet") return BULLET_MARKER;
  if (format === "none") return null;
  if (/roman/i.test(format)) {
    const roman = toRoman(value);
    return `${/lower|Lc/.test(format) ? roman.toLowerCase() : roman}.`;
  }
  if (/letter|alpha/i.test(format)) {
    const letter = toLetter(value);
    return `${/upper|Uc/.test(format) ? letter.toUpperCase() : letter}.`;
  }
  return `${value}.`;
};
