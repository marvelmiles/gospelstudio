import type { ReactNode } from "react";
import { cn } from "../../../lib/utils";

type TileTone = "live" | "preview";

const TONES: Record<TileTone, { tile: string; tag: string; label: string }> = {
  live: {
    tile: "border-destructive bg-destructive/14",
    tag: "bg-destructive",
    label: "Live",
  },
  preview: {
    tile: "border-primary bg-primary/16",
    tag: "bg-primary",
    label: "In preview",
  },
};

interface FollowTileProps {
  heading: string;
  children: ReactNode;
  tone?: TileTone;
  onClick?: () => void;
  className?: string;
}

/* One verse, slide or manuscript in the tray. Without onClick it only shows what was found. */
export const FollowTile = ({
  heading,
  children,
  tone,
  onClick,
  className,
}: FollowTileProps) => {
  const look = tone && TONES[tone];
  const Tile = onClick ? "button" : "div";
  return (
    <Tile
      type={onClick ? "button" : undefined}
      onClick={onClick}
      data-active={Boolean(tone)}
      aria-current={tone ? "true" : undefined}
      className={cn(
        "flex h-full min-w-0 flex-col gap-1 overflow-hidden rounded-[10px] border px-2.5 py-1.75 text-left outline-none",
        onClick &&
          "transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset",
        look ? look.tile : "border-border bg-background",
        className,
      )}
    >
      <span className="flex shrink-0 items-center justify-between gap-1.5">
        <span className="min-w-0 truncate text-[12.5px] font-bold text-foreground">
          {heading}
        </span>
        {look && (
          <span
            className={cn(
              "shrink-0 rounded-sm px-1.5 py-px text-[10.5px] font-bold text-white",
              look.tag,
            )}
          >
            {look.label}
          </span>
        )}
      </span>
      {/* The words sit outside the layout so a long verse never makes the bar taller. They fill the
          height the tile is given and fade out at the bottom, so a taller bar shows more of them. */}
      <span className="relative min-h-4.5 flex-1">
        <span
          className={cn(
            "absolute inset-0 overflow-hidden mask-b-from-70% text-[13px] leading-[1.38]",
            look ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {children}
        </span>
      </span>
    </Tile>
  );
};
