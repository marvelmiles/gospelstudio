import { describe, expect, it } from "vitest";
import {
  oldFormatMessage,
  selectImportFiles,
  subfolderOf,
  titleFromFileName,
} from "./importFiles";

const fileAt = (path: string): File => {
  const file = new File([], path.split("/").pop() ?? path);
  Object.defineProperty(file, "webkitRelativePath", { value: path });
  return file;
};

describe("selectImportFiles", () => {
  it("opens the chosen folder and the folders inside it, and no deeper", () => {
    const { files, skippedCount, tooDeepCount } = selectImportFiles(
      [
        "Songs/Choir/Easter/Risen.docx",
        "Songs/Choir/Easter/2024/Alive.pdf",
        "Songs/Choir/Easter/poster.jpg",
        "Songs/Choir/b.docx",
        "Songs/Choir/a.pdf",
        "Songs/Choir/cover.jpg",
        "Songs/Choir 2/c.pptx",
        "Songs/zeal.docx",
        "Songs/Amazing.docx",
        "Songs/.cache/old.docx",
        "Songs/__MACOSX/Amazing.docx",
      ].map(fileAt),
    );
    expect(files.map((file) => [subfolderOf(file), file.name])).toEqual([
      [null, "Amazing.docx"],
      [null, "zeal.docx"],
      ["Choir", "a.pdf"],
      ["Choir", "b.docx"],
      ["Choir 2", "c.pptx"],
    ]);
    expect(skippedCount).toBe(1);
    expect(tooDeepCount).toBe(2);
  });

  it("reads a chosen folder whose own name looks like a system folder", () => {
    expect(
      selectImportFiles([fileAt(".songs/Amazing.docx")]).files,
    ).toHaveLength(1);
  });

  it("keeps Word, PowerPoint and PDF files in name order and counts the rest", () => {
    const names = [
      "b10.pdf",
      "b2.PPTX",
      "a.docx",
      "photo.jpg",
      "~$a.docx",
      ".DS_Store",
    ];
    const { files, skippedCount } = selectImportFiles(
      names.map((name) => new File([], name)),
    );
    expect(files.map((file) => file.name)).toEqual([
      "a.docx",
      "b2.PPTX",
      "b10.pdf",
    ]);
    expect(skippedCount).toBe(1);
  });
});

describe("file names", () => {
  it("turns a file name into a title", () => {
    expect(titleFromFileName("Amazing_Grace.v2.docx")).toBe("Amazing Grace.v2");
  });

  it("explains old formats", () => {
    expect(oldFormatMessage("song.ppt")).toMatch(/\.pptx/);
    expect(oldFormatMessage("song.pptx")).toBeNull();
  });
});
