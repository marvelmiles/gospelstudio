import { describe, expect, it } from "vitest";
import { createLayer } from "../../lib/layerDefaults";
import {
  activeFollowTarget,
  followTargets,
  nextFollowTarget,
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

  it("prefers an item people can see, and goes round the targets", () => {
    const hidden = { ...verse, visible: false };
    const targets = followTargets([sermon, hidden]);
    const active = activeFollowTarget(
      [sermon, hidden],
      targets,
      NOTHING_CHOSEN,
    );

    expect(active?.layer.id).toBe(sermon.id);
    expect(active && nextFollowTarget(targets, active).layer.id).toBe(verse.id);
  });
});
