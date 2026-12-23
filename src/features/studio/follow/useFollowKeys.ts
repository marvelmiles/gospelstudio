import { useEffect, useEffectEvent, type RefObject } from "react";
import { targetOwnsKey } from "../../../lib/mediaKeys";
import { PAGE_STEPS } from "../hooks/useStudioShortcuts";
import { previewSceneOf } from "../lib/productionFactory";
import { useEditorStore } from "../store/editorStore";
import { useProductionStore } from "../store/productionStore";
import { setFollowQuery, useFollowStore } from "./followStore";
import type { StepDirection } from "./lib/passageSteps";

/* Zero resets the zoom, and no verse or slide starts with it. */
const STARTS_SEARCH = /^[\p{L}1-9]$/u;

const OWNS_TYPING = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="menu"]',
  '[role="listbox"]',
  '[role="combobox"]',
  '[role="region"]',
].join(", ");

const isTypedElsewhere = (event: KeyboardEvent): boolean =>
  event.target instanceof HTMLElement &&
  Boolean(event.target.closest(OWNS_TYPING));

const isTextItemSelected = (): boolean => {
  const { selectedLayerId } = useEditorStore.getState();
  const { production } = useProductionStore.getState();
  return Boolean(
    production &&
    previewSceneOf(production).layers.some(
      (layer) => layer.id === selectedLayerId && layer.type === "text",
    ),
  );
};

interface FollowKeysOptions {
  inputRef: RefObject<HTMLInputElement | null>;
  onStep: (direction: StepDirection) => void;
}

/* Lets the operator type from anywhere in the Studio, with no need to click the search box first. */
export const useFollowKeys = ({
  inputRef,
  onStep,
}: FollowKeysOptions): void => {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypedElsewhere(event)) return;
    const input = inputRef.current;
    if (event.target !== input && targetOwnsKey(event)) return;

    const direction = PAGE_STEPS[event.key];
    if (direction) {
      if (useFollowStore.getState().query || isTextItemSelected()) return;
      event.preventDefault();
      onStep(direction);
      return;
    }
    if (event.target === input || !STARTS_SEARCH.test(event.key)) return;
    event.preventDefault();
    setFollowQuery(event.key);
    input?.focus({ preventScroll: true });
  });

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
};
