import { describe, expect, it } from "vitest";
import type { MediaItem } from "../../../types";
import { FULL_FRAME } from "./canvasCoordinates";
import { mediaFrame } from "./mediaFrame";

const item = (changes: Partial<MediaItem>): MediaItem => ({
  id: "item",
  kind: "image",
  name: "Item",
  size: 1,
  createdAt: "",
  updatedAt: "",
  ...changes,
});

describe("the box a new picture or video gets", () => {
  it("fills the screen with a widescreen video", () => {
    expect(
      mediaFrame(item({ kind: "video", width: 1280, height: 720 })),
    ).toEqual(FULL_FRAME);
  });

  it("fills the screen with a video whose size is not known", () => {
    expect(mediaFrame(item({ kind: "video" }))).toEqual(FULL_FRAME);
  });

  it("takes the shape of an upright picture, in the middle", () => {
    expect(mediaFrame(item({ width: 600, height: 1200 }))).toEqual({
      x: 758,
      y: 135,
      width: 405,
      height: 810,
    });
  });

  it("follows a picture turned on its side", () => {
    const turned = item({
      width: 600,
      height: 1200,
      image: { rotate: 90 } as MediaItem["image"],
    });
    const { width, height } = mediaFrame(turned);

    expect(width).toBe(height * 2);
  });
});
