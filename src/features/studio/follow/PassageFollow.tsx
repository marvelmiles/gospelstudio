import { useMemo, useRef, useState } from "react";
import { BIBLE_VERSIONS, bookById } from "../../../data/bibleBooks";
import { CHAPTER_VERSE_COUNTS } from "../../../data/bibleLayout";
import { useValueChange } from "../../../hooks/useValueChange";
import { useStore } from "../../../store/useStore";
import type {
  BibleVersionId,
  PassageRange,
  ScripturePassage,
} from "../../../types";
import { OptionSelect } from "@/components/shared/OptionSelect";
import { formatRange } from "../../bible/lib/reference";
import type { ScriptureSelection } from "../../bible/lib/scripturePassage";
import { buildScriptureSelection } from "../../bible/lib/scriptureSelection";
import { useBibleSearch } from "../../bible/useBibleSearch";
import { useContentPages } from "../hooks/useContentPages";
import { libraryPassageOf, passagePatch } from "../lib/deckContent";
import type { BibleLayer } from "../types/layer";
import {
  changeDeckInPreview,
  changeDeckLive,
  prepareDeck,
  prepareDeckPage,
  showDeckPage,
} from "./followActions";
import { FollowFrame, type FollowBarProps } from "./FollowFrame";
import { rememberPassages, useFollowStore } from "./followStore";
import { readPassageQuery, type PassageTarget } from "./lib/passageQuery";
import {
  readPassage,
  readVerseBeside,
  type StepDirection,
} from "./lib/passageSteps";
import { ChapterTray } from "./trays/ChapterTray";
import { PassageMatchTray } from "./trays/PassageMatchTray";
import { VerseSearchTray } from "./trays/VerseSearchTray";
import { useFollowDraft } from "./useFollowDraft";
import { useFollowSync } from "./useFollowSync";
import { usePassageSelection } from "./usePassageSelection";

const VERSION_OPTIONS = BIBLE_VERSIONS.map(({ id, name }) => ({
  value: id,
  label: name,
}));

const usePassageOf = (layer: BibleLayer): ScripturePassage | null =>
  useStore((state) => layer.passage ?? libraryPassageOf(layer, state));

const placeholderFor = (range: PassageRange | null): string => {
  if (!range) return "Type rom 8 28, psalm 23, or words";
  const { bookId, chapter, verseEnd } = range;
  const count = CHAPTER_VERSE_COUNTS[bookId - 1]?.[chapter - 1] ?? 0;
  const verse = verseEnd < count ? verseEnd + 1 : 1;
  return `Type rom 8 28, or ${verse} for verse ${verse}`;
};

const rangeOf = (target: PassageTarget): PassageRange => ({
  bookId: target.book.id,
  bookName: target.book.name,
  chapter: target.chapter,
  verseStart: target.verseStart,
  verseEnd: target.verseEnd,
});

interface PassageFollowProps extends FollowBarProps {
  layer: BibleLayer;
}

