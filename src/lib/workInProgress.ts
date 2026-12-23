import { create } from "zustand";

/* Every tab and projector window that is busy holds a lock named after this and what it is doing, so any of them can ask about the others. The browser frees it when a tab closes or crashes. */
export const WORK_LOCK = "gospelstudio:work-in-progress";

const LABEL_SEPARATOR = "|";

/** What a reload would interrupt, worded to follow "Finish or close". */
export type WorkLabel = string;

interface WorkState {
  /** One entry for each piece of work under way in this tab. */
  active: WorkLabel[];
}

const useWorkStore = create<WorkState>()(() => ({ active: [] }));

const lockName = (label: WorkLabel): string =>
  `${WORK_LOCK}${LABEL_SEPARATOR}${label}`;

const labelOfLock = (name: string | undefined): WorkLabel | null => {
  if (name === WORK_LOCK) return "";
  const prefix = `${WORK_LOCK}${LABEL_SEPARATOR}`;
  return name?.startsWith(prefix) ? name.slice(prefix.length) : null;
};

/* Missing in old browsers and on pages opened without https. */
const lockManager = (): LockManager | null =>
  (navigator as Partial<Navigator>).locks ?? null;

const holdLock = async (
  label: WorkLabel,
  finished: Promise<void>,
): Promise<void> => {
  try {
    await lockManager()?.request(
      lockName(label),
      { mode: "shared" },
      () => finished,
    );
  } catch {}
};

/** Marks something a page reload would interrupt. Call the returned function when it is over. */
export const holdWork = (label: WorkLabel): (() => void) => {
  let finish = () => {};
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let isHeld = true;
  useWorkStore.setState(({ active }) => ({ active: [...active, label] }));
  void holdLock(label, finished);
  return () => {
    if (!isHeld) return;
    isHeld = false;
    finish();
    useWorkStore.setState(({ active }) => {
      const index = active.indexOf(label);
      return { active: active.filter((_, at) => at !== index) };
    });
  };
};

export const duringWork = async <T>(
  label: WorkLabel,
  task: () => Promise<T>,
): Promise<T> => {
  const release = holdWork(label);
  try {
    return await task();
  } finally {
    release();
  }
};

/** Resolves once nothing in this tab would be interrupted. */
export const whenWorkIsDone = (): Promise<void> =>
  new Promise((resolve) => {
    if (useWorkStore.getState().active.length === 0) return resolve();
    const stopListening = useWorkStore.subscribe(({ active }) => {
      if (active.length > 0) return;
      stopListening();
      resolve();
    });
  });

const unique = (labels: WorkLabel[]): WorkLabel[] => [
  ...new Set(labels.filter(Boolean)),
];

/** What is under way in this tab, every other open tab and the projector windows. Empty when a reload would interrupt nothing. */
export const workInProgressAnywhere = async (): Promise<WorkLabel[]> => {
  const here = useWorkStore.getState().active;
  try {
    const locks = await lockManager()?.query();
    const elsewhere = (locks?.held ?? []).flatMap(({ name }) => {
      const label = labelOfLock(name);
      return label === null ? [] : [label || "work in another tab"];
    });
    return unique([...here, ...elsewhere]);
  } catch {
    return unique(here);
  }
};

export const isWorkInProgressAnywhere = async (): Promise<boolean> =>
  (await workInProgressAnywhere()).length > 0;
