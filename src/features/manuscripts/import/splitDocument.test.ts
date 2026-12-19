import { describe, expect, it } from "vitest";
import { buildSlideBlocks, type SlideText } from "./slideBlocks";
import { splitDocument } from "./splitDocument";
import { planFor, textDocument } from "./testing";

const titlesOf = (
  stanzas: string[],
  layout: "flow" | "slides" = "flow",
  format: "song" | "sermon" = "song",
) => splitDocument(textDocument(stanzas, layout), format).map((s) => s.title);

const VERSE = "First line of the verse\nSecond line of the verse";

const slide = (...texts: [SlideText["role"], string][]) => ({
  texts: texts.map(([role, text]) => ({
    role,
    lines: text
      .split("\n")
      .map((line) => ({ text: line, marker: null, startsParagraph: true })),
  })),
  picture: null,
});

describe("splitDocument", () => {
  it("starts a manuscript at each declared title", () => {
    expect(
      titlesOf(["HYMN: Abide With Me", VERSE, "SONG: Way Maker", VERSE]),
    ).toEqual(["Abide With Me", "Way Maker"]);
  });

  it("reads numbered hymn headings, with the title beside or under the number", () => {
    expect(
      titlesOf([
        "Hymn 12: Abide With Me",
        VERSE,
        "Hymn 13",
        "Holy Holy",
        VERSE,
      ]),
    ).toEqual(["Abide With Me", "Holy Holy"]);
  });

  it("keeps sung lines that match the title and drops the title under a slide number", () => {
    const document = {
      ...textDocument([]),
      layout: "slides" as const,
      blocks: buildSlideBlocks([
        slide(
          ["title", "Leaning on the Everlasting Arms"],
          ["body", "HYMN 17"],
        ),
        slide(
          ["body", "1."],
          [
            "body",
            "LEANING ON THE EVERLASTING\n1. What a fellowship, what a joy divine,\nLeaning on the everlasting arms.",
          ],
        ),
        slide(
          ["body", "Verse 2"],
          ["body", "O how sweet to walk\nLeaning on the everlasting arms."],
        ),
      ]).blocks,
    };
    expect(
      planFor(document)[0].manuscript.slides.map(({ label, lines }) => [
        label,
        ...lines,
      ]),
    ).toEqual([
      [
        "Verse 1",
        "What a fellowship, what a joy divine,",
        "Leaning on the everlasting arms.",
      ],
      ["Verse 2", "O how sweet to walk", "Leaning on the everlasting arms."],
    ]);
  });

  it("splits numbered songs with tags, typed without any gaps", () => {
    const song = (number: string, title: string) =>
      `HYMN ${number}\n${title}\nVerse 1\n${VERSE}\nChorus\nSing to the Lord\nSing again`;
    const plans = planFor(
      textDocument([
        `${song("02", "Holy Holy")}\n${song("03", "Rock of Ages")}`,
      ]),
    );
    expect(
      plans.map(({ manuscript }) => [
        manuscript.title,
        ...manuscript.slides.map((slide) => slide.label),
      ]),
    ).toEqual([
      ["Holy Holy", "Verse 1", "Chorus"],
      ["Rock of Ages", "Verse 1", "Chorus"],
    ]);
    expect(plans[0].manuscript.body).toMatch(/^HYMN 02\nHoly Holy\n/);
  });

  it("splits at headings but not at headings that name a part of the song", () => {
    expect(
      titlesOf([
        "# Abide With Me",
        "# Verse 1",
        VERSE,
        "# Chorus",
        VERSE,
        "# Holy Holy",
        VERSE,
      ]),
    ).toEqual(["Abide With Me", "Holy Holy"]);
  });

  it("passes over a heading that only groups the songs below it", () => {
    const document = textDocument([
      "# Praise songs",
      "# Way Maker",
      VERSE,
      "# Great Are You Lord",
      VERSE,
    ]);
    document.blocks[0].heading = 0;
    expect(splitDocument(document, "song").map((s) => s.title)).toEqual([
      "Way Maker",
      "Great Are You Lord",
    ]);
  });

  it("splits where the verse numbers start again", () => {
    expect(
      titlesOf([
        "Abide With Me",
        "1. Abide with me\nfast falls the eventide",
        "2. Swift to its close\nebbs out",
        "Holy Holy",
        "1. Holy holy holy\nLord God Almighty",
      ]),
    ).toEqual(["Abide With Me", "Holy Holy"]);
  });

  it("finds titles in songs typed without any gaps", () => {
    const [document] = [
      textDocument([
        "Abide With Me\n1. Abide with me\nfast falls\n2. Swift to its close\nebbs out\nHoly Holy\n1. Holy holy holy\nLord God",
      ]),
    ];
    const segments = splitDocument(document, "song");
    expect(segments.map((s) => s.title)).toEqual([
      "Abide With Me",
      "Holy Holy",
    ]);
  });

  it("keeps a song whole when its first verse is written again", () => {
    expect(
      titlesOf([
        "Verse 1\nLine one\nLine two",
        "Chorus\nSing\nAloud",
        "Verse 1\nLine one\nLine two",
      ]),
    ).toHaveLength(1);
  });

  it("uses one-line slides as titles when each heads a fuller slide", () => {
    expect(
      titlesOf(
        ["Way Maker", VERSE, VERSE, "Holy Holy", VERSE, "Amen"],
        "slides",
      ),
    ).toEqual(["Way Maker", "Holy Holy"]);
  });

  it("opens a song at the slide that only holds its title", () => {
    const slide = (group: number, title: string | null, words?: string) =>
      [
        ...(title ? [{ text: title, heading: words ? 1 : null }] : []),
        ...(words ? [{ text: words, heading: null }] : []),
      ].map(({ text, heading }) => ({
        ...textDocument([text]).blocks[0],
        heading,
        group,
      }));
    const document = textDocument([], "slides");
    document.blocks = [
      slide(0, "Way Maker"),
      slide(1, "Way Maker", VERSE),
      slide(2, "Way Maker", VERSE),
      slide(3, "Holy Holy"),
      slide(4, "Holy Holy", VERSE),
      slide(5, "Holy Holy", VERSE),
    ].flat();
    const segments = splitDocument(document, "song");
    expect(segments.map((s) => [s.title, s.titleBlock?.group])).toEqual([
      ["Way Maker", 0],
      ["Holy Holy", 3],
    ]);
    expect(segments[0].blocks.every(({ group }) => group < 3)).toBe(true);
  });

  it("keeps a lyric deck whole when one-line slides are part of the song", () => {
    expect(
      titlesOf([VERSE, "Hallelujah", VERSE, "Hallelujah"], "slides"),
    ).toHaveLength(1);
  });

  it("does not split a sermon at its points", () => {
    expect(
      titlesOf(
        ["# Grace", "Opening words", "# The Cross", "More words"],
        "flow",
        "sermon",
      ),
    ).toEqual(["Grace"]);
  });

  it("keeps words written before the first title", () => {
    const segments = splitDocument(
      textDocument([VERSE, VERSE, "HYMN: One", VERSE, "HYMN: Two", VERSE]),
      "song",
    );
    expect(segments).toHaveLength(3);
  });
});

