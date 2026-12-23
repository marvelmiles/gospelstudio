import { useEffect, useState, type KeyboardEvent } from "react";

/* Put this on every button the keys can reach. Disabled ones are skipped. */
export const PICK_OPTION = { "data-pick": true } as const;

const ENABLED_OPTION = "[data-pick]:not(:disabled)";

/* For the element holding the options: rings the one Enter would choose. */
export const PICK_ACTIVE_CLASS =
  "[&_[data-pick][data-active]]:ring-2 [&_[data-pick][data-active]]:ring-primary [&_[data-pick][data-active]]:ring-inset";

export interface PickerKeys {
  /* Ref callback for the element holding the options. */
  attachList: (node: HTMLElement | null) => void;
  /* For the search box: up and down move the ring, Enter chooses. */
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

const enabledOptions = (list: HTMLElement | null): HTMLElement[] =>
  list ? [...list.querySelectorAll<HTMLElement>(ENABLED_OPTION)] : [];

/*
 * Lets a search box drive the results under it, so you can type, check the ringed result and press Enter.
 * The first result is ringed after each new search. Options are found in the page rather than passed in,
 * because results arrive from several places and some only switch on once their verses have loaded.
 */
export const usePickerKeys = (resetKey: string): PickerKeys => {
  const [list, setList] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  const [activeKey, setActiveKey] = useState(resetKey);

  if (activeKey !== resetKey) {
    setActiveKey(resetKey);
    setActive(0);
  }

  useEffect(() => {
    if (!list) return;
    const mark = () => {
      const options = enabledOptions(list);
      const target = options[Math.min(active, options.length - 1)];
      for (const option of list.querySelectorAll<HTMLElement>("[data-pick]"))
        option.toggleAttribute("data-active", option === target);
    };
    mark();
    const observer = new MutationObserver(mark);
    observer.observe(list, {
      childList: true,
      subtree: true,
      attributeFilter: ["disabled"],
    });
    return () => observer.disconnect();
  }, [list, active]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const options = enabledOptions(list);
      if (options.length === 0) return;
      event.preventDefault();
      const last = options.length - 1;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = Math.max(0, Math.min(Math.min(active, last) + step, last));
      options[next].scrollIntoView({ block: "nearest" });
      setActive(next);
      return;
    }
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    const chosen = list?.querySelector<HTMLElement>("[data-pick][data-active]");
    if (!chosen) return;
    event.preventDefault();
    chosen.click();
  };

  return { attachList: setList, onKeyDown };
};
