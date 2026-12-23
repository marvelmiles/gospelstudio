import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("virtual:pwa-register", () => ({ registerSW: () => async () => {} }));

const { remindAboutUpdateLater, useAppUpdateStore } =
  await import("./appUpdate");

const MINUTE_MS = 60 * 1000;

const isOpen = () => useAppUpdateStore.getState().isNoticeOpen;

describe("Later on the update notice", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    useAppUpdateStore.setState({
      isNoticeOpen: true,
      laterCount: 0,
      isUpdating: false,
      blockedBy: ["a recording"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("closes the notice and brings it back after 5, 15 and 30 minutes", () => {
    for (const minutes of [5, 15, 30]) {
      expect(remindAboutUpdateLater()).toBe("reminding");
      expect(isOpen()).toBe(false);
      vi.advanceTimersByTime(minutes * MINUTE_MS - 1);
      expect(isOpen()).toBe(false);
      vi.advanceTimersByTime(1);
      expect(isOpen()).toBe(true);
    }
  });

  it("stops reminding after the third reminder", () => {
    remindAboutUpdateLater();
    remindAboutUpdateLater();
    remindAboutUpdateLater();
    expect(remindAboutUpdateLater()).toBe("no-more-reminders");
    vi.advanceTimersByTime(24 * 60 * MINUTE_MS);
    expect(isOpen()).toBe(false);
  });

  it("forgets what blocked the update", () => {
    remindAboutUpdateLater();
    expect(useAppUpdateStore.getState().blockedBy).toEqual([]);
  });
});
