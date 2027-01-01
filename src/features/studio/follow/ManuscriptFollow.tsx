import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useValueChange } from "../../../hooks/useValueChange";
import { useStore } from "../../../store/useStore";
import type { Manuscript } from "../../../types";
import { useContentPages } from "../hooks/useContentPages";
import { libraryManuscriptOf, manuscriptPatch } from "../lib/deckContent";
import { clampIndex } from "../lib/slidePosition";
import type { ManuscriptLayer } from "../types/layer";
import { prepareDeckPage, showDeckPage } from "./followActions";
import { FollowFrame, type FollowBarProps } from "./FollowFrame";
import { useFollowStore } from "./followStore";
import type { DeckPatch } from "./lib/deckSync";
import {
  likeliestMatch,
  manuscriptSearchIndex,
  matchManuscripts,
  matchSlides,
  type ManuscriptMatch,
  slideSearchIndexes,
} from "./lib/manuscriptMatches";
import type { StepDirection } from "./lib/passageSteps";
import { ManuscriptMatchTray } from "./trays/ManuscriptMatchTray";
import { SlidesTray } from "./trays/SlidesTray";
import { useFollowDraft } from "./useFollowDraft";
import { useFollowSync } from "./useFollowSync";

const MAX_OTHER_MANUSCRIPTS = 8;
const NO_SLIDES: number[] = [];
const NO_MANUSCRIPTS: ManuscriptMatch[] = [];

const draftOf = (
  slide: number | undefined,
  other: ManuscriptMatch | undefined,
): DeckPatch | null => {
  if (slide !== undefined) return { slideIndex: slide, part: 0 };
  if (!other) return null;
  const { id, title } = other.manuscript;
  return manuscriptPatch({ id, name: title }, other.slideIndex);
};

const counted = (count: number, noun: string): string =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

const useManuscriptOf = (layer: ManuscriptLayer): Manuscript | null =>
  useStore((state) => layer.manuscript ?? libraryManuscriptOf(layer, state));

interface ManuscriptFollowProps extends FollowBarProps {
  layer: ManuscriptLayer;
}

export const ManuscriptFollow = ({
  layer,
  ...frame
}: ManuscriptFollowProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const query = useFollowStore((state) => state.query);
  const manuscripts = useStore((state) => state.manuscripts);
  const doc = useManuscriptOf(layer);
  const sync = useFollowSync(layer);
  const { pages, pageIndex } = useContentPages(layer);
  const currentSlide = clampIndex(layer.slideIndex, doc?.slides.length ?? 0);

  const isSearching = query.trim() !== "";
  const slideIndexes = useMemo(
    () => (doc ? slideSearchIndexes(doc) : []),
    [doc],
  );
  const slides = useMemo(
    () =>
      doc && isSearching ? matchSlides(doc, slideIndexes, query) : NO_SLIDES,
    [doc, isSearching, slideIndexes, query],
  );

  /* Reading the whole library never holds up typing. */
  const libraryQuery = useDeferredValue(query);
  const currentId = doc?.id ?? null;
  const findOthers = (text: string, limit: number): ManuscriptMatch[] =>
    text.trim()
      ? matchManuscripts(
          manuscriptSearchIndex(manuscripts),
          text,
          currentId,
          limit,
        )
      : [];
  const found = useMemo(
    () => findOthers(libraryQuery, MAX_OTHER_MANUSCRIPTS),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- findOthers only reads these
    [manuscripts, libraryQuery, currentId],
  );
  /* These matches arrive a moment after the typing, so they must not outlive a search that has ended. */
  const others = isSearching ? found : NO_MANUSCRIPTS;

  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  useValueChange(query, () => setPickedIndex(null));
  const count = slides.length + others.length;
  const chosenIndex = clampIndex(
    pickedIndex ?? likeliestMatch(slides, currentSlide),
    count,
  );

  const slide = slides[chosenIndex];
  const other = others[chosenIndex - slides.length];
  const draft = useMemo(() => draftOf(slide, other), [slide, other]);
  useFollowDraft(layer.id, draft);

  /* Enter can come before the library has caught up with the last letters, so it is read again here. */
  const submit = () => {
    const isCurrent = slide !== undefined || libraryQuery === query;
    const picked = isCurrent
      ? draft
      : draftOf(undefined, findOthers(query, 1)[0]);
    if (picked) sync.submit(picked);
  };

  const step = (direction: StepDirection, isLive: boolean) => {
    const page = pages[pageIndex + direction];
    if (page) showDeckPage(layer, page, isLive);
  };

  return (
    <FollowFrame
      {...frame}
      inputRef={inputRef}
      sync={sync}
      inputLabel="Find a slide or a manuscript"
      placeholder="Type words you hear, a verse number or a title"
      reading={[
        slides.length > 0 && `${counted(slides.length, "slide")} here`,
        others.length > 0 && counted(others.length, "other manuscript"),
      ]
        .filter(Boolean)
        .join(", ")}
      canSubmit={draft !== null}
      onSubmit={submit}
      onKeyStep={(direction) => step(direction, false)}
      onChoose={
        count > 1
          ? (direction) =>
              setPickedIndex(clampIndex(chosenIndex + direction, count))
          : undefined
      }
    >
      {isSearching ? (
        <ManuscriptMatchTray
          doc={doc}
          query={query}
          slides={slides}
          others={others}
          chosenIndex={chosenIndex}
          onChoose={setPickedIndex}
        />
      ) : (
        <SlidesTray
          doc={doc}
          slideIndex={currentSlide}
          liveSlideIndex={sync.liveSlideIndex}
          isLive={sync.isInStep}
          onStep={(direction) => step(direction, sync.isInStep)}
          onShowSlide={(slideIndex) =>
            prepareDeckPage(layer, { slideIndex, part: 0 })
          }
        />
      )}
    </FollowFrame>
  );
};
