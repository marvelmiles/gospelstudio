import type { SlideDeckDoc } from "../../../../types";
import { slideName } from "../../lib/contentPaging";
import { FollowTile } from "../FollowTile";
import { rowTileClassName, tileRowClassName } from "../tileStyles";
import { slideWords } from "../lib/manuscriptMatches";
import type { StepDirection } from "../lib/passageSteps";
import { TrayNote } from "../TrayNote";
import { useKeepInView } from "../useKeepInView";
import { TrayHeader } from "./TrayHeader";

interface SlidesTrayProps {
  doc: SlideDeckDoc | null;
  slideIndex: number;
  liveSlideIndex: number | null;
  isLive: boolean;
  onStep: (direction: StepDirection) => void;
  onShowSlide: (slideIndex: number) => void;
}

/* Every slide of the manuscript on screen, ready for the next one. */
export const SlidesTray = ({
  doc,
  slideIndex,
  liveSlideIndex,
  isLive,
  onStep,
  onShowSlide,
}: SlidesTrayProps) => {
  const rowRef = useKeepInView<HTMLDivElement>(`${doc?.id}:${slideIndex}`);
  if (!doc)
    return (
      <TrayNote>
        No manuscript here yet. Type a title, an author or words from it, and it
        appears in the preview as you type.
      </TrayNote>
    );

  return (
    <>
      <TrayHeader noun="slide" isLive={isLive} onStep={onStep}>
        <span className="truncate pl-1 text-[13.5px] font-bold text-foreground">
          {doc.title}
        </span>
        <span className="ml-1 shrink-0 text-[12px] font-medium text-subtle-foreground @max-lg/follow:hidden">
          {doc.slides.length} {doc.slides.length === 1 ? "slide" : "slides"}
        </span>
      </TrayHeader>
      <div ref={rowRef} className={tileRowClassName}>
        {doc.slides.map((slide, index) => (
          <FollowTile
            key={slide.id}
            heading={slideName(slide, index)}
            tone={
              index === liveSlideIndex
                ? "live"
                : index === slideIndex
                  ? "preview"
                  : undefined
            }
            onClick={() => onShowSlide(index)}
            className={rowTileClassName}
          >
            {slideWords(slide) || "No words"}
          </FollowTile>
        ))}
      </div>
    </>
  );
};
