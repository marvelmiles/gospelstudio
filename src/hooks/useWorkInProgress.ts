import { useEffect } from "react";
import { holdWork } from "../lib/workInProgress";

/** While active, an app update waits instead of reloading the page. */
export const useWorkInProgress = (isActive: boolean): void => {
  useEffect(() => (isActive ? holdWork() : undefined), [isActive]);
};
