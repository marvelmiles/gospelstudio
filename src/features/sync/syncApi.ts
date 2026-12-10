import { z } from "zod";
import {
  FALLBACK_FILE_CONTENT_TYPE,
  SYNC_CHANGES_PATH,
  SYNC_HEADERS,
  SYNC_PUSH_PATH,
  changesResponseSchema,
  fileLinkSchema,
  pushResponseSchema,
  pushResultSchema,
  syncFileLinkPath,
  syncFilePath,
  type ChangesPage,
  type LocalChange,
  type PushResult,
} from "@/contracts/syncContract";
import { APP_NAME } from "../../../app.config";
import { ApiRequestError } from "../../lib/jsonApi";
import {
  callAccountApi,
  sendAccountRequest,
} from "../account/api/authorizedApi";

const uploadResponseSchema = z.object({ data: pushResultSchema });

export const pushChanges = async (
  deviceId: string,
  changes: LocalChange[],
  signal: AbortSignal,
): Promise<PushResult[]> =>
  (
    await callAccountApi({
      path: SYNC_PUSH_PATH,
      method: "POST",
      body: { deviceId, changes },
      dataSchema: pushResponseSchema,
      signal,
    })
  ).results;

export const fetchChanges = (
  after: number,
  signal: AbortSignal,
): Promise<ChangesPage> =>
  callAccountApi({
    path: `${SYNC_CHANGES_PATH}?after=${after}`,
    dataSchema: changesResponseSchema,
    signal,
  });

export interface FileUpload {
  fileId: string;
  blob: Blob;
  deviceId: string;
  changedAt: string;
  signal: AbortSignal;
}

export const uploadFile = async ({
  fileId,
  blob,
  deviceId,
  changedAt,
  signal,
}: FileUpload): Promise<PushResult> => {
  const response = await sendAccountRequest({
    path: syncFilePath(fileId),
    method: "PUT",
    headers: {
      "Content-Type": blob.type || FALLBACK_FILE_CONTENT_TYPE,
      [SYNC_HEADERS.deviceId]: deviceId,
      [SYNC_HEADERS.changedAt]: changedAt,
    },
    body: blob,
    signal,
  });
  const parsed = uploadResponseSchema.safeParse(await response.json());
  if (!parsed.success)
    throw new ApiRequestError(
      "invalid_response",
      "The account service sent an upload answer this page can't read.",
      response.status,
    );
  return parsed.data.data;
};

export type ByteProgress = (loadedBytes: number) => void;

type ByteChunk = Uint8Array<ArrayBuffer>;

const readWithProgress = async (
  body: ReadableStream<ByteChunk>,
  onProgress: ByteProgress,
): Promise<ByteChunk[]> => {
  const reader = body.getReader();
  const chunks: ByteChunk[] = [];
  let loadedBytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return chunks;
    chunks.push(value);
    loadedBytes += value.byteLength;
    onProgress(loadedBytes);
  }
};

export interface FileDownload {
  fileId: string;
  contentType: string;
  signal: AbortSignal;
  onProgress: ByteProgress;
}

const blobOf = async (
  response: Response,
  contentType: string,
  onProgress: ByteProgress,
): Promise<Blob> => {
  const parts = response.body
    ? await readWithProgress(response.body, onProgress)
    : [await response.arrayBuffer()];
  return new Blob(parts, { type: contentType });
};

/* Set once file storage turns this page's requests away (usually a missing CORS rule), so later files go straight to the API instead of failing twice. */
let directDownloadsRefused = false;

/* A short-lived link lets the file come straight from storage, so its bytes skip the account service. Null means: download it through the API instead. */
const downloadDirectly = async ({
  fileId,
  contentType,
  signal,
  onProgress,
}: FileDownload): Promise<Blob | null> => {
  if (directDownloadsRefused) return null;
  let link;
  try {
    link = await callAccountApi({
      path: syncFileLinkPath(fileId),
      dataSchema: fileLinkSchema,
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    return null;
  }
  if (!link) return null;

  let response: Response;
  try {
    response = await fetch(link.url, {
      signal,
      credentials: "omit",
      cache: "no-store",
    });
  } catch (error) {
    if (signal.aborted) throw error;
    directDownloadsRefused = true;
    console.warn(
      `[${APP_NAME}] File storage could not be reached directly, so files download through the account service for now.`,
      error,
    );
    return null;
  }
  if (!response.ok) return null;
  return blobOf(response, contentType, onProgress);
};

export const downloadFile = async (download: FileDownload): Promise<Blob> => {
  const direct = await downloadDirectly(download);
  if (direct) return direct;
  const response = await sendAccountRequest({
    path: syncFilePath(download.fileId),
    method: "GET",
    signal: download.signal,
  });
  return blobOf(response, download.contentType, download.onProgress);
};

/** For tests: forget that file storage refused this page. */
export const resetDirectDownloads = (): void => {
  directDownloadsRefused = false;
};
