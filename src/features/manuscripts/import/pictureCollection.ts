const PICTURE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  gif: "image/gif",
  bmp: "image/bmp",
  webp: "image/webp",
};

const extensionOf = (path: string): string =>
  path.split(".").pop()?.toLowerCase() ?? "";

const contentKey = (bytes: Uint8Array): string => {
  let high = 0xdeadbeef;
  let low = 0x41c6ce57;
  for (const byte of bytes) {
    high = Math.imul(high ^ byte, 2654435761);
    low = Math.imul(low ^ byte, 1597334677);
  }
  return `${bytes.length}-${high >>> 0}-${low >>> 0}`;
};

/** Keeps each picture of a document once, however many slides show it. */
export class PictureCollection {
  readonly files = new Map<string, File>();
  private readonly unreadable = new Set<string>();

  get unreadableCount(): number {
    return this.unreadable.size;
  }

  add(path: string, bytes: Uint8Array): string | null {
    const extension = extensionOf(path);
    const type = PICTURE_TYPES[extension];
    if (!type) {
      this.unreadable.add(path);
      return null;
    }
    const id = contentKey(bytes);
    if (!this.files.has(id))
      this.files.set(
        id,
        new File([bytes as BlobPart], `${id}.${extension}`, { type }),
      );
    return id;
  }
}
