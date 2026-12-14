import { useSyncExternalStore } from "react";

let loads = 0;
const listeners = new Set<() => void>();

if (typeof document !== "undefined" && "fonts" in document)
  document.fonts.addEventListener("loadingdone", () => {
    loads += 1;
    listeners.forEach((listener) => listener());
  });

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const loadCount = (): number => loads;

/* Words measured before their font arrives are only estimates, so whatever was sized from them is worked out again when this changes. */
export const useFontLoadCount = (): number =>
  useSyncExternalStore(subscribe, loadCount, loadCount);
