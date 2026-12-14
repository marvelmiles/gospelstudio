import { useCallback, useMemo, useRef } from "react";

const DIGIT = /^[0-9]$/;

interface HeldKey {
  key: string;
  ctrlKey: boolean;
}

/* Collects digits typed while Ctrl is held and hands over the whole number once it is released, so 12 is not taken for 1. */
export const useTypedNumber = (onTyped: (number: number) => void) => {
  const digits = useRef("");

  const press = useCallback(({ key, ctrlKey }: HeldKey): boolean => {
    if (!ctrlKey || !DIGIT.test(key)) return false;
    digits.current += key;
    return true;
  }, []);

  const release = useCallback(
    ({ key }: HeldKey) => {
      if (key !== "Control" || !digits.current) return;
      const typed = Number(digits.current);
      digits.current = "";
      onTyped(typed);
    },
    [onTyped],
  );

  return useMemo(() => ({ press, release }), [press, release]);
};
