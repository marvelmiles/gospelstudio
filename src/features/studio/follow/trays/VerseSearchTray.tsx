import { bookById } from "../../../../data/bibleBooks";
import { Spinner } from "@/components/ui/spinner";
import type { BibleSearch } from "../../../bible/useBibleSearch";
import { VerseSnippet } from "../../../bible/VerseSnippet";
import { FollowTile } from "../FollowTile";
import {
  foundWordsClassName,
  rowTileClassName,
  tileRowClassName,
} from "../tileStyles";
import { TrayNote } from "../TrayNote";
import { useKeepInView } from "../useKeepInView";
import { ChooseHint } from "./ChooseHint";

interface VerseSearchTrayProps {
  search: BibleSearch;
  chosenIndex: number;
  onChoose: (index: number) => void;
}

export const VerseSearchTray = ({
  search,
  chosenIndex,
  onChoose,
}: VerseSearchTrayProps) => {
  const { results, term, enabled, loading, error } = search;
  const rowRef = useKeepInView<HTMLDivElement>(`${term}:${chosenIndex}`);

  if (error) return <TrayNote>{error}</TrayNote>;
  if (!enabled)
    return (
      <TrayNote>
        Keep typing a book and chapter, or at least three letters of a word.
      </TrayNote>
    );
  if (results.length === 0)
    return loading ? (
      <Spinner className="m-auto" />
    ) : (
      <TrayNote>No passage or verse matches "{term}".</TrayNote>
    );

  return (
    <>
      <ChooseHint title="Verses with these words" count={results.length} />
      <div ref={rowRef} className={tileRowClassName}>
        {results.map(({ bookId, chapter, verse, text }, index) => (
          <FollowTile
            key={`${bookId}:${chapter}:${verse}`}
            heading={`${bookById(bookId)?.name ?? ""} ${chapter}:${verse}`}
            tone={index === chosenIndex ? "preview" : undefined}
            onClick={() => onChoose(index)}
            className={rowTileClassName}
          >
            <VerseSnippet
              text={text}
              term={term}
              matchClassName={foundWordsClassName(index === chosenIndex)}
            />
          </FollowTile>
        ))}
      </div>
    </>
  );
};
