import { useEffect, useEffectEvent } from "react";
import { targetOwnsKey } from "../../../lib/mediaKeys";
import { useUndoRedoShortcuts } from "../../../hooks/useUndoRedoShortcuts";
import { useStore } from "../../../store/useStore";
import type { DeckLayer, Layer, TextLayer } from "../types/layer";
import { deckDocOf, isDeckLayer } from "../lib/deckContent";
import { pageIndexOf, positionOf, type PagedLayer } from "../lib/contentPaging";
import { itemPages } from "../lib/itemPages";
import { isTypedElsewhere } from "../lib/keyOwners";
import { zoomRangeOf, zoomStepOfKey } from "../lib/layerZoom";
import { previewSceneOf } from "../lib/productionFactory";
import { slideForNumber, slideForTagLetter } from "../lib/slideJumps";
import { selectLayer, useEditorStore } from "../store/editorStore";
import {
  deleteLayer,
  duplicateLayer,
  nudgeLayer,
  showLayerPage,
} from "../store/layerActions";
import {
  flushSave,
  redo,
  undo,
  useProductionStore,
} from "../store/productionStore";
import { stepItemZoom } from "../store/zoomActions";
import { useFollowStore } from "../follow/followStore";
import { slideKeysTarget } from "../follow/lib/followTargets";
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

export const PAGE_STEPS: Record<string, 1 | -1> = { PageDown: 1, PageUp: -1 };

const SLIDE_STEPS: Record<string, 1 | -1> = { ArrowRight: 1, ArrowLeft: -1 };

const previewLayers = (): Layer[] => {
  const { production } = useProductionStore.getState();
  return production ? previewSceneOf(production).layers : [];
};

const selectedLayer = (): Layer | undefined => {
  const { selectedLayerId } = useEditorStore.getState();
  return previewLayers().find((layer) => layer.id === selectedLayerId);
};

/* A presentation filling the screen uses the same keys for its own slides. */
const isPresentingOnStage = (): boolean => {
  const { presentation, presentationMode } = useStore.getState();
  return presentation !== null && presentationMode === "stage";
};

const areSlideKeysOn = (): boolean =>
  useProductionStore.getState().production?.settings.slideKeys ?? true;

const slideKeysLayer = (): DeckLayer | undefined => {
  if (!areSlideKeysOn() || isPresentingOnStage()) return undefined;
  const { selectedLayerId, sidebarView, slidesLayerId } =
    useEditorStore.getState();
  return slideKeysTarget(previewLayers(), {
    selectedLayerId,
    listedLayerId: sidebarView === "slides" ? slidesLayerId : null,
    chosenLayerId: useFollowStore.getState().chosenLayerId,
  });
};

const isInsideDialog = (event: KeyboardEvent): boolean =>
  Boolean((event.target as HTMLElement | null)?.closest?.('[role="dialog"]'));

export const useStudioShortcuts = (): void => {
  const canUndo = useProductionStore((state) => state.past.length > 0);
  const canRedo = useProductionStore((state) => state.future.length > 0);
  const isEditingText = useEditorStore(
    (state) => state.textEditLayerId !== null,
  );
  useUndoRedoShortcuts({
    canUndo,
    canRedo,
    undo,
    redo,
    enabled: !isEditingText,
  });

  const library = useContentLibrary();
  const fitting = useTextFitting();

  const pagesAround = (layer: PagedLayer, step: number) => {
    const pages = itemPages(layer, previewLayers(), library, fitting);
    return {
      pages,
      target: pages[pageIndexOf(pages, positionOf(layer)) + step],
    };
  };

  const stepText = (layer: TextLayer, step: number) => {
    const { target } = pagesAround(layer, step);
    if (target) showLayerPage(layer, target);
  };

  /* The slide keys only change the Preview, so GO LIVE offers the new slide and the room never sees a wrong key. */
  const showSlide = (layer: DeckLayer, slideIndex: number | null) => {
    if (slideIndex !== null) showLayerPage(layer, { slideIndex, part: 0 });
  };

  /* The first and last slides still take the key, so one press too many never nudges the item. */
  const stepSlide = (event: KeyboardEvent): boolean => {
    const step = SLIDE_STEPS[event.key];
    const hasModifier =
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
    const layer = step && !hasModifier ? slideKeysLayer() : undefined;
    if (!layer) return false;
    const { pages, target } = pagesAround(layer, step);
    if (target) showLayerPage(layer, target);
    return pages.length > 0;
  };

  const typedNumber = useTypedNumber((number) => {
    const layer = slideKeysLayer();
    const doc = layer && deckDocOf(layer, library);
    if (layer && doc) showSlide(layer, slideForNumber(doc, number));
  });

  /* Ctrl and a letter only jumps when that part of the song exists, so Ctrl+C and the rest keep working everywhere else. */
  const jumpToTag = (event: KeyboardEvent): boolean => {
    if (!event.ctrlKey || event.shiftKey || event.altKey) return false;
    const layer = slideKeysLayer();
    const doc = layer && deckDocOf(layer, library);
    const slideIndex = doc
      ? slideForTagLetter(doc, event.key.toLowerCase())
      : null;
    if (!layer || slideIndex === null) return false;
    showSlide(layer, slideIndex);
    return true;
  };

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
    /* While words are typed in a frame, its toolbar's buttons and fields keep their keys. */
    if (useEditorStore.getState().textEditLayerId) return;

    const isSlideKey =
      !isTypedElsewhere(event) &&
      ((slideKeysLayer() && typedNumber.press(event)) ||
        jumpToTag(event) ||
        stepSlide(event));
    if (isSlideKey) {
      event.preventDefault();
      return;
    }

    const selected = selectedLayer();
    if (!selected) return;
    const selectedLayerId = selected.id;

    if (isCommand && key === "d") {
      event.preventDefault();
      duplicateLayer(selectedLayerId);
      return;
    }
    if (isCommand || event.altKey) return;

    const zoomStep = zoomStepOfKey(event.key);
    if (zoomStep && zoomRangeOf(selected)) {
      event.preventDefault();
      stepItemZoom(selected, zoomStep);
      return;
    }
    const isSlideKeysOff = !areSlideKeysOn();
    const pageStep = PAGE_STEPS[event.key];
    /* The follow bar steps passages and manuscripts. */
    if (pageStep && selected.type === "text") {
      event.preventDefault();
      if (isSlideKeysOff) return;
      stepText(selected, pageStep);
      return;
    }

    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      /* Arrows meant for the slides must not move the words instead once the slide keys are off. */
      if (isSlideKeysOff && isDeckLayer(selected)) return;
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
