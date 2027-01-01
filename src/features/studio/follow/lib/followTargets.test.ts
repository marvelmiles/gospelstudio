import { describe, expect, it } from "vitest";
import { createLayer } from "../../lib/layerDefaults";
import {
  activeFollowTarget,
  followTargets,
  nextFollowTarget,
  slideKeysTarget,
} from "./followTargets";

const NOTHING_CHOSEN = { selectedLayerId: null, chosenLayerId: null };

describe("what the follow bar can change", () => {
  const camera = createLayer("camera");
  const sermon = createLayer("manuscript", { name: "Sermon" });
  const verse = createLayer("bible", { name: "John 3:16" });
  const layers = [camera, sermon, verse];

  it("offers passages first, then manuscripts, and nothing else", () => {
    expect(followTargets(layers).map(({ label }) => label)).toEqual([
      "Passage",
      "Manuscript",
    ]);
    expect(followTargets([camera])).toEqual([]);
  });

  it("leaves out hidden items, and has nothing to offer when all are hidden", () => {
    const hiddenSermon = { ...sermon, visible: false };
    const hiddenVerse = { ...verse, visible: false };
    const targets = followTargets([camera, hiddenSermon, verse]);

    expect(targets.map(({ layer }) => layer.id)).toEqual([verse.id]);
    expect(followTargets([camera, hiddenSermon, hiddenVerse])).toEqual([]);
    expect(
      activeFollowTarget([hiddenSermon], followTargets([hiddenSermon]), {
        ...NOTHING_CHOSEN,
        selectedLayerId: hiddenSermon.id,
      }),
    ).toBeNull();
  });

  it("uses names when a scene holds two of a kind", () => {
    const second = createLayer("bible", { name: "Psalm 23" });
    expect(followTargets([verse, second]).map(({ label }) => label)).toEqual([
      "John 3:16",
      "Psalm 23",
    ]);
  });

  it("offers a group of clones once and finds it from any of them", () => {
    const original = { ...verse, linkId: "group" };
    const clone = createLayer("bible", { linkId: "group" });
    const linked = [original, clone];
    const targets = followTargets(linked);

    expect(targets).toHaveLength(1);
    expect(
      activeFollowTarget(linked, targets, {
        ...NOTHING_CHOSEN,
        selectedLayerId: clone.id,
      })?.layer.id,
    ).toBe(original.id);
  });

  it("follows the selected item, then the one chosen last", () => {
    const targets = followTargets(layers);
    const activeId = (choice: Partial<typeof NOTHING_CHOSEN> | object) =>
      activeFollowTarget(layers, targets, { ...NOTHING_CHOSEN, ...choice })
        ?.layer.id;

    expect(activeId({})).toBe(verse.id);
    expect(activeId({ chosenLayerId: sermon.id })).toBe(sermon.id);
    expect(
      activeId({ chosenLayerId: sermon.id, selectedLayerId: verse.id }),
    ).toBe(verse.id);
    expect(activeId({ selectedLayerId: camera.id })).toBe(verse.id);
  });

  it("goes round the targets and back to the first", () => {
    const targets = followTargets([sermon, verse]);
    const active = activeFollowTarget([sermon, verse], targets, NOTHING_CHOSEN);

    expect(active?.layer.id).toBe(verse.id);
    const next = active && nextFollowTarget(targets, active);
    expect(next?.layer.id).toBe(sermon.id);
    expect(next && nextFollowTarget(targets, next).layer.id).toBe(verse.id);
  });
});

describe("the item the slide keys move", () => {
  const camera = createLayer("camera");
  const sermon = createLayer("manuscript", { name: "Sermon" });
  const verse = createLayer("bible", { name: "John 3:16" });
  const layers = [camera, sermon, verse];
  const targetId = (
    choice: Partial<Parameters<typeof slideKeysTarget>[1]>,
    among = layers,
  ) =>
    slideKeysTarget(among, {
      ...NOTHING_CHOSEN,
      listedLayerId: null,
      ...choice,
    })?.id;

  it("is the one whose slides are listed, whatever is selected", () => {
    for (const selectedLayerId of [null, camera.id, verse.id])
      expect(targetId({ selectedLayerId, listedLayerId: sermon.id })).toBe(
        sermon.id,
      );
  });

  it("is the selected passage or manuscript", () => {
    expect(
      targetId({ selectedLayerId: sermon.id, chosenLayerId: verse.id }),
    ).toBe(sermon.id);
  });

  it("is nothing while another kind of item is selected", () => {
    expect(targetId({ selectedLayerId: camera.id })).toBeUndefined();
  });

  it("is the followed item with nothing selected", () => {
    expect(targetId({ chosenLayerId: sermon.id })).toBe(sermon.id);
    expect(targetId({})).toBe(verse.id);
  });

  it("ignores a selection left over from another scene", () => {
    expect(targetId({ selectedLayerId: "gone" })).toBe(verse.id);
  });

  it("is nothing in a scene without a visible passage or manuscript", () => {
    expect(targetId({}, [camera])).toBeUndefined();
    expect(targetId({}, [{ ...sermon, visible: false }])).toBeUndefined();
  });
});
