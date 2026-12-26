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

  it("shows an upright view whole, with its empty sides filled", () => {
    const framing = frameCamera(0.5, WIDE, "cover");

    expect(framing.boxStyle).toEqual({
      width: "min(100cqw, 50cqh)",
      aspectRatio: 0.5,
    });
    expect(framing.pictureFit).toBe("cover");
    expect(framing.hasBackdrop).toBe(true);
  });

  it("shows a view wider than the screen whole", () => {
    expect(frameCamera(2, WIDE, "cover").boxStyle.width).toBe(
      "min(100cqw, 200cqh)",
    );
  });

  it("leaves the edges alone when the operator chose Fit", () => {
    expect(frameCamera(0.5, WIDE, "contain").hasBackdrop).toBe(false);
  });

  it("stretches the picture when the operator chose Stretch", () => {
    expect(frameCamera(0.5, WIDE, "fill").pictureFit).toBe("fill");
  });
});
