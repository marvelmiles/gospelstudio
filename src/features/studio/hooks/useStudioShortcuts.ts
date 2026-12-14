import { useEffect, useEffectEvent } from "react";
import { targetOwnsKey } from "../../../lib/mediaKeys";
import { useUndoRedoShortcuts } from "../../../hooks/useUndoRedoShortcuts";
import type { Layer } from "../types/layer";
import { deckDocOf, isDeckLayer } from "../lib/deckContent";
import { pageIndexOf, positionOf, type PagedLayer } from "../lib/contentPaging";
import { isPagedLayer, itemPages } from "../lib/itemPages";
import { zoomRangeOf, zoomStepOfKey } from "../lib/layerZoom";
import { previewSceneOf } from "../lib/productionFactory";
import { slideForNumber } from "../lib/slideJumps";
import { selectLayer, useEditorStore } from "../store/editorStore";
import {
  deleteLayer,
  duplicateLayer,
  nudgeLayer,
  showLayerPage,
  zoomLayer,
} from "../store/layerActions";
import {
  flushSave,
  redo,
  undo,
  useProductionStore,
} from "../store/productionStore";
import { useContentLibrary } from "./useContentPages";
import { useTextFitting } from "./useTextFitting";
import { useTypedNumber } from "./useTypedNumber";

const NUDGE = 1;
const NUDGE_FAST = 10;

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const PAGE_STEPS: Record<string, number> = { PageDown: 1, PageUp: -1 };

const previewLayers = (): Layer[] => {
  const { production } = useProductionStore.getState();
  return production ? previewSceneOf(production).layers : [];
};

const selectedLayer = (): Layer | undefined => {
  const { selectedLayerId } = useEditorStore.getState();
  return previewLayers().find((layer) => layer.id === selectedLayerId);
};

const isInsideDialog = (event: KeyboardEvent): boolean =>
  Boolean((event.target as HTMLElement | null)?.closest?.('[role="dialog"]'));

export const useStudioShortcuts = (): void => {
  const canUndo = useProductionStore((state) => state.past.length > 0);
  const canRedo = useProductionStore((state) => state.future.length > 0);
  useUndoRedoShortcuts({ canUndo, canRedo, undo, redo });

  const library = useContentLibrary();
  const fitting = useTextFitting();

  const stepPage = (layer: PagedLayer, step: number) => {
    const pages = itemPages(layer, previewLayers(), library, fitting);
    const target = pages[pageIndexOf(pages, positionOf(layer)) + step];
    if (target) showLayerPage(layer, target);
  };

  const typedNumber = useTypedNumber((number) => {
    const layer = selectedLayer();
    if (!layer || !isDeckLayer(layer)) return;
    const doc = deckDocOf(layer, library);
    const slideIndex = doc ? slideForNumber(doc, number) : null;
    if (slideIndex !== null) showLayerPage(layer, { slideIndex, part: 0 });
  });

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || isInsideDialog(event)) return;
    const isCommand = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (isCommand && key === "s") {
      event.preventDefault();
      void flushSave();
      return;
    }
    if (targetOwnsKey(event)) return;

    const selected = selectedLayer();
    if (!selected) return;
    const selectedLayerId = selected.id;

    if (isDeckLayer(selected) && typedNumber.press(event)) {
      event.preventDefault();
      return;
    }

    if (isCommand && key === "d") {
      event.preventDefault();
      duplicateLayer(selectedLayerId);
      return;
    }
    if (isCommand || event.altKey) return;

    const zoomStep = zoomStepOfKey(event.key);
    if (zoomStep && zoomRangeOf(selected)) {
      event.preventDefault();
      zoomLayer(selected, zoomStep);
      return;
    }
    const pageStep = PAGE_STEPS[event.key];
    if (pageStep && isPagedLayer(selected)) {
      event.preventDefault();
      stepPage(selected, pageStep);
      return;
    }

    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      const step = event.shiftKey ? NUDGE_FAST : NUDGE;
      nudgeLayer(selectedLayerId, arrow[0] * step, arrow[1] * step);
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteLayer(selectedLayerId);
      return;
    }
    if (event.key === "Escape") selectLayer(null);
  });

  const onKeyUp = useEffectEvent((event: KeyboardEvent) =>
    typedNumber.release(event),
  );

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);
};
