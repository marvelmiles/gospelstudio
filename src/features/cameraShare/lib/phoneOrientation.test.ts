import { describe, expect, it } from "vitest";
import { isHeldSideways } from "./phoneOrientation";

describe("phone held sideways", () => {
  it("knows a phone stood on its long edge", () => {
    expect(isHeldSideways(5, 88)).toBe(true);
    expect(isHeldSideways(-10, -80)).toBe(true);
  });

  it("does not count a phone held upright or lying flat", () => {
    expect(isHeldSideways(85, 3)).toBe(false);
    expect(isHeldSideways(2, 4)).toBe(false);
    expect(isHeldSideways(60, 75)).toBe(false);
  });

  it("does not guess without readings", () => {
    expect(isHeldSideways(null, null)).toBe(false);
  });
});
