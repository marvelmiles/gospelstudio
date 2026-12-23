import { useCallback, useEffect } from "react";
import { Shield, ShieldCheck } from "lucide-react";
import { useStore } from "../../store/useStore";
import {
  canKeep,
  keepLimitFor,
  keptCount,
  keptOf,
  type Keepable,
  type KeepableKind,
} from "../../lib/keepOnReset";
import { useBillingStore } from "../../features/billing/billingStore";
import { useProductionStore } from "../../features/studio/store/productionStore";
import { loadProductions } from "../../features/studio/store/productionActions";
import type { MenuItem } from "./menuItem";

export interface KeepableItem extends Keepable {
  id: string;
}

interface KeepOnResetState {
  available: boolean;
  kept: boolean;
  full: boolean;
  title: string;
  toggle: () => void;
}

/* Items kept so far, of every kind, and how many the plan allows. */
export const useKeepSlots = (): { used: number; limit: number } => {
  const inLibrary = useStore((s) =>
    keptCount({
      manuscripts: s.manuscripts,
      themes: s.themes,
      scriptures: s.scriptures,
      media: s.media,
      productions: [],
    }),
  );
  const inStudio = useProductionStore((s) => keptOf(s.productions).length);
  const limit = useBillingStore((s) => keepLimitFor(s.overview?.plan));

  useEffect(() => {
    void loadProductions().catch(() => undefined);
  }, []);

  return { used: inLibrary + inStudio, limit };
};

/* For lists: one call per list, then one menu entry per item. */
const useKeepOnResetStates = (): ((
  kind: KeepableKind,
  item: KeepableItem,
) => KeepOnResetState) => {
  const { used, limit } = useKeepSlots();
  const toggleKeepOnReset = useStore((s) => s.toggleKeepOnReset);

  return useCallback(
    (kind, item) => {
      const kept = Boolean(item.keepOnReset);
      const full = !kept && used >= limit;
      return {
        available: canKeep(item),
        kept,
        full,
        title: kept
          ? "Kept: survives a reset. Click to stop keeping it."
          : full
            ? `All ${limit} keep-on-reset slots on your plan are used. Stop keeping another item first.`
            : `Keep on reset: survives "Reset App to Defaults" (${used} of ${limit} used).`,
        toggle: () => void toggleKeepOnReset(kind, item.id),
      };
    },
    [used, limit, toggleKeepOnReset],
  );
};

export const useKeepOnResetState = (
  kind: KeepableKind,
  item: KeepableItem,
): KeepOnResetState => useKeepOnResetStates()(kind, item);

const keepOnResetMenuItem = (state: KeepOnResetState): MenuItem | null =>
  state.available
    ? {
        label: state.kept ? "Stop keeping on reset" : "Keep on reset",
        icon: state.kept ? ShieldCheck : Shield,
        disabled: state.full,
        title: state.title,
        onClick: state.toggle,
      }
    : null;

/* For lists: builds the Keep on reset entry for any item, with the slots counted once. */
export const useKeepOnResetMenu = (): ((
  kind: KeepableKind,
  item: KeepableItem,
) => MenuItem | null) => {
  const stateOf = useKeepOnResetStates();
  return useCallback(
    (kind, item) => keepOnResetMenuItem(stateOf(kind, item)),
    [stateOf],
  );
};

export const useKeepOnResetAction = (
  kind: KeepableKind,
  item: KeepableItem,
): MenuItem | null => keepOnResetMenuItem(useKeepOnResetState(kind, item));