export const PassageFollow = ({ layer, ...frame }: PassageFollowProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const query = useFollowStore((state) => state.query);
  const passage = usePassageOf(layer);
  const preferredVersion = useStore((state) => state.prefs.bibleVersion);
  const setBibleVersion = useStore((state) => state.setBibleVersion);
  const pushToast = useStore((state) => state.pushToast);
  const version = passage?.version ?? preferredVersion;
  const sync = useFollowSync(layer);
  const { pages, pageIndex } = useContentPages(layer);

  const range = passage?.range ?? null;
  const reading = useMemo(() => readPassageQuery(query, range), [query, range]);
  const { target } = reading;
  const found = usePassageSelection(version, target);
  const search = useBibleSearch(version, target ? "" : query);

  const [chosenIndex, setChosenIndex] = useState(0);
  useValueChange(query, () => setChosenIndex(0));
  const chosenVerse = target ? undefined : search.results[chosenIndex];
  const verseSelection = useMemo(
    () =>
      chosenVerse
        ? buildScriptureSelection({
            version,
            bookId: chosenVerse.bookId,
            chapter: chosenVerse.chapter,
            verseStart: chosenVerse.verse,
            verses: [{ v: chosenVerse.verse, t: chosenVerse.text }],
          })
        : null,
    [chosenVerse, version],
  );

  const selection = query ? (target ? found.selection : verseSelection) : null;
  const patchOf = (picked: ScriptureSelection) =>
    passagePatch({ kind: "selection", selection: picked }, layer.passage);
  const draft = useMemo(
    () =>
      selection &&
      passagePatch({ kind: "selection", selection }, layer.passage),
    [selection, layer.passage],
  );
  useFollowDraft(layer.id, draft);

  const reportFailure = (error: unknown): null => {
    pushToast(
      error instanceof Error ? error.message : "That passage did not open.",
      "error",
    );
    return null;
  };

  /* Enter can come before the last letters have been looked up, so the typed reference is read again here. */
  const submit = async () => {
    const isReady = target ? found.isCurrent : true;
    const picked =
      target && !isReady
        ? await readPassage(version, target).catch(reportFailure)
        : selection;
    if (!picked || useFollowStore.getState().query !== query) return;
    rememberPassages([
      formatRange(picked.range),
      ...(range ? [formatRange(range)] : []),
    ]);
    sync.submit(isReady && draft ? draft : patchOf(picked));
  };

  const step = async (direction: StepDirection, isLive: boolean) => {
    const page = pages[pageIndex + direction];
    if (page) return showDeckPage(layer, page, isLive);
    if (!range) return;
    const beside = await readVerseBeside(version, range, direction).catch(
      reportFailure,
    );
    if (!beside) return;
    if (isLive) changeDeckLive(layer.id, patchOf(beside));
    else changeDeckInPreview(layer.id, patchOf(beside));
  };

  const changeVersion = async (next: BibleVersionId) => {
    setBibleVersion(next);
    if (!passage) return;
    const { bookId, chapter, verseStart, verseEnd } = passage.range;
    const book = bookById(bookId);
    if (!book) return;
    const translated = await readPassage(next, {
      book,
      chapter,
      verseStart,
      verseEnd,
    }).catch(reportFailure);
    if (translated) changeDeckInPreview(layer.id, patchOf(translated));
  };

  /* The keyboard goes back to the search after a version is picked, so the next words typed are not lost in the menu. */
  const focusSearch = () => inputRef.current?.focus({ preventScroll: true });

  const matchCount = search.results.length;

  return (
    <FollowFrame
      {...frame}
      inputRef={inputRef}
      sync={sync}
      inputLabel="Find a passage"
      placeholder={placeholderFor(range)}
      reading={
        target
          ? formatRange(rangeOf(target))
          : search.total > 0
            ? `${search.total.toLocaleString()} ${search.total === 1 ? "verse" : "verses"}`
            : ""
      }
      canSubmit={Boolean(target ?? selection)}
      onSubmit={submit}
      onKeyStep={(direction) => void step(direction, false)}
      onChoose={
        !target && matchCount > 1
          ? (direction) =>
              setChosenIndex((index) =>
                Math.min(Math.max(index + direction, 0), matchCount - 1),
              )
          : undefined
      }
      options={
        <OptionSelect
          aria-label="Bible version"
          value={version}
          options={VERSION_OPTIONS}
          onValueChange={(next) => void changeVersion(next as BibleVersionId)}
          valueLabel={version}
          className="h-8 w-auto shrink-0 gap-1.5 px-2.5 text-[12.5px] font-semibold"
          onCloseFocus={focusSearch}
        />
      }
    >
      {target ? (
        <PassageMatchTray
          reading={reading}
          target={target}
          selection={found.selection}
          error={found.error}
        />
      ) : query ? (
        <VerseSearchTray
          search={search}
          chosenIndex={chosenIndex}
          onChoose={setChosenIndex}
        />
      ) : (
        <ChapterTray
          layer={layer}
          passage={passage}
          version={version}
          isLive={sync.isInStep}
          liveSlideIndex={sync.liveSlideIndex}
          onStep={(direction) => void step(direction, sync.isInStep)}
          onShowSlide={(slideIndex) =>
            prepareDeckPage(layer, { slideIndex, part: 0 })
          }
          onShowVerse={(picked) => prepareDeck(layer.id, patchOf(picked))}
        />
      )}
    </FollowFrame>
  );
};
