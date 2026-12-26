import { describe, expect, it, vi } from "vitest";
import { applyOpticalZoom } from "./cameraZoom";

const CAPTURE: MediaTrackConstraints = {
  width: { min: 1280, ideal: 1920 },
  height: { min: 720, ideal: 1080 },
};

const trackWith = (
  applyConstraints: (constraints: MediaTrackConstraints) => Promise<void>,
): MediaStreamTrack =>
  ({
    getConstraints: () => CAPTURE,
    applyConstraints,
  }) as unknown as MediaStreamTrack;

describe("optical zoom", () => {
  it("asks for the capture size again, so zooming never lowers it", async () => {
    const apply = vi.fn(async (_constraints: MediaTrackConstraints) => {});
    await applyOpticalZoom(trackWith(apply), 0.5);

    expect(apply.mock.calls).toEqual([
      [{ ...CAPTURE, advanced: [{ zoom: 0.5 }] }],
    ]);
  });

  it("sends the zoom alone where the browser refuses both together", async () => {
    const apply = vi.fn(async (constraints: MediaTrackConstraints) => {
      if (constraints.width) throw new Error("Mixing is not supported");
    });
    const track = trackWith(apply);
    await applyOpticalZoom(track, 2);
    await applyOpticalZoom(track, 3);

    expect(apply.mock.calls.map(([constraints]) => constraints)).toEqual([
      { ...CAPTURE, advanced: [{ zoom: 2 }] },
      { advanced: [{ zoom: 2 }] },
      { advanced: [{ zoom: 3 }] },
    ]);
  });

  it("skips to the newest zoom while the camera is still moving", async () => {
    const zooms: unknown[] = [];
    const track = trackWith(async (constraints) => {
      zooms.push(constraints.advanced?.[0]);
      await Promise.resolve();
    });
    await Promise.all([0.9, 0.7, 0.5].map((z) => applyOpticalZoom(track, z)));

    expect(zooms).toEqual([{ zoom: 0.9 }, { zoom: 0.5 }]);
  });
});
