export type ImportFileKind = "word" | "powerpoint" | "pdf";

const KIND_BY_EXTENSION: Record<string, ImportFileKind> = {
  docx: "word",
  docm: "word",
  dotx: "word",
  doc: "word",
  pptx: "powerpoint",
  pptm: "powerpoint",
  ppsx: "powerpoint",
  potx: "powerpoint",
  ppt: "powerpoint",
  pps: "powerpoint",
  pdf: "pdf",
};

const OLD_FORMATS: Record<string, string> = {
  doc: "Word 97-2003 files can't be read. Open it in Word, save it as a .docx and upload that.",
  ppt: "PowerPoint 97-2003 files can't be read. Open it in PowerPoint, save it as a .pptx and upload that.",
  pps: "PowerPoint 97-2003 files can't be read. Open it in PowerPoint, save it as a .pptx and upload that.",
};

export const IMPORT_ACCEPT = Object.keys(KIND_BY_EXTENSION)
  .map((extension) => `.${extension}`)
  .join(",");

const extensionOf = (name: string): string =>
  name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";

export const importKindOf = (name: string): ImportFileKind | null =>
  KIND_BY_EXTENSION[extensionOf(name)] ?? null;

export const oldFormatMessage = (name: string): string | null =>
  OLD_FORMATS[extensionOf(name)] ?? null;

/* Office leaves "~$name.docx" lock files beside an open document, and macOS leaves "._name.docx" copies. */
const SYSTEM_NAME = /^(?:~\$|\.|__MACOSX$)/;

/** The chosen folder counts as 1, so a folder directly inside it is 2. */
const MAX_FOLDER_DEPTH = 2;

export const importPathOf = (file: File): string =>
  file.webkitRelativePath || file.name;

const foldersOf = (file: File): string[] =>
  importPathOf(file).split("/").slice(0, -1);

/** The folder inside the chosen one that holds the file, or null when there is none. */
export const subfolderOf = (file: File): string | null =>
  foldersOf(file)[1] ?? null;

const isSystemFile = (file: File): boolean =>
  [...foldersOf(file).slice(1), file.name].some((name) =>
    SYSTEM_NAME.test(name),
  );

const isTooDeep = (file: File): boolean =>
  foldersOf(file).length > MAX_FOLDER_DEPTH;

const compareNames = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/* The chosen folder's own files come first, then each folder inside it. */
const compareFiles = (a: File, b: File): number =>
  compareNames(subfolderOf(a) ?? "", subfolderOf(b) ?? "") ||
  compareNames(a.name, b.name);

export interface ImportSelection {
  files: File[];
  /** Files of other types, which are not read. */
  skippedCount: number;
  /** Documents inside folders that are too deep to be opened. */
  tooDeepCount: number;
}

export const selectImportFiles = (picked: File[]): ImportSelection => {
  const visible = picked.filter((file) => !isSystemFile(file));
  const reachable = visible.filter((file) => !isTooDeep(file));
  const isDocument = (file: File): boolean => importKindOf(file.name) !== null;
  const files = reachable.filter(isDocument).sort(compareFiles);
  return {
    files,
    skippedCount: reachable.length - files.length,
    tooDeepCount: visible.filter((file) => isTooDeep(file) && isDocument(file))
      .length,
  };
};

export const titleFromFileName = (name: string): string =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[_\s]+/g, " ")
    .trim();
