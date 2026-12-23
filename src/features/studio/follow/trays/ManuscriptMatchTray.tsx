import type { SlideDeckDoc } from "../../../../types";
import { VerseSnippet } from "../../../bible/VerseSnippet";
import { slideName } from "../../lib/contentPaging";
import { FollowTile } from "../FollowTile";
import {
  foundWordsClassName,
  rowTileClassName,
  tileRowClassName,
} from "../tileStyles";
import { slideWords, type ManuscriptMatch } from "../lib/manuscriptMatches";
import { TrayNote } from "../TrayNote";
import { useKeepInView } from "../useKeepInView";
import { ChooseHint } from "./ChooseHint";

interface ManuscriptMatchTrayProps {
  doc: SlideDeckDoc | null;
  query: string;
  slides: number[];
  others: ManuscriptMatch[];
  /** Counts through the slides first, then the other manuscripts. */
  chosenIndex: number;
  onChoose: (index: number) => void;
}

export const ManuscriptMatchTray = ({
  doc,
  query,
  slides,
  others,
  chosenIndex,
  onChoose,
}: ManuscriptMatchTrayProps) => {
  const rowRef = useKeepInView<HTMLDivElement>(`${query}:${chosenIndex}`);
  const count = slides.length + others.length;
  if (count === 0)
    return (
      <TrayNote>No slide or manuscript matches "{query.trim()}".</TrayNote>
    );

  const toneAt = (index: number) =>
    index === chosenIndex ? ("preview" as const) : undefined;
  const title =
    doc && slides.length > 0
      ? others.length > 0
        ? `In ${doc.title}, then other manuscripts`
        : `In ${doc.title}`
      : "Other manuscripts";

  return (
    <>
      <ChooseHint title={title} count={count} />
      <div ref={rowRef} className={tileRowClassName}>
        {doc &&
          slides.map((slideIndex, index) => (
            <FollowTile
              key={slideIndex}
              heading={slideName(doc.slides[slideIndex], slideIndex)}
              tone={toneAt(index)}
              onClick={() => onChoose(index)}
              className={rowTileClassName}
            >
              <VerseSnippet
                text={slideWords(doc.slides[slideIndex])}
                term={query}
                matchClassName={foundWordsClassName(index === chosenIndex)}
              />
            </FollowTile>
          ))}
        {slides.length > 0 && others.length > 0 && (
          <span aria-hidden className="w-px shrink-0 bg-border" />
        )}
        {others.map(({ manuscript, slideIndex }, index) => (
          <FollowTile
            key={manuscript.id}
            heading={manuscript.title}
            tone={toneAt(slides.length + index)}
            onClick={() => onChoose(slides.length + index)}
            className={rowTileClassName}
          >
            {manuscript.author && (
              <span className="block truncate text-[12px] text-subtle-foreground">
                {manuscript.author}
              </span>
            )}
            <VerseSnippet
              text={slideWords(manuscript.slides[slideIndex])}
              term={query}
              matchClassName={foundWordsClassName(
                slides.length + index === chosenIndex,
              )}
            />
          </FollowTile>
        ))}
      </div>
    </>
  );
};
