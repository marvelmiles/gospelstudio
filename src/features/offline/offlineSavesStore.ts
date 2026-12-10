import { create } from "zustand";
import { readAllRecords } from "../../lib/storage";

export type OfflineKind =
  | "manuscript"
  | "passage"
  | "media"
  | "background"
  | "sound"
  | "theme"
  | "production"
  | "scene";

/** What the list of offline saves shows; the records and files stay in IndexedDB until restored. */
export interface OfflineSaveSummary {
  id: string;
  kind: OfflineKind;
  itemId: string;
  title: string;
  savedAt: string;
  bytes: number;
  fileCount: number;
}

interface OfflineSavesState {
  saves: OfflineSaveSummary[];
  busyIds: ReadonlySet<string>;
}

export const useOfflineSaves = create<OfflineSavesState>()(() => ({
  saves: [],
  busyIds: new Set(),
}));

/** Bytes the offline copies take, counted towards GospelStudio's storage use. */
export const offlineSavesBytes = (): number =>
  useOfflineSaves
    .getState()
    .saves.reduce((total, save) => total + save.bytes, 0);

export const summaryOf = ({
  id,
  kind,
  itemId,
  title,
  savedAt,
  bytes,
  fileCount,
}: OfflineSaveSummary): OfflineSaveSummary => ({
  id,
  kind,
  itemId,
  title,
  savedAt,
  bytes,
  fileCount,
});

/* Read at start-up, so the offline copies count towards storage from the first check. */
export const loadOfflineSaves = async (): Promise<void> => {
  const records = await readAllRecords<OfflineSaveSummary>(
    "offlineSaves",
  ).catch((): OfflineSaveSummary[] => []);
  useOfflineSaves.setState({
    saves: records
      .map(summaryOf)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt)),
  });
};

export const forgetOfflineSaves = (): void =>
  useOfflineSaves.setState({ saves: [] });
