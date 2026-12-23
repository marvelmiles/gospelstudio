import type { Ref } from "react";
import { cn } from "../../lib/utils";
import { formatCount } from "../../lib/formatNumber";
import { AppIconLoader } from "./AppIconLoader";

interface LoadingMoreProps {
  shown: number;
  total: number;
  noun: string;
  isBusy?: boolean;
  ref?: Ref<HTMLDivElement>;
  className?: string;
}

/* The end of a list that loads more as you reach it: the spinning app icon and how much is showing so far. */
export const LoadingMore = ({
  shown,
  total,
  noun,
  isBusy = false,
  ref,
  className,
}: LoadingMoreProps) => (
  <div
    ref={ref}
    aria-busy={isBusy}
    className={cn(
      "mt-5 flex flex-col items-center gap-2 text-center",
      className,
    )}
  >
    <AppIconLoader size={26} label={`Loading more ${noun}`} />
    <p className="m-0 text-[12px] text-muted-foreground" aria-live="polite">
      Showing {formatCount(shown)} of {formatCount(total)} {noun}
    </p>
  </div>
);
