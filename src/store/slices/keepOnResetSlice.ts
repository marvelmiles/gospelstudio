import type { LibraryMark } from "../../types";
import { keepMark } from "../../lib/libraryMarks";
import {
  canKeep,
  keepLimitFor,
  keptCount,
  type KeepableKind,
  type KeepableLibrary,
} from "../../lib/keepOnReset";
import { PLANS } from "../../contracts/billingContract";
import { useBillingStore } from "../../features/billing/billingStore";
import { useProductionStore } from "../../features/studio/store/productionStore";
import {
  loadProductions,
  setProductionKept,
} from "../../features/studio/store/productionActions";
import type { Getter, SliceCreator } from "../storeTypes";

export interface KeepOnResetSlice {
  toggleKeepOnReset: (kind: KeepableKind, id: string) => Promise<void>;
}

interface KeepTarget {
  name: string;
  kept: boolean;
  write: (keepOnReset: true | undefined, mark: LibraryMark) => Promise<void>;
}

/* The Studio keeps productions in a store of its own. */
export const keepableLibraryOf = (
  state: Omit<KeepableLibrary, "productions">,
): KeepableLibrary => ({
  manuscripts: state.manuscripts,
  themes: state.themes,
  scriptures: state.scriptures,
  media: state.media,
  productions: useProductionStore.getState().productions,
});

const keepTarget = (
  get: Getter,
  kind: KeepableKind,
  id: string,
): KeepTarget | null => {
  const state = get();
  switch (kind) {
    case "manuscript": {
      const manuscript = state.manuscripts.find((m) => m.id === id);
      if (!manuscript || !canKeep(manuscript)) return null;
      return {
        name: manuscript.title,
        kept: Boolean(manuscript.keepOnReset),
        write: async (keepOnReset, mark) => {
          state.upsertManuscript({ ...manuscript, keepOnReset, mark });
        },
      };
    }
    case "theme": {
      const theme = state.themes.find((t) => t.id === id);
      if (!theme || !canKeep(theme)) return null;
      return {
        name: theme.name,
        kept: Boolean(theme.keepOnReset),
        write: async (keepOnReset, mark) =>
          state.upsertTheme({ ...theme, keepOnReset, mark }, { touch: false }),
      };
    }
    case "scripture": {
      const passage = state.scriptures.find((s) => s.id === id);
      if (!passage || !canKeep(passage)) return null;
      return {
        name: passage.title,
        kept: Boolean(passage.keepOnReset),
        write: async (keepOnReset, mark) => {
          state.upsertScripture({ ...passage, keepOnReset, mark });
        },
      };
    }
    case "media": {
      const item = state.media.find((m) => m.id === id);
      if (!item || !canKeep(item)) return null;
      return {
        name: item.name,
        kept: Boolean(item.keepOnReset),
        write: async (keepOnReset, mark) => {
          state.updateMedia(item.id, { keepOnReset, mark }, { touch: false });
        },
      };
    }
    case "production": {
      const production = useProductionStore
        .getState()
        .productions.find((p) => p.id === id);
      if (!production) return null;
      return {
        name: production.name,
        kept: Boolean(production.keepOnReset),
        write: (keepOnReset) => setProductionKept(id, Boolean(keepOnReset)),
      };
    }
  }
};

export const currentKeepLimit = (): number =>
  keepLimitFor(useBillingStore.getState().overview?.plan);

export const createKeepOnResetSlice: SliceCreator<KeepOnResetSlice> = (
  _set,
  get,
) => ({
  toggleKeepOnReset: async (kind, id) => {
    await loadProductions().catch(() => undefined);
    const target = keepTarget(get, kind, id);
    if (!target) return;

    const keeping = !target.kept;
    const limit = currentKeepLimit();
    if (keeping && keptCount(keepableLibraryOf(get())) >= limit) {
      const plan = PLANS[useBillingStore.getState().overview?.plan ?? "free"];
      get().pushToast(
        `The ${plan.name} plan keeps ${limit} items through a reset. Stop keeping one first.`,
        "error",
      );
      return;
    }

    try {
      await target.write(keeping ? true : undefined, keepMark(keeping));
    } catch {
      get().pushToast(`${target.name} could not be changed.`, "error");
      return;
    }
    get().pushToast(
      keeping
        ? `${target.name} will survive a reset.`
        : `${target.name} will no longer survive a reset.`,
    );
  },
});
