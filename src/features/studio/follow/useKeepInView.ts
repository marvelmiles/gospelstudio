import { useLayoutEffect, useRef, type RefObject } from "react";

/* Scrolls only the list itself, never the page around it, so the item marked data-active stays in sight. */
export const useKeepInView = <T extends HTMLElement>(
  activeKey: string | number | null,
): RefObject<T | null> => {
  const listRef = useRef<T>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('[data-active="true"]');
    if (!list || !item) return;
    const listBox = list.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    list.scrollTo({
      left:
        list.scrollLeft +
        itemBox.left -
        listBox.left -
        (listBox.width - itemBox.width) / 2,
      top: list.scrollTop + itemBox.top - listBox.top,
    });
  }, [activeKey]);

  return listRef;
};
