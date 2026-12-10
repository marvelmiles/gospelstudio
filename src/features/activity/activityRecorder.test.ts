import { describe, expect, it } from "vitest";
import {
  MAX_REPORTED_EVENTS,
  MAX_REPORTED_MINUTES,
  type ActivityReport,
} from "@/contracts/activityContract";
import { createActivityRecorder } from "./activityRecorder";

const setup = ({ optedOut = false, failing = false } = {}) => {
  const sent: ActivityReport[] = [];
  const state = { optedOut, failing };
  const recorder = createActivityRecorder({
    send: async (report) => {
      if (state.failing) throw new Error("offline");
      sent.push(report);
    },
    deviceKind: () => "desktop",
    isOptedOut: () => state.optedOut,
    now: () => new Date("2026-12-10T10:00:00.000Z"),
  });
  return { recorder, sent, state };
};

describe("activity recorder", () => {
  it("reports minutes by area and tracked events, then starts over", async () => {
    const { recorder, sent } = setup();
    recorder.recordMinute("studio");
    recorder.recordMinute("studio");
    recorder.recordMinute("bible");
    recorder.recordEvent("Bible Opened", "bible");
    await recorder.flush();
    await recorder.flush();
    expect(sent).toEqual([
      {
        deviceKind: "desktop",
        minutes: { studio: 2, bible: 1 },
        events: [
          {
            name: "Bible Opened",
            feature: "bible",
            at: "2026-12-10T10:00:00.000Z",
          },
        ],
      },
    ]);
    expect(recorder.minutesSinceFlush()).toBe(0);
  });

  it("sends a heartbeat when asked even with nothing queued", async () => {
    const { recorder, sent } = setup();
    await recorder.flush({ heartbeat: true });
    expect(sent).toEqual([{ deviceKind: "desktop", minutes: {}, events: [] }]);
  });

  it("sends only a bare heartbeat while analytics is turned off", async () => {
    const { recorder, sent } = setup({ optedOut: true });
    recorder.recordMinute("studio");
    recorder.recordEvent("Studio Opened", "studio");
    expect(recorder.minutesSinceFlush()).toBe(1);
    await recorder.flush();
    expect(sent).toEqual([{ deviceKind: "desktop", minutes: {}, events: [] }]);
  });

  it("keeps activity after a failed send and stays within the report limits", async () => {
    const { recorder, sent, state } = setup({ failing: true });
    for (let minute = 0; minute < MAX_REPORTED_MINUTES; minute += 1)
      recorder.recordMinute("bible");
    await recorder.flush();
    for (let minute = 0; minute < 5; minute += 1)
      recorder.recordMinute("studio");
    for (let index = 0; index < MAX_REPORTED_EVENTS + 10; index += 1)
      recorder.recordEvent("Manuscript Edited", "manuscripts");
    await recorder.flush();
    state.failing = false;
    await recorder.flush();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.minutes).toEqual({
      studio: 5,
      bible: MAX_REPORTED_MINUTES - 5,
    });
    expect(sent[0]?.events).toHaveLength(MAX_REPORTED_EVENTS);
  });
});
