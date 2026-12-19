import { importKindOf, oldFormatMessage } from "./importFiles";
import { UnreadableDocumentError, type SourceDocument } from "./sourceDocument";

const MAX_FILE_BYTES = 300 * 1024 * 1024;

const readBytes = async (
  name: string,
  bytes: Uint8Array,
): Promise<SourceDocument> => {
  switch (importKindOf(name)) {
    case "word":
      return (await import("./readers/wordReader")).readWordDocument(bytes);
    case "powerpoint":
      return (await import("./readers/powerPointReader")).readPowerPoint(bytes);
    case "pdf":
      return (await import("./readers/pdfReader")).readPdf(bytes);
    default:
      throw new UnreadableDocumentError(
        "Only Word, PowerPoint and PDF files can be read.",
      );
  }
};

export const readDocument = async (file: File): Promise<SourceDocument> => {
  const oldFormat = oldFormatMessage(file.name);
  if (oldFormat) throw new UnreadableDocumentError(oldFormat);
  if (file.size > MAX_FILE_BYTES)
    throw new UnreadableDocumentError(
      "This file is over 300 MB. Split it into smaller files and upload those.",
    );

  const document = await readBytes(
    file.name,
    new Uint8Array(await file.arrayBuffer()),
  );
  const isEmpty =
    document.pictures.size === 0 &&
    document.blocks.every((block) => block.lines.length === 0);
  if (isEmpty)
    throw new UnreadableDocumentError(
      "No words or pictures were found in this file.",
    );
  return document;
};
