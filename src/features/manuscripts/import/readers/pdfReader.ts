import {
  PDFWorker,
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import { buildFlowBlocks } from "../flowBlocks";
import { PictureCollection } from "../pictureCollection";
import { buildSlideBlocks } from "../slideBlocks";
import {
  UnreadableDocumentError,
  type SourceDocument,
} from "../sourceDocument";
import {
  flowParagraphs,
  joinPieces,
  slideTexts,
  type PdfPageContent,
  type PdfTextPiece,
} from "./pdfLines";
import { readPagePictures } from "./pdfPictures";

const BOLD_FONT = /bold|black|heavy|semibold/i;

interface PageContent extends PdfPageContent {
  isWide: boolean;
}

const isBoldFont = (page: PDFPageProxy, fontId: string): boolean => {
  if (!page.commonObjs.has(fontId)) return false;
  const font: { name?: string; bold?: boolean } | null =
    page.commonObjs.get(fontId);
  return Boolean(font?.bold) || BOLD_FONT.test(font?.name ?? "");
};

const readPage = async (
  page: PDFPageProxy,
  pictures: PictureCollection,
): Promise<PageContent> => {
  const { width, height } = page.getViewport({ scale: 1 });
  const operators = await page.getOperatorList();
  const { items } = await page.getTextContent();
  const pieces = items.flatMap((item): PdfTextPiece[] => {
    if (!("str" in item)) return [];
    const [a, b, c, d, x, y] = item.transform as number[];
    const isUpright = Math.abs(b) <= Math.abs(a) * 0.1;
    if (!isUpright) return [];
    return [
      {
        text: item.str,
        x,
        y,
        width: item.width,
        size: Math.hypot(c, d),
        bold: isBoldFont(page, item.fontName),
      },
    ];
  });
  return {
    lines: joinPieces(pieces),
    pictures: await readPagePictures(page, operators, width * height, pictures),
    isWide: width > height,
  };
};

const openPdf = async (
  bytes: Uint8Array,
  worker: PDFWorker,
): Promise<PDFDocumentProxy> => {
  try {
    return await getDocument({ data: bytes, worker, disableFontFace: true })
      .promise;
  } catch (error) {
    throw new UnreadableDocumentError(
      error instanceof Error && error.name === "PasswordException"
        ? "This PDF is locked with a password. Save it again without one and upload it."
        : "This PDF is damaged and can't be opened.",
    );
  }
};

const largestPicture = ({ pictures }: PageContent): string | null =>
  [...pictures].sort((a, b) => b.share - a.share)[0]?.id ?? null;

export const readPdf = async (bytes: Uint8Array): Promise<SourceDocument> => {
  const port = new Worker(new URL("./pdf.worker.ts", import.meta.url), {
    type: "module",
  });
  const worker = PDFWorker.create({ port });
  try {
    const document = await openPdf(bytes, worker);
    const pictures = new PictureCollection();
    const pages: PageContent[] = [];
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      pages.push(await readPage(page, pictures));
      page.cleanup();
    }

    const isSlideshow =
      pages.filter((page) => page.isWide).length > pages.length / 2;
    return {
      layout: isSlideshow ? "slides" : "flow",
      ...(isSlideshow
        ? buildSlideBlocks(
            pages.map((page) => ({
              texts: slideTexts(page.lines),
              picture: largestPicture(page),
            })),
          )
        : buildFlowBlocks(flowParagraphs(pages))),
      sections: [],
      pictures: pictures.files,
      unreadablePictures: pictures.unreadableCount,
    };
  } finally {
    worker.destroy();
    port.terminate();
  }
};
