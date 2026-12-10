import {
  estimateQuota,
  saveRecord,
  saveRecords,
  storageState,
  wipeAllStores,
} from "../../lib/storage";
import {
  APP_RESERVE_IDB,
  bytesOf,
  computeStorageInfo,
} from "../../lib/storageStats";
import type { StorageInfo } from "../../lib/storageStats";
import { BACKGROUNDS, BUILT_IN_MEDIA } from "../../data/backgrounds";
import { THEMES } from "../../data/themes";
import { DEFAULT_AUDIO } from "../../data/sounds";
import { seedManuscripts } from "../../data/seed";
import type { SliceCreator } from "../storeTypes";
import { resetStudio } from "../../features/studio/store/productionActions";
import { restartDeviceSync } from "../../features/sync/syncSettings";
import {
  forgetOfflineSaves,
  offlineSavesBytes,
} from "../../features/offline/offlineSavesStore";

const SYSTEM_WRITE = { tracked: false } as const;

export interface StorageSlice {
  storage: StorageInfo | null;

  refreshStorage: () => Promise<StorageInfo | null>;
  freeUpStorage: () => Promise<void>;
  isMemoryFallback: () => boolean;
}

export const createStorageSlice: SliceCreator<StorageSlice> = (set, get) => ({
  storage: null,

  refreshStorage: async () => {
    const estimate = await estimateQuota();
    const state = get();
    const fileBytes =
      state.media.reduce((n, m) => n + (m.size || 0), 0) +
      state.backgrounds.reduce(
        (n, b) => n + (b.blobId === b.id ? b.size || 0 : 0),
        0,
      ) +
      state.audio.reduce((n, a) => n + (a.size || 0), 0);
    const userUsed =
      fileBytes +
      bytesOf(state.manuscripts.filter((m) => !m.builtIn)) +
      bytesOf(state.scriptures) +
      bytesOf(state.media) +
      bytesOf(state.backgrounds.filter((b) => !b.builtIn)) +
      bytesOf(state.audio.filter((a) => !a.builtIn)) +
      bytesOf(state.themes.filter((t) => !t.builtIn)) +
      offlineSavesBytes();
    const backend = storageState.backend || "memory";
    const reserved =
      backend === "indexeddb"
        ? APP_RESERVE_IDB
        : bytesOf(state.manuscripts.filter((m) => m.builtIn)) +
          bytesOf(state.themes.filter((t) => t.builtIn)) +
          4096;
    const info = computeStorageInfo(estimate, userUsed, reserved, backend);
    set({ storage: info });
    return info;
  },

  freeUpStorage: async () => {
    await wipeAllStores();
    forgetOfflineSaves();
    resetStudio();
    const manuscripts = await seedManuscripts();
    await saveRecords("manuscripts", manuscripts, SYSTEM_WRITE);
    for (const theme of THEMES) await saveRecord("themes", theme, SYSTEM_WRITE);
    await saveRecord("prefs", get().prefs, SYSTEM_WRITE);
    await restartDeviceSync();
    set({
      manuscripts,
      scriptures: [],
      media: [],
      builtInMedia: BUILT_IN_MEDIA,
      themes: THEMES,
      backgrounds: BACKGROUNDS,
      audio: DEFAULT_AUDIO,
    });
    get().clearAlert("storage-block");
    get().clearAlert("storage-warn");
    await get().refreshStorage();
  },

  isMemoryFallback: () => storageState.memFallback,
});
