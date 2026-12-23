import type { ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useKeepInView } from "./useKeepInView";

export interface FollowChip {
  key: string | number;
  label: ReactNode;
  title: string;
  isActive?: boolean;
  onPick: () => void;
}

interface FollowChipsProps {
  label: string;
  chips: FollowChip[];
  isTall?: boolean;
  className?: string;
}

export const FollowChips = ({
  label,
  chips,
  isTall,
  className,
}: FollowChipsProps) => {
  const activeKey = chips.find((chip) => chip.isActive)?.key ?? null;
  const listRef = useKeepInView<HTMLDivElement>(activeKey);

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex min-w-0 shrink-0 items-start gap-2", className)}
    >
      <span className="w-15 shrink-0 pt-1 text-[12px] font-semibold text-subtle-foreground">
        {label}
      </span>
      <div
        ref={listRef}
        className={cn(
          "flex min-w-0 flex-1 gap-1",
          isTall
            ? "max-h-14 flex-wrap overflow-y-auto low:[scrollbar-width:none] low:flex-nowrap low:overflow-x-auto low:overflow-y-hidden"
            : "[scrollbar-width:none] overflow-x-auto",
        )}
      >
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            title={chip.title}
            data-active={chip.isActive}
            aria-pressed={chip.isActive}
            onClick={chip.onPick}
            className={cn(
              "h-6.5 min-w-8 shrink-0 rounded-[7px] border px-2 text-[12px] font-semibold tabular-nums transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset",
              chip.isActive
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-secondary text-muted-foreground hover:border-primary hover:text-foreground",
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
};
