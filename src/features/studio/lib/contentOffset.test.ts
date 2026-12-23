import { describe, expect, it } from "vitest";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./canvasCoordinates";
import {
  NO_OFFSET,
  isCentred,
  movesWithContent,
  offsetBy,
  validOffset,
} from "./contentOffset";
import type { Layer } from "../types/layer";

describe("offsetBy", () => {
  it("adds the move to the offset so far", () => {
    expect(offsetBy({ x: 10, y: -4 }, 5.5, 4)).toEqual({ x: 15.5, y: 0 });
  });

  it("never moves the words further than one screen away", () => {
    expect(offsetBy(NO_OFFSET, 99_999, -99_999)).toEqual({
      x: CANVAS_WIDTH,
      y: -CANVAS_HEIGHT,
    });
  });
});

describe("isCentred", () => {
  it("is true only with no offset", () => {
    expect(isCentred(NO_OFFSET)).toBe(true);
    expect(isCentred({ x: 0, y: 1 })).toBe(false);
  });
});

describe("movesWithContent", () => {
  it("leaves backgrounds in place and moves everything else", () => {
    expect(movesWithContent({ type: "background" } as Layer)).toBe(false);
    expect(movesWithContent({ type: "bible" } as Layer)).toBe(true);
    expect(movesWithContent({ type: "camera" } as Layer)).toBe(true);
  });
});

describe("validOffset", () => {
  it("keeps a stored offset and drops anything else", () => {
    expect(validOffset({ x: 12, y: -3 })).toEqual({ x: 12, y: -3 });
    expect(validOffset({ x: "12", y: 0 })).toBeUndefined();
    expect(validOffset({ x: Number.NaN, y: 0 })).toBeUndefined();
    expect(validOffset(null)).toBeUndefined();
  });

  it("brings a far offset back within one screen", () => {
    expect(validOffset({ x: 1e9, y: 0 })).toEqual({ x: CANVAS_WIDTH, y: 0 });
  });
});
