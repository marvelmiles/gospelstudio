import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  WORK_LOCK,
  duringWork,
  holdWork,
  isWorkInProgressAnywhere,
  whenWorkIsDone,
} from "./workInProgress";

/* Stands in for the browser's locks, which every tab shares. */
const fakeLocks = () => {
  const held: { name: string }[] = [];
  return {
    held,
    request: async (
      name: string,
      _options: LockOptions,
      run: () => Promise<void>,
    ) => {
      const lock = { name };
      held.push(lock);
      await run();
      held.splice(held.indexOf(lock), 1);
    },
    query: async () => ({ held: [...held], pending: [] }),
  };
};

let locks: ReturnType<typeof fakeLocks>;

beforeEach(() => {
  locks = fakeLocks();
  vi.stubGlobal("navigator", { locks });
});

afterEach(() => vi.unstubAllGlobals());

describe("work in progress", () => {
  it("lasts until everything that was started is over", async () => {
    const releaseUpload = holdWork();
    const releaseRecording = holdWork();
    releaseUpload();
    releaseUpload();
    expect(await isWorkInProgressAnywhere()).toBe(true);
    releaseRecording();
    await vi.waitFor(async () =>
      expect(await isWorkInProgressAnywhere()).toBe(false),
    );
  });

  it("sees work in another tab and ignores other locks", async () => {
    locks.held.push({ name: "something-else" });
    expect(await isWorkInProgressAnywhere()).toBe(false);
    locks.held.push({ name: WORK_LOCK });
    expect(await isWorkInProgressAnywhere()).toBe(true);
  });

  it("waits for the last piece of work in this tab", async () => {
    const onDone = vi.fn();
    const releaseUpload = holdWork();
    const releaseRecording = holdWork();
    const waiting = whenWorkIsDone().then(onDone);
    releaseUpload();
    await Promise.resolve();
    expect(onDone).not.toHaveBeenCalled();
    releaseRecording();
    await waiting;
    expect(onDone).toHaveBeenCalledOnce();
    await whenWorkIsDone();
  });

  it("ends when a task fails", async () => {
    await expect(
      duringWork(async () => {
        expect(await isWorkInProgressAnywhere()).toBe(true);
        throw new Error("failed");
      }),
    ).rejects.toThrow("failed");
    await vi.waitFor(() => expect(locks.held).toEqual([]));
    expect(await isWorkInProgressAnywhere()).toBe(false);
  });

  it("still knows about its own tab when the browser has no locks", async () => {
    vi.stubGlobal("navigator", {});
    const release = holdWork();
    expect(await isWorkInProgressAnywhere()).toBe(true);
    release();
    expect(await isWorkInProgressAnywhere()).toBe(false);
  });
});
