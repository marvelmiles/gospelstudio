import { CHAPTER_VERSE_COUNTS } from "../../../../data/bibleLayout";
import { Spinner } from "@/components/ui/spinner";
import { formatRange } from "../../../bible/lib/reference";
import type { ScriptureSelection } from "../../../bible/lib/scripturePassage";
import { FollowChips, type FollowChip } from "../FollowChips";
import { FollowTile } from "../FollowTile";
import { setFollowQuery, useFollowStore } from "../followStore";
import type { PassageQuery, PassageTarget } from "../lib/passageQuery";
import { TrayNote } from "../TrayNote";

const MAX_OTHER_BOOKS = 8;

const numbersTo = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => index + 1);

/* Every chip writes into the search box, so picking and typing lead to the same place. */
const referenceChip = (
  reference: string,
  label: string | number,
  isActive = false,
): FollowChip => ({
  key: reference,
  label,
  title: reference,
  isActive,
  onPick: () => setFollowQuery(reference),
});

interface PassageMatchTrayProps {
  reading: PassageQuery;
  target: PassageTarget;
  selection: ScriptureSelection | null;
  error: string | null;
}

export const PassageMatchTray = ({
  reading,
  target,
  selection,
  error,
}: PassageMatchTrayProps) => {
  const recentPassages = useFollowStore((state) => state.recentPassages);
  const { book, chapter, verseStart, verseEnd } = target;
  const { books, chapters } = reading;
  const place = `${book.name} ${chapter}`;
  const verseCount = CHAPTER_VERSE_COUNTS[book.id - 1][chapter - 1];

  if (error) return <TrayNote>{error}</TrayNote>;

  return (
    <div className="flex min-h-0 flex-1 gap-4">
      <div className="hidden w-64 shrink-0 sm:block">
        {selection ? (
          <FollowTile heading={formatRange(selection.range)} tone="preview">
            {selection.verses.map((verse) => verse.t).join(" ")}
          </FollowTile>
        ) : (
          <Spinner className="m-auto" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 overflow-y-auto lowest:[scrollbar-width:none]">
        {books.length > 1 ? (
          <FollowChips
            label="Book"
            chips={books
              .slice(0, MAX_OTHER_BOOKS)
              .map(({ id, name }) =>
                referenceChip(`${name} 1`, name, id === book.id),
              )}
          />
        ) : (
          <FollowChips
            label="Verse"
            isTall
            chips={numbersTo(verseCount).map((verse) =>
              referenceChip(
                `${place}:${verse}`,
                verse,
                verse >= verseStart && verse <= verseEnd,
              ),
            )}
          />
        )}
        <FollowChips
          label="Chapter"
          chips={numbersTo(book.chapters).map((number) =>
            referenceChip(`${book.name} ${number}`, number, number === chapter),
          )}
        />
        {chapters.length > 0 ? (
          <FollowChips
            label="Or in"
            chips={chapters
              .slice(0, MAX_OTHER_BOOKS)
              .map((hit) =>
                referenceChip(
                  `${hit.book.name} ${hit.chapter}`,
                  `${hit.book.name} ${hit.chapter}`,
                ),
              )}
          />
        ) : (
          recentPassages.length > 0 && (
            <FollowChips
              label="Earlier"
              chips={recentPassages.map((reference) =>
                referenceChip(reference, reference),
              )}
            />
          )
        )}
      </div>
    </div>
  );
};
