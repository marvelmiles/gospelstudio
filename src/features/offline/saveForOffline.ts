import { toast } from "sonner";
import { packBackupZip } from "../../lib/backup";
import { buildBackup, type BackupSource } from "../../lib/backupPayload";
import { getFileBlob } from "../../lib/fileStore";
import { now, uid } from "../../lib/id";
import {
  isSelectionEmpty,
  resolveSelection,
  selectionFrom,
  type BackupCollection,
  type BackupRecordRef,
} from "../../lib/shareSelection";
import {
  deleteMatchingRecords,
  readAllRecords,
  readRecord,
  saveRecordStrict,
} from "../../lib/storage";
import {
  bytesOf,
  formatBytes,
  WARN_RATIO,
  type StorageInfo,
} from "../../lib/storageStats";
import { backupSourceOf } from "../../store/backupSource";
import { WARN_MSG } from "../../store/helpers";
import { useStore } from "../../store/useStore";
import { duringWork } from "../../lib/workInProgress";
import {
  allProductions,
  loadProductions,
} from "../studio/store/productionActions";
import { flushSave } from "../studio/store/productionStore";
import type { Production } from "../studio/types/production";
import { fetchQueuedFilesNow } from "../sync/syncTransfers";
import {
  summaryOf,
  useOfflineSaves,
  type OfflineKind,
  type OfflineSaveSummary,
} from "./offlineSavesStore";

/*
 * Save for offline keeps a full copy of an item, with every picture, video
 * and sound it needs, inside this browser's IndexedDB. The copy is separate
 * from the live library, so it survives the item being changed, deleted or
 * replaced by sync, and it can be restored without the internet.
 */

const KIND_OF_COLLECTION: Partial<
  Record<BackupCollection, Exclude<OfflineKind, "scene">>
> = {
  manuscripts: "manuscript",
  scriptures: "passage",
  media: "media",
  backgrounds: "background",
  audio: "sound",
  themes: "theme",
  productions: "production",
};

export const OFFLINE_KIND_LABELS: Record<OfflineKind, string> = {
  manuscript: "Manuscript",
  passage: "Passage",
  media: "Image or video",
  background: "Background",
  sound: "Sound",
  theme: "Theme",
  production: "Production",
  scene: "Scene",
};

type OfflineSaveRequest =
  | {
      kind: Exclude<OfflineKind, "scene">;
      itemId: string;
      title: string;
      records: BackupRecordRef[];
    }
  | {
      kind: "scene";
      itemId: string;
      productionId: string;
    };

interface OfflineSaveRecord extends OfflineSaveSummary {
  payload: unknown;
  fileIds: string[];
}

interface OfflineFileRecord {
  id: string;
  saveId: string;
  fileId: string;
  blob: Blob;
}

const UNTRACKED = { tracked: false } as const;
const SAVES_STORE = "offlineSaves";
const FILES_STORE = "offlineFiles";

const saveIdOf = (kind: OfflineKind, itemId: string): string =>
  `${kind}:${itemId}`;

const offlineFileId = (saveId: string, fileId: string): string =>
  `${saveId}|${fileId}`;

const setBusy = (id: string, isBusy: boolean): void =>
  useOfflineSaves.setState((state) => {
    const busyIds = new Set(state.busyIds);
    if (isBusy) busyIds.add(id);
    else busyIds.delete(id);
    return { busyIds };
  });

export type OfflineSaveBlock = "storage" | "no-database" | null;

/* Offline copies take real space, so they stop once 70% of the space GospelStudio may use is taken, and only work where the browser database does. */
export const offlineSaveBlock = (
  storage: StorageInfo | null,
): OfflineSaveBlock => {
  if (!storage) return null;
  if (storage.backend !== "indexeddb") return "no-database";
  if (storage.blocked || storage.pct >= WARN_RATIO) return "storage";
  return null;
};

export const OFFLINE_BLOCK_REASONS: Record<
  Exclude<OfflineSaveBlock, null>,
  string
> = {
  storage:
    "Storage is over 70% full, so Save for offline is off. Free up space to turn it back on.",
  "no-database":
    "This browser isn't letting GospelStudio use its database, so nothing can be saved for offline.",
};

