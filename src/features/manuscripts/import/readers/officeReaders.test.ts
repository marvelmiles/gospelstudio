// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { blockText } from "../sourceDocument";
import {
  planFor,
  powerPointFile,
  wordFile,
  wordParagraph,
  wordPicture,
} from "../testing";
import { readPowerPoint } from "./powerPointReader";
import { readWordDocument } from "./wordReader";

vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

const STYLES = `
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style>
  <w:style w:type="paragraph" w:styleId="SongTitle"><w:name w:val="Song title"/><w:basedOn w:val="Heading1"/></w:style>`;
const NUMBERING = `
  <w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
  <w:num w:numId="2"><w:abstractNumId w:val="0"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`;
const numbered = (list: number) =>
  `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${list}"/></w:numPr>`;

describe("readWordDocument", () => {
  it("splits at headings, including styles based on one", async () => {
    const document = await readWordDocument(
      wordFile(
        [
          wordParagraph("Way Maker", '<w:pStyle w:val="SongTitle"/>'),
          wordParagraph("You are here\nmoving in our midst"),
          wordParagraph("I worship you\nI worship you"),
          wordParagraph("Holy Holy", '<w:pStyle w:val="SongTitle"/>'),
          wordParagraph("Holy holy holy"),
          wordParagraph("Lord God Almighty"),
        ].join(""),
        { styles: STYLES },
      ),
    );
    const plans = planFor(document);
    expect(plans.map((plan) => plan.manuscript.title)).toEqual([
      "Way Maker",
      "Holy Holy",
    ]);
    expect(plans[0].manuscript.slides).toHaveLength(2);
    expect(plans[1].manuscript.slides[0].lines).toEqual([
      "Holy holy holy",
      "Lord God Almighty",
    ]);
  });

  it("counts verses that Word numbers by itself and starts again on a new list", async () => {
    const document = await readWordDocument(
      wordFile(
        [
          wordParagraph("Abide With Me", "", "<w:b/>"),
          wordParagraph("Abide with me\nfast falls", numbered(1)),
          wordParagraph("Swift to its close\nebbs out", numbered(1)),
          wordParagraph("Holy Holy", "", "<w:b/>"),
          wordParagraph("Holy holy\nLord God", numbered(2)),
          wordParagraph("Holy holy\nall the saints", numbered(2)),
        ].join(""),
        { numbering: NUMBERING },
      ),
    );
    const plans = planFor(document);
    expect(
      plans.map(({ manuscript }) => [
        manuscript.title,
        manuscript.slides.map((slide) => slide.label),
      ]),
    ).toEqual([
      ["Abide With Me", ["Verse 1", "Verse 2"]],
      ["Holy Holy", ["Verse 1", "Verse 2"]],
    ]);
  });

  it("leaves out deleted words and reads newer drawings once", async () => {
    const document = await readWordDocument(
      wordFile(
        `<w:p><w:r><w:t>Kept</w:t></w:r><w:del><w:r><w:delText>Gone</w:delText></w:r></w:del></w:p>
         <w:p><w:r><mc:AlternateContent xmlns:mc="urn:mc"><mc:Choice><w:drawing><w:txbxContent>${wordParagraph("Boxed")}</w:txbxContent></w:drawing></mc:Choice><mc:Fallback><w:pict><w:txbxContent>${wordParagraph("Boxed")}</w:txbxContent></w:pict></mc:Fallback></mc:AlternateContent></w:r></w:p>`,
      ),
    );
    expect(document.blocks.map(blockText)).toEqual(["Kept", "Boxed"]);
  });

  it("puts a single picture behind every slide", async () => {
    const document = await readWordDocument(
      wordFile(
        wordPicture(1) +
          wordParagraph("Line one\nLine two") +
          wordParagraph("Line three\nLine four"),
        { pictures: 1 },
      ),
    );
    const [plan] = planFor(document);
    expect(plan.sharedPicture).toBe([...document.pictures.keys()][0]);
    expect(plan.manuscript.slides).toHaveLength(2);
  });

  it("gives each stanza the picture above it when there are several", async () => {
    const document = await readWordDocument(
      wordFile(
        wordPicture(1) +
          wordParagraph("Line one\nLine two") +
          wordPicture(2) +
          wordParagraph("Line three\nLine four") +
          wordParagraph("Line five\nLine six"),
        { pictures: 2 },
      ),
    );
    const [plan] = planFor(document);
    const [first, second] = [...document.pictures.keys()];
    expect(plan.sharedPicture).toBeNull();
    expect(
      plan.manuscript.slides.map((slide) => plan.slidePictures.get(slide.id)),
    ).toEqual([first, second, undefined]);
  });

  it("ignores small pictures such as logos", async () => {
    const document = await readWordDocument(
      wordFile(wordPicture(1, 400000) + wordParagraph("Line one\nLine two"), {
        pictures: 1,
      }),
    );
    expect(document.pictures.size).toBe(0);
  });

  it("explains a locked or damaged file", async () => {
    await expect(
      readWordDocument(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0])),
    ).rejects.toThrow(/password/);
    await expect(
      readWordDocument(new Uint8Array([1, 2, 3, 4])),
    ).rejects.toThrow(/damaged/);
  });
});

