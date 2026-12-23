import { describe, expect, it } from "vitest";
import { isTallPicture, shownCameraFit } from "./cameraFit";

const UPRIGHT_PHONE = 9 / 16;
const SIDEWAYS_PHONE = 16 / 9;

describe("how a camera picture fits its box", () => {
  it("shows a tall picture whole instead of cropping it to fill", () => {
    expect(shownCameraFit("cover", UPRIGHT_PHONE)).toBe("contain");
  });

  it("fills with a wide picture as chosen", () => {
    expect(shownCameraFit("cover", SIDEWAYS_PHONE)).toBe("cover");
    expect(shownCameraFit("cover", 4 / 3)).toBe("cover");
  });

  it("keeps Fit and Stretch, and fills until the picture arrives", () => {
    expect(shownCameraFit("contain", UPRIGHT_PHONE)).toBe("contain");
    expect(shownCameraFit("fill", UPRIGHT_PHONE)).toBe("fill");
    expect(shownCameraFit("cover", null)).toBe("cover");
  });

  it("counts only pictures taller than wide as tall", () => {
    expect(isTallPicture(UPRIGHT_PHONE)).toBe(true);
    expect(isTallPicture(1)).toBe(false);
    expect(isTallPicture(SIDEWAYS_PHONE)).toBe(false);
  });
});
