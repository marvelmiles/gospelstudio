import { describe, expect, it, vi } from "vitest";
import { createLayer } from "./layerDefaults";
import {
  itemMenuItems,
  sceneItemMenuItems,
  type ItemOpeners,
} from "./itemEditing";

const openersFor = (): ItemOpeners => ({
  openEditor: vi.fn(),
  openPip: vi.fn(),
  openSlides: vi.fn(),
  editText: vi.fn(),
});

const labels = (items: { label?: string }[]) => items.map((item) => item.label);

describe("an item's own menu", () => {
  it("offers Edit text only for items with words", () => {
    const openers = openersFor();
    const camera = createLayer("camera");
    const image = createLayer("image", { mediaId: "picture" });
    const words = createLayer("text");

    expect(labels(itemMenuItems(camera, openers))).toEqual([]);
    expect(labels(itemMenuItems(image, openers))).toEqual(["Open editor"]);
    expect(labels(itemMenuItems(words, openers))).toEqual(["Edit text"]);

    itemMenuItems(words, openers)[0].onClick?.();
    expect(openers.editText).toHaveBeenCalledWith(words.id);
  });

  it("offers Edit text for a passage or manuscript, after Show slides", () => {
    const openers = openersFor();
    const sermon = createLayer("manuscript", { manuscriptId: "m1" });
    const items = itemMenuItems(sermon, openers);
    expect(labels(items)).toEqual([
      "Show slides",
      "Edit text",
      "Open editor",
      "Open PiP",
    ]);

    items[1].onClick?.();
    expect(openers.editText).toHaveBeenCalledWith(sermon.id);
  });

  it("has no Edit text for a passage that has nothing chosen yet", () => {
    expect(labels(itemMenuItems(createLayer("bible"), openersFor()))).toEqual(
      [],
    );
  });
});

describe("a scene's menu", () => {
  it("offers a single item's Edit text directly", () => {
    const words = createLayer("text");
    const camera = createLayer("camera");
    expect(labels(sceneItemMenuItems([words, camera], openersFor()))).toEqual([
      "Edit text",
    ]);
    expect(sceneItemMenuItems([camera], openersFor())).toEqual([]);
  });

  it("lists several items with words by name under Edit text, after Show slides", () => {
    const openers = openersFor();
    const prepare = vi.fn();
    const sermon = createLayer("manuscript", {
      manuscriptId: "m1",
      name: "Sermon",
    });
    const words = createLayer("text", { name: "Welcome" });
    const camera = createLayer("camera", { name: "Pulpit" });
    const items = sceneItemMenuItems([sermon, words, camera], openers, prepare);

    expect(labels(items)).toEqual(["Show slides", "Edit text"]);
    const submenu = items[1].items ?? [];
    expect(labels(submenu)).toEqual(["Sermon", "Welcome"]);

    submenu[0].onClick?.();
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(openers.editText).toHaveBeenCalledWith(sermon.id);
  });

  it("names Show slides when a scene has two passages or manuscripts", () => {
    const first = createLayer("bible", { passageId: "p1", name: "John 3" });
    const second = createLayer("bible", { passageId: "p2", name: "Psalm 23" });
    expect(labels(sceneItemMenuItems([first, second], openersFor()))).toEqual([
      "Show slides: John 3",
      "Show slides: Psalm 23",
      "Edit text",
    ]);
  });
});
