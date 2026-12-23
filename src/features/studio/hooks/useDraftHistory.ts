import { useCallback, useState } from "react";
import type { EditHistory } from "../../../hooks/useTextFormatting";
import type { TextRange } from "../../../lib/textRange";
import {
  emptyDraftStack,
  recordDraft,
  redoDraft,
  undoDraft,
  type DraftChange,
  type DraftStack,
  type DraftStepped,
} from "../lib/draftHistory";

interface DraftState<T> {
  draft: T;
  stack: DraftStack<T>;
}

export interface DraftEditing<T> {
  draft: T;
  change: (update: (draft: T) => T, change: Omit<DraftChange, "at">) => void;
  history: EditHistory;
}

type Stepper<T> = (
  stack: DraftStack<T>,
  current: T,
  caret: TextRange | null,
) => DraftStepped<T> | null;

/* A draft with its own undo and redo, kept apart from the production's until the draft is saved. */
export const useDraftHistory = <T>(initial: T): DraftEditing<T> => {
  const [state, setState] = useState<DraftState<T>>(() => ({
    draft: initial,
    stack: emptyDraftStack<T>(),
  }));

  const change = useCallback(
    (update: (draft: T) => T, { caret, mergeKey }: Omit<DraftChange, "at">) => {
      const at = Date.now();
      setState((current) => {
        const next = update(current.draft);
        if (Object.is(next, current.draft)) return current;
        return {
          draft: next,
          stack: recordDraft(current.stack, current.draft, {
            caret,
            mergeKey,
            at,
          }),
        };
      });
    },
    [],
  );

  const step =
    (stepper: Stepper<T>) =>
    (caret: TextRange | null): TextRange | null => {
      const result = stepper(state.stack, state.draft, caret);
      if (!result) return null;
      setState({ draft: result.draft, stack: result.stack });
      return result.caret;
    };

  return {
    draft: state.draft,
    change,
    history: {
      canUndo: state.stack.past.length > 0,
      canRedo: state.stack.future.length > 0,
      undo: step(undoDraft),
      redo: step(redoDraft),
    },
  };
};
