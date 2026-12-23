import type { IncrementalList } from "../../hooks/useIncrementalList";
import { LoadingMore } from "./LoadingMore";

interface LoadMoreFooterProps<T> {
  list: IncrementalList<T>;
  noun: string;
  className?: string;
}

/* Sits under a long list. Reaching it loads the next page. */
export const LoadMoreFooter = <T,>({
  list: { visibleItems, total, hasMore, isLoadingMore, attachSentinel },
  noun,
  className,
}: LoadMoreFooterProps<T>) =>
  hasMore ? (
    <LoadingMore
      ref={attachSentinel}
      shown={visibleItems.length}
      total={total}
      noun={noun}
      isBusy={isLoadingMore}
      className={className}
    />
  ) : null;
