import type { TextRange } from "../../../lib/textRange";

const HISTORY_LIMIT = 200;
const MERGE_MS = 600;

interface DraftStep<T> {
  draft: T;
  /* Where the caret was, for changes made to the words; null for a change like line height. */
  caret: TextRange | null;
}

export interface DraftStack<T> {
  past: DraftStep<T>[];
  future: DraftStep<T>[];
  last: { key: string; at: number } | null;
}

export interface DraftChange {
  caret: TextRange | null;
  /* Changes with the same key in quick succession undo together, like a typed word. */
  mergeKey: string | null;
  at: number;
}

export interface DraftStepped<T> {
  stack: DraftStack<T>;
  draft: T;
  caret: TextRange | null;
}

export const emptyDraftStack = <T>(): DraftStack<T> => ({
  past: [],
  future: [],
  last: null,
});

export const recordDraft = <T>(
  stack: DraftStack<T>,
  before: T,
  { caret, mergeKey, at }: DraftChange,
): DraftStack<T> => {
  const merge = Boolean(
    mergeKey &&
    stack.last?.key === mergeKey &&
    at - stack.last.at < MERGE_MS &&
    stack.past.length > 0,
  );
  return {
    past: merge
      ? stack.past
      : [...stack.past, { draft: before, caret }].slice(-HISTORY_LIMIT),
    future: [],
    last: mergeKey ? { key: mergeKey, at } : null,
  };
};

export const undoDraft = <T>(
  stack: DraftStack<T>,
  current: T,
  caret: TextRange | null,
): DraftStepped<T> | null => {
  const previous = stack.past[stack.past.length - 1];
  if (!previous) return null;
  return {
    stack: {
      past: stack.past.slice(0, -1),
      future: [
        ...stack.future,
        { draft: current, caret: previous.caret ? caret : null },
      ],
      last: null,
    },
    draft: previous.draft,
    caret: previous.caret,
  };
};

export const redoDraft = <T>(
  stack: DraftStack<T>,
  current: T,
  caret: TextRange | null,
): DraftStepped<T> | null => {
  const next = stack.future[stack.future.length - 1];
  if (!next) return null;
  return {
    stack: {
      past: [
        ...stack.past,
        { draft: current, caret: next.caret ? caret : null },
      ],
      future: stack.future.slice(0, -1),
      last: null,
    },
    draft: next.draft,
    caret: next.caret,
  };
};