const warnAboutStorage = (): void =>
  useStore.getState().pushAlert(WARN_MSG, "warning", "storage-warn");

const currentSource = async (): Promise<BackupSource> => {
  await loadProductions();
  await flushSave();
  return backupSourceOf(useStore.getState(), allProductions());
};

interface PreparedSave {
  source: BackupSource;
  records: BackupRecordRef[];
  title: string;
}

/* A scene lives inside a production, so its copy is a production holding just that scene, which restores next to the original. */
const prepare = (
  request: OfflineSaveRequest,
  source: BackupSource,
): PreparedSave | null => {
  if (request.kind !== "scene")
    return { source, records: request.records, title: request.title };
  const production = source.productions.find(
    (entry) => entry.id === request.productionId,
  );
  const scene = production?.scenes.find((entry) => entry.id === request.itemId);
  if (!production || !scene) return null;
  const stamp = now();
  const title = `${production.name}: ${scene.name}`;
  const copy: Production = {
    ...production,
    id: uid(),
    name: title,
    scenes: [scene],
    previewSceneId: scene.id,
    program: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
  return {
    source: { ...source, productions: [copy] },
    records: [{ collection: "productions", id: copy.id }],
    title,
  };
};

const removeFilesOf = async (saveId: string): Promise<void> => {
  const files = await readAllRecords<OfflineFileRecord>(FILES_STORE).catch(
    (): OfflineFileRecord[] => [],
  );
  const ids = files
    .filter((file) => file.saveId === saveId)
    .map((file) => file.id);
  if (ids.length > 0)
    await deleteMatchingRecords<OfflineFileRecord>(
      FILES_STORE,
      ids,
      () => true,
    ).catch(() => {});
};

const readFiles = async (
  fileIds: readonly string[],
): Promise<{ fileId: string; blob: Blob }[]> => {
  const files: { fileId: string; blob: Blob }[] = [];
  for (const fileId of fileIds) {
    const blob = await getFileBlob(fileId);
    if (blob) files.push({ fileId, blob });
  }
  return files;
};

/* Copies the item and everything it needs into this browser's database. Files that only the cloud has yet are fetched first. */
const saveForOffline = async (
  request: OfflineSaveRequest,
): Promise<boolean> => {
  const block = offlineSaveBlock(await useStore.getState().refreshStorage());
  if (block) {
    if (block === "storage") warnAboutStorage();
    toast.error(OFFLINE_BLOCK_REASONS[block]);
    return false;
  }

  const prepared = prepare(request, await currentSource());
  if (!prepared) {
    toast.error(
      "That scene could not be found. Save the production and try again.",
    );
    return false;
  }
  const { title } = prepared;
  const selection = selectionFrom(prepared.records);
  if (isSelectionEmpty(resolveSelection(prepared.source, selection))) {
    toast.success(
      `"${title}" comes with GospelStudio, so it is always available offline.`,
    );
    return false;
  }

  const saveId = saveIdOf(request.kind, request.itemId);
  setBusy(saveId, true);
  const progress = toast.loading(`Saving "${title}" for offline...`);
  try {
    const { payload, fileIds } = buildBackup(prepared.source, selection);
    const { missing } = await fetchQueuedFilesNow(fileIds);
    const files = await readFiles(fileIds);
    const bytes =
      bytesOf(payload) +
      files.reduce((total, file) => total + file.blob.size, 0);

    /* Checked again with the real size, so one large save can't carry storage past the limit. */
    const storage = useStore.getState().storage;
    const previous = useOfflineSaves
      .getState()
      .saves.find((save) => save.id === saveId);
    if (
      storage &&
      (storage.userUsed - (previous?.bytes ?? 0) + bytes) / storage.userMax >=
        WARN_RATIO
    ) {
      warnAboutStorage();
      toast.error(
        `"${title}" needs ${formatBytes(bytes)}, which would take storage past 70%. Free up space first.`,
        { id: progress },
      );
      return false;
    }

    await removeFilesOf(saveId);
    for (const file of files)
      await saveRecordStrict<OfflineFileRecord>(
        FILES_STORE,
        {
          id: offlineFileId(saveId, file.fileId),
          saveId,
          fileId: file.fileId,
          blob: file.blob,
        },
        UNTRACKED,
      );
    const record: OfflineSaveRecord = {
      id: saveId,
      kind: request.kind,
      itemId: request.itemId,
      title,
      savedAt: now(),
      bytes,
      fileCount: files.length,
      payload,
      fileIds: files.map((file) => file.fileId),
    };
    await saveRecordStrict(SAVES_STORE, record, UNTRACKED);

    useOfflineSaves.setState((state) => ({
      saves: [
        summaryOf(record),
        ...state.saves.filter((save) => save.id !== saveId),
      ],
    }));
    const after = await useStore.getState().refreshStorage();
    if (offlineSaveBlock(after) === "storage") warnAboutStorage();

    const left = missing === 1 ? "1 file isn't" : `${missing} files aren't`;
    toast.success(
      missing > 0
        ? `Saved "${title}" for offline, but ${left} in this browser yet and couldn't be fetched from the cloud.`
        : `Saved "${title}" for offline in this browser.`,
      { id: progress },
    );
    return true;
  } catch {
    await removeFilesOf(saveId);
    toast.error(
      `"${title}" couldn't be saved for offline. Check your storage and try again.`,
      { id: progress },
    );
    return false;
  } finally {
    setBusy(saveId, false);
  }
};

/* Each list item saves itself, and what it shows or uses, as one offline copy. */
export const saveRecordsForOffline = (
  records: BackupRecordRef[],
  title: string,
  key?: { kind: Exclude<OfflineKind, "scene">; itemId: string },
): Promise<boolean> => {
  const [first] = records;
  if (!first) return Promise.resolve(false);
  return saveForOffline({
    kind: key?.kind ?? KIND_OF_COLLECTION[first.collection] ?? "media",
    itemId: key?.itemId ?? first.id,
    title,
    records,
  });
};

export const saveProductionForOffline = (
  productionId: string,
  name: string,
): Promise<boolean> =>
  saveRecordsForOffline(
    [{ collection: "productions", id: productionId }],
    name,
  );

export const saveSceneForOffline = (
  productionId: string,
  sceneId: string,
): Promise<boolean> =>
  saveForOffline({ kind: "scene", itemId: sceneId, productionId });

export const removeOfflineSave = async (saveId: string): Promise<void> => {
  setBusy(saveId, true);
  try {
    await removeFilesOf(saveId);
    await deleteMatchingRecords<OfflineSaveRecord>(
      SAVES_STORE,
      [saveId],
      () => true,
    );
    useOfflineSaves.setState((state) => ({
      saves: state.saves.filter((save) => save.id !== saveId),
    }));
    const store = useStore.getState();
    const after = await store.refreshStorage();
    if (after?.level === "ok") store.clearAlert("storage-warn");
  } finally {
    setBusy(saveId, false);
  }
};

/* Brings the saved copy back into the library. Where the item still exists, the saved version replaces it. */
export const restoreOfflineSave = async (saveId: string): Promise<boolean> => {
  const record = await readRecord<OfflineSaveRecord>(SAVES_STORE, saveId);
  if (!record) return false;
  setBusy(saveId, true);
  try {
    const readOfflineFile = async (fileId: string): Promise<Blob | null> => {
      const file = await readRecord<OfflineFileRecord>(
        FILES_STORE,
        offlineFileId(saveId, fileId),
      );
      return file?.blob ?? null;
    };
    const zip = await packBackupZip(
      record.payload,
      record.fileIds,
      undefined,
      readOfflineFile,
    );
    const result = await duringWork("bringing back an offline copy", () =>
      useStore
        .getState()
        .importData(
          new File([zip], `${saveId}.zip`, { type: "application/zip" }),
          "merge-imported",
        ),
    );
    if (result.ok) toast.success(`Restored "${record.title}".`);
    else toast.error(`"${record.title}" couldn't be restored.`);
    return result.ok;
  } catch {
    toast.error(`"${record.title}" couldn't be restored.`);
    return false;
  } finally {
    setBusy(saveId, false);
  }
};
