import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";

const DEFAULT_PAGE_SIZE = 24;
const LOAD_AHEAD_MARGIN = "800px";

export interface IncrementalList<T> {
  visibleItems: T[];
  total: number;
  hasMore: boolean;
  /* True while the next page is being drawn. */
  isLoadingMore: boolean;
  showMore: () => void;
  attachSentinel: (node: HTMLElement | null) => void;
}

/* Enough whole pages to include the item at this index, or none when it is -1. */
export const pagesReaching = (index: number, pageSize: number): number =>
  index < 0 ? 0 : Math.ceil((index + 1) / pageSize) * pageSize;

export const useIncrementalList = <T>(
  items: T[],
  resetKey: string,
  pageSize = DEFAULT_PAGE_SIZE,
  /* An item that must stay drawn, such as the one a link pointed to or the one being edited. */
  keepShownIndex = -1,
): IncrementalList<T> => {
  const [pagedLimit, setLimit] = useState(pageSize);
  const limit = Math.max(pagedLimit, pagesReaching(keepShownIndex, pageSize));
  const [limitKey, setLimitKey] = useState(resetKey);
  const [sentinel, setSentinel] = useState<HTMLElement | null>(null);
  const [isLoadingMore, startLoading] = useTransition();

  if (limitKey !== resetKey) {
    setLimitKey(resetKey);
    setLimit(pageSize);
  }

  const hasMore = items.length > limit;
  /* A transition keeps scrolling smooth while a page of thumbnails is drawn. */
  const showMore = useCallback(
    () =>
      startLoading(() =>
        setLimit(
          (current) =>
            Math.max(current, pagesReaching(keepShownIndex, pageSize)) +
            pageSize,
        ),
      ),
    [pageSize, keepShownIndex],
  );

  /* Observing afresh after every page makes the observer report where the sentinel is now, so pages keep loading while it is still within reach. */
  useEffect(() => {
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) showMore();
      },
      { rootMargin: LOAD_AHEAD_MARGIN },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, hasMore, limit, showMore]);

  const visibleItems = useMemo(() => items.slice(0, limit), [items, limit]);

  return {
    visibleItems,
    total: items.length,
    hasMore,
    isLoadingMore,
    showMore,
    attachSentinel: setSentinel,
  };
};
