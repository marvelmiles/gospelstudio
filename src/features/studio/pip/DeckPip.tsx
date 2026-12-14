import type { KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { resolveAutoPlay } from "../../../lib/resolve";
import { MiniButton } from "@/components/shared/MiniButton";
import type { DeckLayer } from "../types/layer";
import { pageName } from "../lib/contentPaging";
import { slideForNumber, slideForTagLetter } from "../lib/slideJumps";
import { clampIndex } from "../lib/slidePosition";
import { useContentPages } from "../hooks/useContentPages";
import { useDeckLook } from "../hooks/useContentLook";
import { useTypedNumber } from "../hooks/useTypedNumber";
import { showItemPage } from "../store/itemActions";
import { toggleAutoPlayPaused, useIsAutoPlayPaused } from "./pipStore";
import { PipFrame } from "./PipFrame";
import { PipToolbar } from "./PipToolbar";

const NEXT_KEYS = new Set(["ArrowRight", "ArrowDown", "PageDown"]);
const PREVIOUS_KEYS = new Set(["ArrowLeft", "ArrowUp", "PageUp"]);

interface DeckPipProps {
  layer: DeckLayer;
  isLive: boolean;
  sceneName: string;
  stackIndex: number;
}

export const DeckPip = ({
  layer,
  isLive,
  sceneName,
  stackIndex,
}: DeckPipProps) => {
  const { doc, theme } = useDeckLook(layer);
  const isPaused = useIsAutoPlayPaused(layer.id);
  const { pages, pageIndex } = useContentPages(layer);
  const slides = doc?.slides ?? [];
  const count = pages.length;
  const page = pages[pageIndex];
  const slide = page && slides[page.slideIndex];
  const autoPlays = Boolean(doc && theme && resolveAutoPlay(doc, theme));
  const canStepAutoPlay = autoPlays && isLive;

  const show = (target: number) => {
    if (count === 0) return;
    const next = clampIndex(target, count);
    if (next !== pageIndex) showItemPage(layer, pages[next]);
  };

  const jumpToSlide = (slideIndex: number | null) => {
    if (slideIndex !== null) showItemPage(layer, { slideIndex, part: 0 });
  };
  const typedNumber = useTypedNumber((number) => {
    if (doc) jumpToSlide(slideForNumber(doc, number));
  });

  const handleKey = (event: KeyboardEvent<HTMLDivElement>): boolean => {
    if (typedNumber.press(event)) return true;
    if (event.ctrlKey) {
      const tagged = doc
        ? slideForTagLetter(doc, event.key.toLowerCase())
        : null;
      jumpToSlide(tagged);
      return tagged !== null;
    }
    if (NEXT_KEYS.has(event.key)) show(pageIndex + 1);
    else if (PREVIOUS_KEYS.has(event.key)) show(pageIndex - 1);
    else if (event.key === "Home") show(0);
    else if (event.key === "End") show(count - 1);
    else if (event.key === " " && canStepAutoPlay)
      toggleAutoPlayPaused(layer.id);
    else return false;
    return true;
  };

  return (
    <PipFrame
      layer={layer}
      isLive={isLive}
      sceneName={sceneName}
      stackIndex={stackIndex}
      notes={slide?.notes?.trim() || undefined}
      shortcutsHint="Shortcuts active: arrows, Home, End, Ctrl+number, + and - to zoom, Space, Esc."
      onKeyDown={handleKey}
      onKeyUp={typedNumber.release}
      controls={
        <PipToolbar layer={layer}>
          {count > 1 && (
            <MiniButton
              icon={ChevronLeft}
              title="Previous slide (Left arrow)"
              disabled={pageIndex === 0}
              onClick={() => show(pageIndex - 1)}
            />
          )}
          {canStepAutoPlay && (
            <MiniButton
              icon={isPaused ? Play : Pause}
              title={
                isPaused
                  ? "Resume auto play (Space)"
                  : "Pause auto play (Space)"
              }
              active={isPaused}
              onClick={() => toggleAutoPlayPaused(layer.id)}
            />
          )}
          {count > 1 && (
            <MiniButton
              icon={ChevronRight}
              title="Next slide (Right arrow)"
              disabled={pageIndex >= count - 1}
              onClick={() => show(pageIndex + 1)}
            />
          )}
          <span className="min-w-0 flex-1 truncate text-center text-[10.5px] font-semibold text-subtle-foreground tabular-nums">
            {page
              ? `${pageIndex + 1}/${count} · ${pageName(slides, page)}`
              : "No slides"}
          </span>
        </PipToolbar>
      }
    />
  );
};
