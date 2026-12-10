import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FileLink } from "@/contracts/syncContract";
import { downloadFile, resetDirectDownloads } from "./syncApi";

const mocks = vi.hoisted(() => ({
  link: null as FileLink | Error,
  apiCalls: [] as string[],
}));

vi.mock("../account/api/authorizedApi", () => ({
  callAccountApi: ({ path }: { path: string }) => {
    mocks.apiCalls.push(path);
    return mocks.link instanceof Error
      ? Promise.reject(mocks.link)
      : Promise.resolve(mocks.link);
  },
  sendAccountRequest: ({ path }: { path: string }) => {
    mocks.apiCalls.push(path);
    return Promise.resolve(new Response(new Uint8Array([9, 9])));
  },
}));

const LINK: FileLink = {
  url: "https://files.example/gospelstudio/acc/sync-files/photo-1-abc?X-Amz-Expires=600",
  expiresAt: "2026-12-08T10:10:00.000Z",
};

const download = (signal = new AbortController().signal) =>
  downloadFile({
    fileId: "photo-1",
    contentType: "image/png",
    signal,
    onProgress: () => {},
  });

const bytesOf = async (blob: Blob) => [
  ...new Uint8Array(await blob.arrayBuffer()),
];

let storage: ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetDirectDownloads();
  mocks.apiCalls = [];
  mocks.link = LINK;
  storage = vi.fn(() => Promise.resolve(new Response(new Uint8Array([1, 2]))));
  vi.stubGlobal("fetch", storage);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("downloading a synced file", () => {
  it("fetches it straight from storage with the link, without credentials", async () => {
    const blob = await download();
    expect(await bytesOf(blob)).toEqual([1, 2]);
    expect(blob.type).toBe("image/png");
    expect(mocks.apiCalls).toEqual(["/v1/sync/files/photo-1/link"]);
    expect(storage).toHaveBeenCalledWith(
      LINK.url,
      expect.objectContaining({ credentials: "omit" }),
    );
  });

  it("downloads through the API when the file has no link", async () => {
    mocks.link = null;
    expect(await bytesOf(await download())).toEqual([9, 9]);
    expect(storage).not.toHaveBeenCalled();
    expect(mocks.apiCalls).toEqual([
      "/v1/sync/files/photo-1/link",
      "/v1/sync/files/photo-1",
    ]);
  });

  it("downloads through the API when asking for a link fails", async () => {
    mocks.link = new Error("An older account service");
    expect(await bytesOf(await download())).toEqual([9, 9]);
  });

  it("downloads through the API when storage answers with an error", async () => {
    storage.mockResolvedValueOnce(new Response("Expired", { status: 403 }));
    expect(await bytesOf(await download())).toEqual([9, 9]);
  });

  it("stops trying storage for this page once it refuses the page", async () => {
    storage.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await bytesOf(await download())).toEqual([9, 9]);
    mocks.apiCalls = [];
    expect(await bytesOf(await download())).toEqual([9, 9]);
    expect(mocks.apiCalls).toEqual(["/v1/sync/files/photo-1"]);
    expect(storage).toHaveBeenCalledTimes(1);
  });

  it("stops when the download is cancelled instead of falling back", async () => {
    const controller = new AbortController();
    storage.mockImplementationOnce(() => {
      controller.abort();
      return Promise.reject(new DOMException("Aborted", "AbortError"));
    });
    await expect(download(controller.signal)).rejects.toThrow("Aborted");
    expect(mocks.apiCalls).toEqual(["/v1/sync/files/photo-1/link"]);
  });
});