describe("planManuscripts", () => {
  it("builds slides, titles and collections, with one declared song after another", () => {
    const plans = planFor(
      textDocument([
        "Abide With Me",
        "1. Abide with me\nfast falls the eventide",
        "2. Swift to its close\nebbs out life's little day",
        "SONG: Way Maker",
        "Way maker\nMiracle worker",
      ]),
    );
    expect(
      plans.map(({ manuscript }) => [manuscript.title, manuscript.collection]),
    ).toEqual([
      ["Abide With Me", "Hymns"],
      ["Way Maker", "Worship"],
    ]);
    const [{ manuscript }] = plans;
    expect(manuscript).toMatchObject({
      title: "Abide With Me",
      collection: "Hymns",
      format: "song",
    });
    expect(manuscript.slides.map((slide) => slide.lines)).toEqual([
      ["Abide with me", "fast falls the eventide"],
      ["Swift to its close", "ebbs out life's little day"],
    ]);
  });

  it("falls back to the file name for a title", () => {
    const [{ manuscript }] = planFor(textDocument([VERSE, VERSE]));
    expect(manuscript.title).toBe("Sunday songs");
    expect(manuscript.slides).toHaveLength(2);
  });

  it("opens a sermon on a title slide and keeps its points", () => {
    const [{ manuscript }] = planFor(
      textDocument([
        "# Amazing Love",
        "God loves us.",
        "# The Cross",
        "He died.",
      ]),
      "sermon",
    );
    expect(manuscript.collection).toBe("Sermons");
    expect(manuscript.slides.map((slide) => slide.label)).toEqual([
      "Title",
      "Opening",
      "The Cross",
    ]);
  });
});
