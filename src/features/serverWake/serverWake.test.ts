import { describe, expect, it } from "vitest";
import {
  CHECK_INTERVAL_MS,
  WAKE_INTERVAL_MS,
  createServerWaker,
  type ServerName,
} from "./serverWake";

const API_URL = "https://api.example.com/healthz";
const RELAY_URL = "https://relay.example.com/healthz";
const START = 1_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const setUp = (wakes = new Map<ServerName, number>()) => {
  const state = {
    now: START,
    isOnline: true,
    isFailing: false,
    sent: [] as string[],
  };
  const check = createServerWaker({
    servers: [
      { name: "api", healthUrl: API_URL },
      { name: "relay", healthUrl: RELAY_URL },
    ],
    isOnline: () => state.isOnline,
    now: () => state.now,
    lastWakeOf: (name) => wakes.get(name) ?? 0,
    saveWake: (name, at) => wakes.set(name, at),
    send: async (url) => {
      state.sent.push(url);
      if (state.isFailing) throw new TypeError("Failed to fetch");
    },
  });
  const pass = async (durationMs: number) => {
    const end = state.now + durationMs;
    while (state.now < end) {
      state.now += CHECK_INTERVAL_MS;
      await check();
    }
  };
  return { state, check, pass };
};

describe("keeping the servers awake", () => {
  it("wakes both servers when the app opens, then once per interval", async () => {
    const { state, check, pass } = setUp();
    await check();
    expect(state.sent).toEqual([API_URL, RELAY_URL]);
    await pass(WAKE_INTERVAL_MS - CHECK_INTERVAL_MS);
    expect(state.sent).toHaveLength(2);
    await pass(CHECK_INTERVAL_MS);
    expect(state.sent).toHaveLength(4);
  });

  it("keeps going for as long as the app is open", async () => {
    const { state, check, pass } = setUp();
    await check();
    await pass(DAY_MS);
    expect(state.sent).toHaveLength((DAY_MS / WAKE_INTERVAL_MS + 1) * 2);
  });

  it("sends one request for all tabs of a browser", async () => {
    const wakes = new Map<ServerName, number>();
    const first = setUp(wakes);
    const second = setUp(wakes);
    await first.check();
    await second.check();
    expect(second.state.sent).toEqual([]);
  });

  it("does not hammer a server that fails", async () => {
    const { state, check, pass } = setUp();
    state.isFailing = true;
    await check();
    await pass(WAKE_INTERVAL_MS - CHECK_INTERVAL_MS);
    expect(state.sent).toHaveLength(2);
  });

  it("waits for the internet to come back", async () => {
    const { state, check } = setUp();
    state.isOnline = false;
    await check();
    expect(state.sent).toEqual([]);
    state.isOnline = true;
    await check();
    expect(state.sent).toHaveLength(2);
  });

  it("recovers when the device's clock is moved back", async () => {
    const { state, check } = setUp(
      new Map([
        ["api", START * 2],
        ["relay", START],
      ]),
    );
    await check();
    expect(state.sent).toEqual([API_URL]);
  });
});
