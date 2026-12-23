import { useEffect, useState } from "react";
import type { BibleVersionId } from "../../../types";
import type { ScriptureSelection } from "../../bible/lib/scripturePassage";
import type { PassageTarget } from "./lib/passageQuery";
import { readPassage } from "./lib/passageSteps";

interface FoundPassage {
  key: string;
  selection: ScriptureSelection | null;
  error: string | null;
}

export interface PassageSelection {
  /** The last passage read, kept while the next one loads so the Preview never flickers. */
  selection: ScriptureSelection | null;
  isCurrent: boolean;
  error: string | null;
}

export const usePassageSelection = (
  version: BibleVersionId,
  target: PassageTarget | null,
): PassageSelection => {
  const [found, setFound] = useState<FoundPassage | null>(null);
  const key = target
    ? [
        version,
        target.book.id,
        target.chapter,
        target.verseStart,
        target.verseEnd,
      ].join(":")
    : null;

  useEffect(() => {
    if (!target || !key) return;
    let isStale = false;
    const settle = (
      selection: ScriptureSelection | null,
      error: string | null,
    ) => {
      if (!isStale) setFound({ key, selection, error });
    };
    readPassage(version, target).then(
      (selection) => settle(selection, null),
      (error: Error) => settle(null, error.message),
    );
    return () => {
      isStale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key names everything in target
  }, [version, key]);

  if (!key) return { selection: null, isCurrent: false, error: null };
  const isCurrent = found?.key === key;
  return {
    selection: found?.selection ?? null,
    isCurrent,
    error: isCurrent ? found.error : null,
  };
};
