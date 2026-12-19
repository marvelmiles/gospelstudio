import {
  ImageKind,
  OPS,
  type PDFPageProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PictureCollection } from "../pictureCollection";
import type { PdfPicture } from "./pdfLines";

type Matrix = [number, number, number, number, number, number];

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const MIN_SHARE = 0.05;
const IMAGE_WAIT_MS = 15000;
const JPEG_QUALITY = 0.9;

interface DecodedImage {
  width: number;
  height: number;
  kind?: number;
  data?: Uint8Array | Uint8ClampedArray;
  bitmap?: ImageBitmap;
}

interface DrawnImage {
  source: string | DecodedImage;
  share: number;
  centerY: number;
}

const isMatrix = (value: unknown): value is Matrix =>
  (Array.isArray(value) || ArrayBuffer.isView(value)) &&
  (value as ArrayLike<unknown>).length === 6;

const multiply = (outer: Matrix, inner: Matrix): Matrix => [
  outer[0] * inner[0] + outer[2] * inner[1],
  outer[1] * inner[0] + outer[3] * inner[1],
  outer[0] * inner[2] + outer[2] * inner[3],
  outer[1] * inner[2] + outer[3] * inner[3],
  outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
  outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
];

export interface OperatorList {
  fnArray: ArrayLike<number>;
  argsArray: ArrayLike<unknown[] | null>;
}

/* Every picture is drawn into a 1 by 1 square, so the matrix in force when it is painted tells its size and place. */
const findDrawnImages = (
  { fnArray, argsArray }: OperatorList,
  pageArea: number,
): DrawnImage[] => {
  const images: DrawnImage[] = [];
  const saved: Matrix[] = [];
  let matrix = IDENTITY;

  for (let index = 0; index < fnArray.length; index += 1) {
    const args = argsArray[index] ?? [];
    switch (fnArray[index]) {
      case OPS.save:
        saved.push(matrix);
        break;
      case OPS.restore:
      case OPS.paintFormXObjectEnd:
        matrix = saved.pop() ?? IDENTITY;
        break;
      case OPS.paintFormXObjectBegin:
        saved.push(matrix);
        if (isMatrix(args[0])) matrix = multiply(matrix, args[0]);
        break;
      case OPS.transform:
        if (isMatrix(args)) matrix = multiply(matrix, args);
        break;
      case OPS.paintImageXObject:
      case OPS.paintInlineImageXObject: {
        const [a, b, c, d, , f] = matrix;
        images.push({
          source: args[0] as string | DecodedImage,
          share: Math.abs(a * d - b * c) / pageArea,
          centerY: f + (b + d) / 2,
        });
      }
    }
  }
  return images;
};

const waitForImage = (
  page: PDFPageProxy,
  id: string,
): Promise<DecodedImage | null> =>
  new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), IMAGE_WAIT_MS);
    const store = id.startsWith("g_") ? page.commonObjs : page.objs;
    store.get(id, (image: DecodedImage | null) => {
      window.clearTimeout(timer);
      resolve(image);
    });
  });

const toPixels = ({
  width,
  height,
  kind,
  data,
}: DecodedImage): ImageData | null => {
  if (!data) return null;
  const pixels = new ImageData(width, height);
  const { data: target } = pixels;
  if (kind === ImageKind.RGBA_32BPP) {
    target.set(data.subarray(0, target.length));
    return pixels;
  }
  if (kind === ImageKind.RGB_24BPP) {
    for (let from = 0, to = 0; to < target.length; from += 3, to += 4) {
      target[to] = data[from];
      target[to + 1] = data[from + 1];
      target[to + 2] = data[from + 2];
      target[to + 3] = 255;
    }
    return pixels;
  }
  const rowBytes = (width + 7) >> 3;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const isLight = data[y * rowBytes + (x >> 3)] & (128 >> (x & 7));
      const to = (y * width + x) * 4;
      target.fill(isLight ? 255 : 0, to, to + 3);
      target[to + 3] = 255;
    }
  return pixels;
};

const toJpeg = async (image: DecodedImage): Promise<Uint8Array | null> => {
  const pixels = image.bitmap ? null : toPixels(image);
  const bitmap =
    image.bitmap ?? (pixels ? await createImageBitmap(pixels) : null);
  if (!bitmap) return null;
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0);
  if (pixels) bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
  canvas.width = 0;
  canvas.height = 0;
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
};

export const readPagePictures = async (
  page: PDFPageProxy,
  operators: OperatorList,
  pageArea: number,
  pictures: PictureCollection,
): Promise<PdfPicture[]> => {
  const found: PdfPicture[] = [];
  for (const { source, share, centerY } of findDrawnImages(
    operators,
    pageArea,
  )) {
    if (share < MIN_SHARE) continue;
    const image =
      typeof source === "string" ? await waitForImage(page, source) : source;
    const bytes = image ? await toJpeg(image) : null;
    const id = bytes ? pictures.add("picture.jpg", bytes) : null;
    if (id) found.push({ id, share, centerY });
  }
  return found;
};
