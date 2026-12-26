import { afterEach, describe, expect, it, vi } from "vitest";
import { videoCapture } from "./videoQuality";

afterEach(() => vi.unstubAllGlobals());

const captureHeightOn = (device: object) => {
  vi.stubGlobal("navigator", device);
  return videoCapture().height;
};

describe("camera capture size", () => {
  it("asks an iPhone for full HD, whatever core count Safari reports", () => {
    expect(captureHeightOn({ hardwareConcurrency: 2 })).toMatchObject({
      ideal: 1080,
    });
  });

  it("keeps older phones at 720p", () => {
    for (const device of [
      { deviceMemory: 2, hardwareConcurrency: 8 },
      { deviceMemory: 4, hardwareConcurrency: 2 },
    ])
      expect(captureHeightOn(device)).toMatchObject({ ideal: 720 });
  });
});
