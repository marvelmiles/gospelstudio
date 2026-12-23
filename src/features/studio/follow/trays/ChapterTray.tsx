import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { bookById } from "../../../../data/bibleBooks";
import { useValueChange } from "../../../../hooks/useValueChange";
import type { BibleVersionId, ScripturePassage } from "../../../../types";
import { MiniButton } from "@/components/shared/MiniButton";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ScriptureSelection } from "../../../bible/lib/scripturePassage";
import { buildScriptureSelection } from "../../../bible/lib/scriptureSelection";
import { useBibleChapter } from "../../../bible/useBibleChapter";
import { slideForNumber, versesOnSlide } from "../../lib/slideJumps";
import type { BibleLayer } from "../../types/layer";
import { FollowTile } from "../FollowTile";
import { rowTileClassName, tileRowClassName } from "../tileStyles";
import type { StepDirection } from "../lib/passageSteps";
import { TrayNote } from "../TrayNote";
import { useKeepInView } from "../useKeepInView";
import { TrayHeader } from "./TrayHeader";

interface ChapterTrayProps {
  layer: BibleLayer;
  passage: ScripturePassage | null;
  version: BibleVersionId;
  isLive: boolean;
  liveSlideIndex: number | null;
  onStep: (direction: StepDirection) => void;
  onShowSlide: (slideIndex: number) => void;
  onShowVerse: (selection: ScriptureSelection) => void;
}

/* The chapter around the passage on screen, ready for the next verse. */
export const ChapterTray = ({ passage, ...props }: ChapterTrayProps) =>
  passage ? (
    <PassageChapter passage={passage} {...props} />
  ) : (
    <TrayNote>
      No passage here yet. Type a book, a chapter and a verse, or words from the
      verse, and it appears in the preview as you type.
    </TrayNote>
  );

const PassageChapter = ({
  layer,
  passage,
  version,
  isLive,
  liveSlideIndex,
  onStep,
  onShowSlide,
  onShowVerse,
}: ChapterTrayProps & { passage: ScripturePassage }) => {
  const { bookId, bookName } = passage.range;
  const [chapter, setChapter] = useState(passage.range.chapter);
  useValueChange(passage.id, () => setChapter(passage.range.chapter));
  const { verses, loading, error, retry } = useBibleChapter(
    version,
    bookId,
    chapter,
  );
  const isOwnChapter = chapter === passage.range.chapter;
  const shownVerses = isOwnChapter
    ? versesOnSlide(passage, layer.slideIndex)
    : [];
  const liveVerses =
    isOwnChapter && liveSlideIndex !== null
      ? versesOnSlide(passage, liveSlideIndex)
      : [];
  const rowRef = useKeepInView<HTMLDivElement>(
    `${bookId}:${chapter}:${shownVerses[0] ?? ""}:${loading}`,
  );

  const showVerse = (verse: number) => {
    const slideIndex =
      isOwnChapter && passage.verses.some((entry) => entry.v === verse)
        ? slideForNumber(passage, verse)
        : null;
    if (slideIndex !== null) return onShowSlide(slideIndex);
    const selection = buildScriptureSelection({
      version,
      bookId,
      chapter,
      verseStart: verse,
      verses,
    });
    if (selection) onShowVerse(selection);
  };

  return (
    <>
      <TrayHeader noun="verse" isLive={isLive} onStep={onStep}>
        <MiniButton
          icon={ChevronLeft}
          title="Look at the chapter before"
          disabled={chapter <= 1}
          onClick={() => setChapter(chapter - 1)}
        />
        <span className="truncate text-[13.5px] font-bold text-foreground">
          {bookName} {chapter}
        </span>
        <MiniButton
          icon={ChevronRight}
          title="Look at the chapter after"
          disabled={chapter >= (bookById(bookId)?.chapters ?? chapter)}
          onClick={() => setChapter(chapter + 1)}
        />
        {!loading && !error && (
          <span className="shrink-0 text-[12px] font-medium text-subtle-foreground @max-lg/follow:hidden">
            {verses.length} verses
          </span>
        )}
      </TrayHeader>
      {error ? (
        <div className="m-auto flex items-center gap-3 text-[12.5px] text-destructive-soft">
          {error}
          <Button size="sm" variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : loading ? (
        <Spinner className="m-auto" />
      ) : (
        <div ref={rowRef} className={tileRowClassName}>
          {verses.map(({ v, t }) => (
            <FollowTile
              key={v}
              heading={`Verse ${v}`}
              tone={
                liveVerses.includes(v)
                  ? "live"
                  : shownVerses.includes(v)
                    ? "preview"
                    : undefined
              }
              onClick={() => showVerse(v)}
              className={rowTileClassName}
            >
              {t}
            </FollowTile>
          ))}
        </div>
      )}
    </>
  );
};
