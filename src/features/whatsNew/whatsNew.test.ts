import { describe, expect, it } from "vitest";
import { isScrolledToEnd, shouldShowWhatsNew } from "./whatsNew";

const returning = {
  releaseId: "2026-12-11",
  seenRelease: "2026-10-01",
  ready: true,
  onboarded: true,
  guideOpen: false,
};

describe("what's new", () => {
  it("shows a new release once to a returning user", () => {
    expect(shouldShowWhatsNew(returning)).toBe(true);
    expect(
      shouldShowWhatsNew({ ...returning, seenRelease: "2026-12-11" }),
    ).toBe(false);
    expect(shouldShowWhatsNew({ ...returning, seenRelease: null })).toBe(true);
  });

  it("waits for the app to load, and leaves new users to the welcome tour", () => {
    expect(shouldShowWhatsNew({ ...returning, ready: false })).toBe(false);
    expect(shouldShowWhatsNew({ ...returning, onboarded: false })).toBe(false);
    expect(shouldShowWhatsNew({ ...returning, guideOpen: true })).toBe(false);
  });

  it("counts the list as read at its end, or when it has nothing to scroll", () => {
    expect(
      isScrolledToEnd({ scrollTop: 0, clientHeight: 300, scrollHeight: 600 }),
    ).toBe(false);
    expect(
      isScrolledToEnd({ scrollTop: 296, clientHeight: 300, scrollHeight: 600 }),
    ).toBe(true);
    expect(
      isScrolledToEnd({ scrollTop: 0, clientHeight: 300, scrollHeight: 300 }),
    ).toBe(true);
  });
});
