import { describe, expect, it } from "vitest";
import {
  emptyDraftStack,
  recordDraft,
  redoDraft,
  undoDraft,
} from "./draftHistory";

const caret = (at: number) => ({ start: at, end: at });

describe("draft history", () => {
  it("undoes and redoes each change, restoring the caret", () => {
    let stack = emptyDraftStack<string>();
    stack = recordDraft(stack, "Grace", {
      caret: caret(5),
      mergeKey: null,
      at: 0,
    });
    const undone = undoDraft(stack, "Grace!", caret(6));
    expect(undone).toMatchObject({ draft: "Grace", caret: caret(5) });
    const redone = redoDraft(undone!.stack, "Grace", caret(5));
    expect(redone).toMatchObject({ draft: "Grace!", caret: caret(6) });
    expect(redone!.stack.past).toHaveLength(1);
  });

  it("puts quick changes with the same key into one step", () => {
    let stack = emptyDraftStack<string>();
    stack = recordDraft(stack, "a", {
      caret: caret(1),
      mergeKey: "typing",
      at: 0,
    });
    stack = recordDraft(stack, "ab", {
      caret: caret(2),
      mergeKey: "typing",
      at: 200,
    });
    stack = recordDraft(stack, "abc", {
      caret: caret(3),
      mergeKey: "typing",
      at: 2000,
    });
    expect(stack.past.map((step) => step.draft)).toEqual(["a", "abc"]);
  });

  it("keeps the caret out of changes that are not to the words", () => {
    let stack = emptyDraftStack<number>();
    stack = recordDraft(stack, 1.2, { caret: null, mergeKey: null, at: 0 });
    const undone = undoDraft(stack, 1.5, caret(3));
    expect(undone).toMatchObject({ draft: 1.2, caret: null });
    expect(undone!.stack.future[0].caret).toBeNull();
  });

  it("drops what could be redone once something new changes", () => {
    let stack = emptyDraftStack<string>();
    stack = recordDraft(stack, "a", { caret: null, mergeKey: null, at: 0 });
    stack = undoDraft(stack, "b", null)!.stack;
    expect(stack.future).toHaveLength(1);
    stack = recordDraft(stack, "a", { caret: null, mergeKey: null, at: 10 });
    expect(stack.future).toHaveLength(0);
    expect(redoDraft(stack, "c", null)).toBeNull();
  });

  it("has nothing to undo at first", () => {
    expect(undoDraft(emptyDraftStack<string>(), "a", null)).toBeNull();
  });
});
