import { describe, expect, it } from "vitest";
import type { ScripturePassage } from "../../../types";
import { createLayer } from "./layerDefaults";
import { holdLibraryWords, shownLayerOf } from "./liveWords";

const passage = (words: string, updatedAt = "2026-12-01") =>
  ({
    id: "mark-5-4",
    slides: [{ id: "s1", lines: [words] }],
    updatedAt,
  }) as unknown as ScripturePassage;

const library = (doc: ScripturePassage) => ({
  manuscripts: [],
  scriptures: [doc],
});

const live = createLayer("bible", { passageId: "mark-5-4" });

describe("live words", () => {
  it("keeps the old words on a live item when its library passage changes", () => {
    const before = passage("bound with fetters");
    const after = passage("bound with chains");
    const [held] = holdLibraryWords([live], library(before), library(after));
    expect(held).toMatchObject({ passage: before });
  });

  it("leaves items alone when nothing they show changed", () => {
    const doc = passage("bound with fetters");
    const layers = [live];
    expect(holdLibraryWords(layers, library(doc), library(doc))).toBe(layers);
  });

  it("leaves an item that has its own copy alone", () => {
    const own = { ...live, passage: passage("its own words") };
    const layers = [own];
    expect(
      holdLibraryWords(
        layers,
        library(passage("fetters")),
        library(passage("chains")),
      ),
    ).toBe(layers);
  });

  it("shows the same words whether held or followed, whenever they were saved", () => {
    const held = { ...live, passage: passage("fetters", "2026-12-01") };
    const following = shownLayerOf(
      live,
      library(passage("fetters", "2026-12-23")),
    );
    expect(shownLayerOf(held, library(passage("chains")))).toEqual(following);
  });
});
