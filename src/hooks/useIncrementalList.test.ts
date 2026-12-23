import { describe, expect, it } from "vitest";
import { pagesReaching } from "./useIncrementalList";

describe("keeping one item of a paged list drawn", () => {
  it("draws whole pages up to and including that item", () => {
    expect(pagesReaching(-1, 24)).toBe(0);
    expect(pagesReaching(0, 24)).toBe(24);
    expect(pagesReaching(23, 24)).toBe(24);
    expect(pagesReaching(24, 24)).toBe(48);
  });
});
