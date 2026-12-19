import { describe, expect, it } from "vitest";
import { parseManuscript } from "./parser";

const read = (text: string) => {
  const { title, author, collection, slides } = parseManuscript(text, {
    maxLines: 8,
    format: "song",
  });
  return {
    title,
    author,
    collection,
    slides: slides.map(({ label, lines }) => [label, ...lines]),
  };
};

const FIRST = "Holy, holy, holy! Lord God Almighty!\nEarly in the morning";
const SECOND = "All the saints adore Thee,\nCasting down their crowns";
const PARTS = [
  ["Verse 1", ...FIRST.split("\n")],
  ["Chorus", "Merciful and mighty"],
  ["Verse 2", ...SECOND.split("\n")],
  ["Bridge", "Only Thou art holy"],
];

describe("parseManuscript titles", () => {
  it("takes the line after a hymn number as the title and drops it above each part", () => {
    expect(
      read(
        `HYMN 02\nHoly, Holy, Holy\nWords: Reginald Heber, 1826\n\nHOLY, HOLY, HOLY\nVerse 1\n${FIRST}\n\nHOLY, HOLY, HOLY\nVerse 2\n${SECOND}`,
      ),
    ).toEqual({
      title: "Holy, Holy, Holy",
      author: "Reginald Heber, 1826",
      collection: "Hymns",
      slides: [PARTS[0], PARTS[2]],
    });
  });

  it("reads a title on the same line as the number", () => {
    expect(read(`Hymn 12: Abide With Me\n\n${FIRST}`).title).toBe(
      "Abide With Me",
    );
  });

  it("names a song without a title after its first line and still sings it", () => {
    const { title, slides } = read(
      "HYMN 12\n\nAbide with me fast falls the eventide\nThe darkness deepens",
    );
    expect(title).toBe("Abide with me fast falls the eventide");
    expect(slides[0]).toHaveLength(3);
  });

  it("keeps the number when there is nothing to name the song by", () => {
    expect(read(`HYMN 12\n\nVerse 1\n${FIRST}`).title).toBe("Hymn 12");
  });

  it("takes a title right above the first tag", () => {
    expect(read(`Holy Holy\nVerse 1\n${FIRST}`)).toMatchObject({
      title: "Holy Holy",
      slides: [["Verse 1", ...FIRST.split("\n")]],
    });
  });
});

describe("parseManuscript titles that are also sung", () => {
  const VERSE = [
    "What a fellowship, what a joy divine,",
    "Leaning on the everlasting arms.",
  ];

  it("keeps a closing line that matches the title", () => {
    const part = VERSE.join("\n");
    for (const gap of ["\n", "\n\n"])
      expect(
        read(
          `HYMN 17\nLeaning on the Everlasting Arms\n\nVerse 1\n${part}${gap}Verse 2\n${part}`,
        ).slides,
      ).toEqual([
        ["Verse 1", ...VERSE],
        ["Verse 2", ...VERSE],
      ]);
  });
});

describe("parseManuscript tags", () => {
  const song = (gap: string) =>
    `Verse 1${gap}${FIRST}\n\nChorus${gap}Merciful and mighty\n\nV2${gap}${SECOND}\n\nBridge:${gap}Only Thou art holy`;

  it("gives each tag the words after it, with or without a gap", () => {
    expect(read(song("\n")).slides).toEqual(PARTS);
    expect(read(song("\n\n")).slides).toEqual(PARTS);
  });

  it("does so too when the text opens with untagged words", () => {
    expect(
      read(`HYMN: Holy\n\nla la la\nla la la\n\n${song("\n\n")}`).slides,
    ).toHaveLength(5);
    expect(
      read(`HYMN: Holy\n\nla la la\nla la la\n\n${song("\n\n")}`).slides,
    ).toContainEqual(PARTS[1]);
  });

  it("carries a part on after a continued tag", () => {
    expect(
      read(
        `Intro words\n\nVerse 1\n\n${FIRST}\n\nVerse 1 (cont.)\n\n${SECOND}`,
      ).slides.map(([label]) => label),
    ).toEqual(["Verse 1 · 1/2", "Verse 1 · 2/2"]);
  });

  it("numbers a verse once when its tag and its first line both have the number", () => {
    expect(
      read(`Verse 1\n1. ${FIRST}\n\nVerse 2\n2) ${SECOND}`).slides,
    ).toEqual([PARTS[0], PARTS[2]]);
  });

  it("still reads a lone tag for a part already written as a repeat", () => {
    const { slides } = parseManuscript(
      `${FIRST}\n\nChorus\nMerciful and mighty\n\n${SECOND}\n\nChorus\n\nOnly Thou art holy`,
      { maxLines: 8, format: "song" },
    );
    expect(slides.map(({ label }) => label)).toEqual([
      "Verse 1",
      "Chorus",
      "Verse 2",
      "Verse 3",
    ]);
    expect(slides[2].notes).toMatch(/Repeat.*Chorus/);
  });
});