describe("readPowerPoint", () => {
  it("groups slides that repeat a title and names their parts", async () => {
    const document = await readPowerPoint(
      powerPointFile([
        { title: "Way Maker (1/2)", body: "You are here\nmoving" },
        { title: "Way Maker (2/2)", body: "Miracle worker\nPromise keeper" },
        { title: "Holy Holy - Verse 1", body: "Holy holy\nLord God" },
        { title: "Holy Holy - Chorus", body: "Sing aloud\nSing again" },
      ]),
    );
    const plans = planFor(document);
    expect(plans).toHaveLength(2);
    expect(plans[0].manuscript.slides.map((slide) => slide.lines)).toEqual([
      ["You are here", "moving"],
      ["Miracle worker", "Promise keeper"],
    ]);
    expect(plans[1].manuscript.slides.map((slide) => slide.label)).toEqual([
      "Verse 1",
      "Chorus",
    ]);
  });

  it("titles a single song whose slides each name their part", async () => {
    const [plan, ...others] = planFor(
      await readPowerPoint(
        powerPointFile([
          { title: "Holy Holy - Verse 1", body: "Holy holy\nLord God" },
          { title: "Holy Holy - Chorus", body: "Sing aloud\nSing again" },
        ]),
      ),
    );
    expect(others).toHaveLength(0);
    expect(plan.manuscript.title).toBe("Holy Holy");
    expect(plan.manuscript.slides.map((slide) => slide.label)).toEqual([
      "Verse 1",
      "Chorus",
    ]);
  });

  it("starts a manuscript at each cover slide", async () => {
    const plans = planFor(
      await readPowerPoint(
        powerPointFile([
          { cover: "Way Maker" },
          { body: "You are here\nmoving" },
          { body: "Miracle worker\nPromise keeper" },
          { cover: "Holy Holy" },
          { body: "Holy holy\nLord God" },
          { body: "Early in the morning\nour song" },
        ]),
      ),
    );
    expect(plans.map((plan) => plan.manuscript.title)).toEqual([
      "Way Maker",
      "Holy Holy",
    ]);
  });

  it("uses named sections when nothing else marks the songs", async () => {
    const plans = planFor(
      await readPowerPoint(
        powerPointFile(
          [
            { body: "You are here\nmoving" },
            { body: "Miracle worker\nPromise keeper" },
            { body: "Holy holy\nLord God" },
          ],
          [
            { name: "Way Maker", slides: [0, 1] },
            { name: "Holy Holy", slides: [2] },
          ],
        ),
      ),
    );
    expect(plans.map((plan) => plan.manuscript.title)).toEqual([
      "Way Maker",
      "Holy Holy",
    ]);
  });

  it("keeps each slide's own picture and puts a picture slide behind the words after it", async () => {
    const document = await readPowerPoint(
      powerPointFile([
        { body: "Verse one words\nmore words", background: 1 },
        { body: "Chorus words\nsing along", background: 2 },
        { picture: 3 },
        { body: "Verse two words\nother words" },
        { body: "Chorus words\nsing along", background: 4 },
      ]),
    );
    const [plan] = planFor(document);
    const [one, two, three, four] = [...document.pictures.keys()];
    expect(
      plan.manuscript.slides.map((slide) => [
        slide.lines.length,
        plan.slidePictures.get(slide.id),
      ]),
    ).toEqual([
      [2, one],
      [2, two],
      [2, three],
      [2, four],
    ]);
  });

  it("keeps the picture of a title slide with the title", async () => {
    const document = await readPowerPoint(
      powerPointFile([
        { cover: "Way Maker", background: 1 },
        { title: "Way Maker", body: "You are here\nmoving", background: 2 },
        { title: "Way Maker", body: "Miracle worker\nPromise keeper" },
        { picture: 3 },
      ]),
    );
    const [plan] = planFor(document);
    expect(plan.manuscript.slides.map((slide) => slide.lines[0])).toEqual([
      "Way Maker",
      "You are here",
      "Miracle worker",
    ]);
    expect(
      plan.manuscript.slides.map((slide) => plan.slidePictures.get(slide.id)),
    ).toEqual([...document.pictures.keys()]);
  });

  it("puts a closing picture slide behind the last words without one", async () => {
    const document = await readPowerPoint(
      powerPointFile([
        { body: "Verse one words\nmore words", background: 1 },
        { body: "Verse two words\nother words" },
        { picture: 2 },
      ]),
    );
    const [plan] = planFor(document);
    expect(
      plan.manuscript.slides.map((slide) => plan.slidePictures.get(slide.id)),
    ).toEqual([...document.pictures.keys()]);
  });

  it("reads a hymn deck with small titles on every slide and picture slides between verses", async () => {
    const verse = (title: string, part: string, body: string) => ({
      texts: [title, part, body],
    });
    const document = await readPowerPoint(
      powerPointFile(
        [
          { title: "Hymns", body: "Twenty hymns for Sunday", picture: 1 },
          { title: "Holy Holy", body: "HYMN 01" },
          verse("HOLY HOLY", "Verse 1", "Holy holy\nLord God"),
          { picture: 2 },
          verse("HOLY HOLY", "Verse 2", "All the saints\nadore Thee"),
          verse("HOLY HOLY", "Verse 2 (cont.)", "Casting down\ntheir crowns"),
          { picture: 3 },
          verse("HOLY HOLY", "Verse 3", "Though the darkness\nhide Thee"),
          {
            body: "Rock of Ages, cleft / Let me hide / Let the water / Make me pure. Not the labors / Can fulfill",
          },
          { title: "Way Makr", body: "HYMN 03" },
          verse("WAY MAKER", "Stanza One", "You are here\nmoving"),
          { picture: 4 },
          verse("WAY MAKER", "Chorus", "Miracle worker\nPromise keeper"),
        ],
        [
          { name: "Cover", slides: [0] },
          { name: "01 Holy Holy", slides: [1, 2, 3, 4, 5, 6, 7] },
          { name: "02 Rock of Ages", slides: [8] },
          { name: "03 Way Maker", slides: [9, 10, 11, 12] },
        ],
      ),
    );
    const plans = planFor(document);
    const pictures = [...document.pictures.keys()];
    expect(
      plans.map(({ manuscript, sharedPicture, slidePictures }) => [
        manuscript.title,
        sharedPicture && pictures.indexOf(sharedPicture),
        manuscript.slides.map((slide) => [
          slide.label,
          slide.lines.length,
          pictures.indexOf(slidePictures.get(slide.id) ?? ""),
        ]),
      ]),
    ).toEqual([
      [
        "Holy Holy",
        null,
        [
          ["Verse 1", 2, -1],
          ["Verse 2 · 1/2", 2, 1],
          ["Verse 2 · 2/2", 2, -1],
          ["Verse 3", 2, 2],
        ],
      ],
      [
        "Rock of Ages",
        null,
        [
          ["Verse 1", 4, -1],
          ["Verse 2", 2, -1],
        ],
      ],
      [
        "Way Maker",
        3,
        [
          ["Verse 1", 2, -1],
          ["Chorus", 2, -1],
        ],
      ],
    ]);
  });

  it("shares one picture that is repeated on every slide", async () => {
    const [plan] = planFor(
      await readPowerPoint(
        powerPointFile([
          { body: "Verse one\nmore", background: 1 },
          { body: "Verse two\nmore", background: 1 },
        ]),
      ),
    );
    expect(plan.sharedPicture).not.toBeNull();
    expect(plan.slidePictures.size).toBe(0);
  });

  it("makes picture slides from a deck without words", async () => {
    const [plan] = planFor(
      await readPowerPoint(powerPointFile([{ picture: 1 }, { picture: 2 }])),
    );
    expect(plan.manuscript.title).toBe("Sunday songs");
    expect(plan.manuscript.slides.map((slide) => slide.lines)).toEqual([
      [],
      [],
    ]);
  });
});
