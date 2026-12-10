import {
  MAX_REPORTED_EVENTS,
  MAX_REPORTED_MINUTES,
  type ActivityEvent,
  type ActivityReport,
  type AppArea,
  type DeviceKind,
} from "@/contracts/activityContract";

export interface ActivityRecorderDependencies {
  send: (report: ActivityReport, keepalive: boolean) => Promise<void>;
  deviceKind: () => DeviceKind;
  isOptedOut: () => boolean;
  now: () => Date;
}

export interface FlushOptions {
  keepalive?: boolean;
  /* Sends even with nothing queued, so the account shows as seen. */
  heartbeat?: boolean;
}

export interface ActivityRecorder {
  recordMinute: (area: AppArea) => void;
  recordEvent: (name: string, feature: string) => void;
  flush: (options?: FlushOptions) => Promise<void>;
  queuedEventCount: () => number;
  minutesSinceFlush: () => number;
}

type AreaMinutes = Partial<Record<AppArea, number>>;

/* A report holds at most MAX_REPORTED_MINUTES, so when minutes pile up while sends fail, the newest are kept. */
const mergeMinutes = (older: AreaMinutes, newer: AreaMinutes): AreaMinutes => {
  const merged: AreaMinutes = {};
  let room = MAX_REPORTED_MINUTES;
  for (const source of [newer, older]) {
    for (const [area, count] of Object.entries(source) as [AppArea, number][]) {
      const kept = Math.min(count, room);
      if (kept <= 0) continue;
      merged[area] = (merged[area] ?? 0) + kept;
      room -= kept;
    }
  }
  return merged;
};

const keepLatestEvents = (events: ActivityEvent[]): ActivityEvent[] =>
  events.slice(-MAX_REPORTED_EVENTS);

/* Collects what this device does between reports. With analytics turned off, only a bare heartbeat is sent: no areas, no events. */
export const createActivityRecorder = ({
  send,
  deviceKind,
  isOptedOut,
  now,
}: ActivityRecorderDependencies): ActivityRecorder => {
  let visibleMinutes = 0;
  let minutes: AreaMinutes = {};
  let events: ActivityEvent[] = [];
  let sending: Promise<void> = Promise.resolve();

  const recordMinute = (area: AppArea): void => {
    visibleMinutes += 1;
    if (!isOptedOut()) minutes = mergeMinutes(minutes, { [area]: 1 });
  };

  const recordEvent = (name: string, feature: string): void => {
    if (isOptedOut()) return;
    events = keepLatestEvents([
      ...events,
      { name, feature, at: now().toISOString() },
    ]);
  };

  const sendQueued = async ({
    keepalive = false,
    heartbeat = false,
  }: FlushOptions): Promise<void> => {
    const optedOut = isOptedOut();
    const sentMinutes = optedOut ? {} : minutes;
    const sentEvents = optedOut ? [] : events;
    const sentVisibleMinutes = visibleMinutes;
    if (!heartbeat && sentVisibleMinutes === 0 && sentEvents.length === 0)
      return;
    visibleMinutes = 0;
    minutes = {};
    events = [];
    try {
      await send(
        { deviceKind: deviceKind(), minutes: sentMinutes, events: sentEvents },
        keepalive,
      );
    } catch {
      visibleMinutes += sentVisibleMinutes;
      minutes = mergeMinutes(sentMinutes, minutes);
      events = keepLatestEvents([...sentEvents, ...events]);
    }
  };

  const flush = (options: FlushOptions = {}): Promise<void> => {
    sending = sending.then(() => sendQueued(options));
    return sending;
  };

  return {
    recordMinute,
    recordEvent,
    flush,
    queuedEventCount: () => events.length,
    minutesSinceFlush: () => visibleMinutes,
  };
};
