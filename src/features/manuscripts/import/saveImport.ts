import { analyticsKey, trackEvent } from "../../../lib/analytics/trackEvent";
import { blockWrite } from "../../../store/helpers";
import { useStore } from "../../../store/useStore";
import {
  applyPictures,
  pictureIdsOf,
  type StoredPicture,
} from "./applyPictures";
import type { ManuscriptPlan } from "./planManuscripts";
import type { SourceDocument } from "./sourceDocument";

export interface DocumentToSave {
  name: string;
  document: SourceDocument;
  plans: ManuscriptPlan[];
}

export interface SaveProgress {
  fileIndex: number;
  fileCount: number;
}

interface SaveOptions {
  onProgress: (progress: SaveProgress) => void;
  isStopped: () => boolean;
}

export interface SaveResult {
  savedCount: number;
  arePicturesMissing: boolean;
}

const storePicture = async (
  file: File,
  name: string,
): Promise<StoredPicture | null> => {
  const { uploadMedia, attachImageBackground } = useStore.getState();
  const mediaId = await uploadMedia("image", file, name);
  if (!mediaId) return null;
  const backgroundId = attachImageBackground(mediaId);
  return backgroundId ? { mediaId, backgroundId } : null;
};

/** Saves each file's pictures, then its manuscripts, so stopping part way leaves whole manuscripts behind. */
export const saveImport = async (
  documents: DocumentToSave[],
  { onProgress, isStopped }: SaveOptions,
): Promise<SaveResult> => {
  const result: SaveResult = { savedCount: 0, arePicturesMissing: false };
  if (blockWrite(useStore.getState)) return result;

  for (const [fileIndex, { name, document, plans }] of documents.entries()) {
    if (isStopped()) break;
    onProgress({ fileIndex, fileCount: documents.length });

    const stored = new Map<string, StoredPicture>();
    const pictureIds = [...new Set(plans.flatMap(pictureIdsOf))];
    for (const [index, id] of pictureIds.entries()) {
      if (isStopped() || result.arePicturesMissing) break;
      const file = document.pictures.get(id);
      const picture = file
        ? await storePicture(
            file,
            pictureIds.length > 1 ? `${name} ${index + 1}` : name,
          )
        : null;
      if (picture) stored.set(id, picture);
      else result.arePicturesMissing = true;
    }
    if (isStopped()) break;
    if (pictureIds.length > stored.size) result.arePicturesMissing = true;

    const manuscripts = plans.map((plan) => applyPictures(plan, stored));
    if (!useStore.getState().addManuscripts(manuscripts)) break;
    result.savedCount += manuscripts.length;
    trackEvent("Manuscript Created", {
      dedupeKey: analyticsKey("manuscript", manuscripts[0].id),
    });
  }
  return result;
};
