import type { ReactNode } from "react";
import type { Background, Slide, SlideDeckDoc, Theme } from "../../types";
import { cn } from "../../lib/utils";
import { resolveLineStyle, resolveStyle } from "../../lib/resolve";
import { useBackgroundView } from "../../hooks/useBackgroundView";
import { SlideCanvas } from "../../components/SlideCanvas";

export interface SlideShortcutBadge {
  label: string;
  title: string;
  /** Letters for parts of a song stand out from verse numbers. */
  highlight?: boolean;
}

const ShortcutBadge = ({ label, title, highlight }: SlideShortcutBadge) => (
  <span
    title={title}
    className="inline-flex items-center gap-0.5 whitespace-nowrap"
  >
    <span
      className={cn(
        "inline-flex items-center rounded-[3px] border border-b-2 px-1 py-px font-mono text-[8px] leading-[1.4] font-extrabold tracking-[0.2px]",
        highlight
          ? "border-primary bg-foreground/8 text-primary"
          : "border-white/30 bg-white/15 text-white",
      )}
    >
      Ctrl
    </span>
    <span
      className={cn(
        "font-mono text-[9px] font-extrabold",
        highlight ? "text-primary" : "text-white/70",
      )}
    >
      +{label}
    </span>
  </span>
);

interface SlideThumbnailProps {
  slide: Slide;
  doc: SlideDeckDoc;
  theme: Theme;
  bgMap: Record<string, Background>;
  selected: boolean;
  badges: SlideShortcutBadge[];
  /** Shown in place of the badges' left side, such as a Live tag. */
  status?: ReactNode;
}

/* A slide as the editor's slide list draws it: the picture, its label and its Ctrl shortcuts. */
export const SlideThumbnail = ({
  slide,
  doc,
  theme,
  bgMap,
  selected,
  badges,
  status,
}: SlideThumbnailProps) => {
  const background = useBackgroundView(slide, doc, theme, bgMap);
  return (
    <div className="min-w-0 flex-1">
      <SlideCanvas
        slide={slide}
        bg={background.background}
        bgImage={background.image}
        bgVideo={background.video}
        style={resolveStyle(slide, doc, theme)}
        lineStyles={slide.lines.map((_, i) =>
          resolveLineStyle(slide, i, doc, theme),
        )}
        showLabel={false}
        radius={7}
      />
      <div className="mt-1.25 flex items-center justify-between gap-1">
        <div
          className={cn(
            "flex min-w-0 items-center gap-1.5 text-[11px]",
            selected ? "text-primary" : "text-muted-foreground",
          )}
        >
          {status}
          <span className="min-w-0 truncate">{slide.label}</span>
        </div>
        {badges.length > 0 && (
          <div className="flex shrink-0 gap-1.25">
            {badges.map((badge) => (
              <ShortcutBadge key={badge.label} {...badge} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
