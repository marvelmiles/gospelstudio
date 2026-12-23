import { describe, expect, it } from "vitest";
import { CENTRED, isSameView, pannedBy } from "./stageView";

describe("stage view", () => {
  it("moves the content by a share of the screen", () => {
    expect(pannedBy(CENTRED, 0.25, -0.1)).toEqual({ x: 0.25, y: -0.1 });
  });

  it("never moves the content more than a whole screen away", () => {
    expect(pannedBy({ x: 0.9, y: -0.9 }, 0.5, -0.5)).toEqual({ x: 1, y: -1 });
  });

  it("compares zoom and position", () => {
    const view = { zoom: 1.2, pan: { x: 0.1, y: 0 } };
    expect(isSameView(view, { zoom: 1.2, pan: { x: 0.1, y: 0 } })).toBe(true);
    expect(isSameView(view, { zoom: 1.3, pan: { x: 0.1, y: 0 } })).toBe(false);
    expect(isSameView(view, { zoom: 1.2, pan: CENTRED })).toBe(false);
  });
});
