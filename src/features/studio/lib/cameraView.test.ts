import { describe, expect, it } from "vitest";
import { frameCamera } from "./cameraView";

const WIDE = { width: 1920, height: 1080 };

describe("framing a shared camera", () => {
  it("keeps the layer's own fit for a camera that reports no view", () => {
    expect(frameCamera(null, WIDE, "contain")).toEqual({
      boxStyle: { width: "100%", height: "100%" },
      pictureFit: "contain",
      hasBackdrop: false,
    });
  });

  it("fills the layer when the device's view has the same shape", () => {
    const framing = frameCamera(343 / 193, WIDE, "cover");

    expect(framing.boxStyle).toEqual({ width: "100%", height: "100%" });
    expect(framing.hasBackdrop).toBe(false);
  });

  it("fills the layer edge to edge while the device is in full screen", () => {
    for (const aspect of [0.46, 2.15])
      expect(frameCamera(aspect, WIDE, "cover")).toEqual({
        boxStyle: { width: "100%", height: "100%" },
        pictureFit: "cover",
        hasBackdrop: false,
      });
  });

  it("shows the sharing card's view whole in a layer of another shape", () => {
    const framing = frameCamera(16 / 9, { width: 960, height: 1080 }, "cover");

    expect(framing.boxStyle.aspectRatio).toBe(16 / 9);
    expect(framing.hasBackdrop).toBe(true);
  });

  it("leaves the edges alone when the operator chose Fit", () => {
    const framing = frameCamera(0.5, WIDE, "contain");

    expect(framing.boxStyle).toEqual({
      width: "min(100cqw, 50cqh)",
      aspectRatio: 0.5,
    });
    expect(framing.hasBackdrop).toBe(false);
  });

  it("stretches the picture when the operator chose Stretch", () => {
    expect(frameCamera(0.5, WIDE, "fill").pictureFit).toBe("fill");
  });
});
