import { describe, expect, it } from "vitest";
import {
  REMINDER_DELAYS_MS,
  isLastReminder,
  listWork,
  reminderDelayAfter,
} from "./updateReminders";

const MINUTE_MS = 60 * 1000;

describe("update reminders", () => {
  it("reminds three times, waiting longer each time", () => {
    expect(reminderDelayAfter(1)).toBe(5 * MINUTE_MS);
    expect(reminderDelayAfter(2)).toBe(15 * MINUTE_MS);
    expect(reminderDelayAfter(3)).toBe(30 * MINUTE_MS);
    expect(REMINDER_DELAYS_MS).toHaveLength(3);
  });

  it("stops after the last reminder", () => {
    expect(reminderDelayAfter(4)).toBeNull();
    expect(reminderDelayAfter(0)).toBeNull();
  });

  it("knows when the notice on screen is the last reminder", () => {
    expect(isLastReminder(0)).toBe(false);
    expect(isLastReminder(2)).toBe(false);
    expect(isLastReminder(3)).toBe(true);
  });
});

describe("listing work in progress", () => {
  it("reads naturally for one, two or more", () => {
    expect(listWork([])).toBe("");
    expect(listWork(["a recording"])).toBe("a recording");
    expect(listWork(["a recording", "unsaved changes"])).toBe(
      "a recording and unsaved changes",
    );
    expect(listWork(["a", "b", "c"])).toBe("a, b and c");
  });
});
