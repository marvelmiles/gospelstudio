import { describe, expect, it } from "vitest";
import { contentChoices } from "./layerContent";
import { createLayer } from "./layerDefaults";

const labelsOf = (layers: Parameters<typeof contentChoices>[0]) =>
  contentChoices(layers).map((choice) => choice.label);

describe("contentChoices", () => {
  it("offers to change what a scene shows, words first", () => {
    expect(
      labelsOf([
        createLayer("camera", { sourceId: "camera" }),
        createLayer("manuscript", { manuscriptId: "song" }),
        createLayer("bible", { passageId: "psalm" }),
      ]),
    ).toEqual(["Change passage", "Change manuscript", "Change camera"]);
  });

  it("offers to choose content for an item that has none yet", () => {
    expect(labelsOf([createLayer("bible"), createLayer("image")])).toEqual([
      "Choose passage",
      "Choose image",
    ]);
  });

  it("names the items when a scene holds several of one kind", () => {
    expect(
      labelsOf([
        createLayer("image", { name: "Logo", mediaId: "a" }),
        createLayer("image", { name: "Photo", mediaId: "b" }),
      ]),
    ).toEqual(["Change image: Logo", "Change image: Photo"]);
  });

  it("offers linked clones once", () => {
    const passage = createLayer("bible", { passageId: "a", linkId: "pair" });
    expect(labelsOf([passage, { ...passage, id: "clone" }])).toEqual([
      "Change passage",
    ]);
  });

  it("leaves out items without library content", () => {
    expect(labelsOf([createLayer("text"), createLayer("qr")])).toEqual([]);
  });
});
