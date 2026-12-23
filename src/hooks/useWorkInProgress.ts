import { useEffect } from "react";
import { holdWork, type WorkLabel } from "../lib/workInProgress";

/** While active, an app update waits instead of reloading the page, and names this work when it asks the user to finish it. */
export const useWorkInProgress = (
  isActive: boolean,
  label: WorkLabel,
): void => {
  useEffect(() => (isActive ? holdWork(label) : undefined), [isActive, label]);
};
