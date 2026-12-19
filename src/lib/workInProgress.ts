import { create } from "zustand";

/* Every tab and projector window that is busy holds this lock, so any of them can ask about the others. The browser frees it when a tab closes or crashes. */
export const WORK_LOCK = "gospelstudio:work-in-progress";

interface WorkState {
  activeCount: number;
}

const useWorkStore = create<WorkState>()(() => ({ activeCount: 0 }));

const changeActiveCount = (change: number): void =>
  useWorkStore.setState(({ activeCount }) => ({
    activeCount: activeCount + change,
  }));

/* Missing in old browsers and on pages opened without https. */
const lockManager = (): LockManager | null =>
  (navigator as Partial<Navigator>).locks ?? null;

const holdLock = async (finished: Promise<void>): Promise<void> => {
  try {
    await lockManager()?.request(WORK_LOCK, { mode: "shared" }, () => finished);
  } catch {}
};

/** Marks something a page reload would interrupt. Call the returned function when it is over. */
export const holdWork = (): (() => void) => {
  let finish = () => {};
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let isHeld = true;
  changeActiveCount(1);
  void holdLock(finished);
  return () => {
    if (!isHeld) return;
    isHeld = false;
    finish();
    changeActiveCount(-1);
  };
};

export const duringWork = async <T>(task: () => Promise<T>): Promise<T> => {
  const release = holdWork();
  try {
    return await task();
  } finally {
    release();
  }
};

export const useIsWorkInProgress = (): boolean =>
  useWorkStore((state) => state.activeCount > 0);

/** Resolves once nothing in this tab would be interrupted. */
export const whenWorkIsDone = (): Promise<void> =>
  new Promise((resolve) => {
    if (useWorkStore.getState().activeCount === 0) return resolve();
    const stopListening = useWorkStore.subscribe(({ activeCount }) => {
      if (activeCount > 0) return;
      stopListening();
      resolve();
    });
  });

/** Looks at this tab, every other open tab and the projector windows. */
export const isWorkInProgressAnywhere = async (): Promise<boolean> => {
  if (useWorkStore.getState().activeCount > 0) return true;
  try {
    const locks = await lockManager()?.query();
    return locks?.held?.some(({ name }) => name === WORK_LOCK) ?? false;
  } catch {
    return false;
  }
};
