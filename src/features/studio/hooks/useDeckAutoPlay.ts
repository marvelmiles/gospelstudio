import { useEffect, useEffectEvent, useMemo } from "react";
import {
  resolveAutoPlay,
  resolveLoopSlides,
  resolveSlideDuration,
} from "../../../lib/resolve";
import { nextSlideIndex } from "../../presentation/lib/slideOrder";
import type { DeckLayer } from "../types/layer";
import type { ProgramSnapshot } from "../types/production";
import { isDeckLayer } from "../lib/deckContent";
import {
  pageIndexOf,
  positionOf,
  type ContentPosition,
} from "../lib/contentPaging";
import { deckLookOf, itemPages } from "../lib/itemPages";
import { linkGroupOf } from "../lib/linkedItems";
import { updateLiveLayer } from "../store/programActions";
import { usePipStore } from "../pip/pipStore";
import { useContentLibrary } from "./useContentPages";
import { useTextFitting } from "./useTextFitting";

interface AutoPlayStep {
  layerId: string;
  next: ContentPosition;
  delayMs: number;
}

export const useDeckAutoPlay = (program: ProgramSnapshot | null): void => {
  const library = useContentLibrary();
  const fitting = useTextFitting();
  const pausedLayerIds = usePipStore((state) => state.pausedLayerIds);

  const steps = useMemo<AutoPlayStep[]>(() => {
    const layers = program?.layers ?? [];
    const pausedGroups = new Set(
      layers.filter((layer) => pausedLayerIds.has(layer.id)).map(linkGroupOf),
    );
    const steppedGroups = new Set<string>();
    return layers.flatMap((layer) => {
      if (!isDeckLayer(layer) || !layer.visible) return [];
      const group = linkGroupOf(layer);
      if (pausedGroups.has(group) || steppedGroups.has(group)) return [];
      const look = deckLookOf(layer, library);
      if (!look || !resolveAutoPlay(look.doc, look.theme)) return [];
      const { doc, theme } = look;
      const pages = itemPages(layer, layers, library, fitting);
      const nextIndex = nextSlideIndex(
        pageIndexOf(pages, positionOf(layer)),
        pages.length,
        resolveLoopSlides(doc, theme),
      );
      if (nextIndex === null) return [];
      steppedGroups.add(group);
      const { slideIndex, part } = pages[nextIndex];
      return [
        {
          layerId: layer.id,
          next: { slideIndex, part },
          delayMs: resolveSlideDuration(doc, theme) * 1000,
        },
      ];
    });
  }, [program, library, fitting, pausedLayerIds]);

  const plan = JSON.stringify(steps);
  const schedule = useEffectEvent(() =>
    steps.map((step) =>
      window.setTimeout(
        () => updateLiveLayer<DeckLayer>(step.layerId, step.next),
        step.delayMs,
      ),
    ),
  );

  useEffect(() => {
    const timers = schedule();
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [plan]);
};
