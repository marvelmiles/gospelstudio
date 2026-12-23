import { useCallback, useSyncExternalStore } from "react";

const matches = (query: string): boolean =>
  typeof window !== "undefined" && window.matchMedia(query).matches;

export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => matches(query),
    () => false,
  );
};
