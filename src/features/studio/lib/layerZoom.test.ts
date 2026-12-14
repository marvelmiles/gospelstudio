import { describe, expect, it } from "vitest";
import { steppedZoom, zoomRangeOf, zoomStepOfKey } from "./layerZoom";

const words = zoomRangeOf({ type: "bible" });
const picture = zoomRangeOf({ type: "video" });

describe("zooming an item", () => {
  it("steps by ten and stops at the ends of its range", () => {
    if (!words || !picture) throw new Error("These items can be zoomed");

    expect(steppedZoom(100, "in", words)).toBe(110);
    expect(steppedZoom(115, "out", words)).toBe(110);
    expect(steppedZoom(300, "in", words)).toBe(300);
    expect(steppedZoom(50, "out", words)).toBe(50);
    expect(steppedZoom(100, "out", picture)).toBe(100);
    expect(steppedZoom(240, "reset", words)).toBe(100);
  });

  it("answers the same keys as a presentation", () => {
    expect(["+", "=", "-", "_", "0"].map(zoomStepOfKey)).toEqual([
      "in",
      "in",
      "out",
      "out",
      "reset",
    ]);
    expect(zoomStepOfKey("z")).toBeNull();
  });

  it("leaves out items with nothing to zoom", () => {
    expect(zoomRangeOf({ type: "shape" })).toBeNull();
  });
});
