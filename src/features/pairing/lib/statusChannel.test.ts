import { describe, expect, it } from "vitest";
import { parseStatusMessage } from "./statusChannel";

describe("status messages", () => {
  it("reads the shape of the sharing device's view", () => {
    const message = { type: "viewAspect", aspect: 0.46 };

    expect(parseStatusMessage(JSON.stringify(message))).toEqual(message);
  });

  it("ignores a view that has no usable shape", () => {
    for (const aspect of [0, -1, null, "wide"])
      expect(
        parseStatusMessage(JSON.stringify({ type: "viewAspect", aspect })),
      ).toBeNull();
  });
});
