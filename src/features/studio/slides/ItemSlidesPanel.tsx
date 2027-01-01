import { useEffect, useMemo, useRef } from "react";
import { SquarePen } from "lucide-react";
import { cn } from "../../../lib/utils";
import { revealInScrollParent } from "../../../lib/scrollReveal";
import { useBgMap } from "../../../hooks/useBgMap";
import { IconButton } from "@/components/shared/IconButton";
import type { Slide, SlideDeckDoc, Theme } from "../../../types";
import { SlideThumbnail } from "../../editor/SlideThumbnail";
import type { DeckLayer } from "../types/layer";
import { LAYER_ICONS } from "../lib/layerCatalog";
import { slideShortcuts } from "../lib/slideJumps";
import { clampIndex } from "../lib/slidePosition";
import { useDeckLook } from "../hooks/useContentLook";
import { useItemOpeners } from "../hooks/useItemOpeners";
import { hideItemSlides } from "../store/editorStore";
import { useProductionStore } from "../store/productionStore";
import { showDeckPage } from "../follow/followActions";
import { useFollowSync } from "../follow/useFollowSync";
import { SidebarPane } from "../sidebar/SidebarPane";
import { slideBadges } from "./slideBadges";

/* The slides of a passage or manuscript in the scene, as the editor lists them, to show any of them with a click. */
export const ItemSlidesPanel = ({ layer }: { layer: DeckLayer }) => {
  const { doc, theme } = useDeckLook(layer);
  const { openEditor } = useItemOpeners();
  const { isInStep, liveSlideIndex } = useFollowSync(layer);
  const hasSlideKeys = useProductionStore(
    (state) => state.production?.settings.slideKeys ?? true,
  );
  const slides = doc?.slides ?? [];
  const current = clampIndex(layer.slideIndex, slides.length);
  const liveSlide =
    liveSlideIndex === null ? null : clampIndex(liveSlideIndex, slides.length);

  return (
    <SidebarPane
      title={layer.name}
      icon={LAYER_ICONS[layer.type]}
      onBack={hideItemSlides}
      backTitle="Hide the slides"
      actions={
        doc && (
          <IconButton
            icon={SquarePen}
            title="Open editor. Changes made there only apply to this production"
            size="sm"
            onClick={() => openEditor(layer.id)}
          />
        )
      }
      toolbar={
        <p className="m-0 text-[12px] leading-snug text-subtle-foreground">
          {isInStep
            ? "Click a slide to show it on the live screen too."
            : "Click a slide to show it in the preview."}
          {hasSlideKeys &&
            " The left and right arrows step through the preview. Hold Ctrl and type a number to jump."}
        </p>
      }
    >
      {doc && theme && slides.length > 0 ? (
        <SlideRows
          doc={doc}
          theme={theme}
          slides={slides}
          current={current}
          liveSlide={liveSlide}
          hasSlideKeys={hasSlideKeys}
          onShow={(slideIndex) =>
            showDeckPage(layer, { slideIndex, part: 0 }, isInStep)
          }
        />
      ) : (
        <p className="m-0 text-[13px] text-muted-foreground">
          There are no slides to show yet.
        </p>
      )}
    </SidebarPane>
  );
};

interface SlideRowsProps {
  doc: SlideDeckDoc;
  theme: Theme;
  slides: Slide[];
  current: number;
  /** The slide on the live screen, while it shows the same passage or manuscript. */
  liveSlide: number | null;
  /** The Ctrl shortcuts are on, so each slide shows its own. */
  hasSlideKeys: boolean;
  onShow: (slideIndex: number) => void;
}

const SlideRows = ({
  doc,
  theme,
  slides,
  current,
  liveSlide,
  hasSlideKeys,
  onShow,
}: SlideRowsProps) => {
  const bgMap = useBgMap();
  const shortcuts = useMemo(() => slideShortcuts(doc), [doc]);
  const isPassage = "verses" in doc;
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const row = listRef.current?.children[current];
    if (row instanceof HTMLElement) revealInScrollParent(row);
  }, [current, doc.id]);

  return (
    <ol
      ref={listRef}
      className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-1 p-0"
    >
      {slides.map((slide, index) => {
        const tone =
          index === liveSlide ? "live" : index === current ? "preview" : null;
        return (
          <li key={slide.id}>
            <button
              type="button"
              onClick={() => onShow(index)}
              aria-current={tone ? "true" : undefined}
              className={cn(
                "flex w-full items-stretch gap-2 rounded-[11px] border p-1.75 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                tone === "live" && "border-destructive bg-destructive/12",
                tone === "preview" && "border-primary bg-foreground/8",
                !tone && "border-transparent hover:bg-foreground/5",
              )}
            >
              <span className="flex w-6 shrink-0 items-center text-xs text-subtle-foreground tabular-nums">
                {index + 1}
              </span>
              <SlideThumbnail
                slide={slide}
                doc={doc}
                theme={theme}
                bgMap={bgMap}
                selected={tone !== null}
                badges={
                  hasSlideKeys
                    ? slideBadges(shortcuts.get(index), isPassage)
                    : []
                }
                status={
                  tone && (
                    <span
                      className={cn(
                        "shrink-0 rounded-sm px-1.25 py-px text-[9.5px] font-bold text-white",
                        tone === "live" ? "bg-destructive" : "bg-primary",
                      )}
                    >
                      {tone === "live" ? "Live" : "In preview"}
                    </span>
                  )
                }
              />
            </button>
          </li>
        );
      })}
    </ol>
  );
};
