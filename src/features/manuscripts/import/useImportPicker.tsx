import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useStore } from "../../../store/useStore";
import {
  IMPORT_ACCEPT,
  selectImportFiles,
  type ImportSelection,
} from "./importFiles";
import { ManuscriptImportModal } from "./ManuscriptImportModal";

export interface ImportPicker {
  chooseFiles: () => void;
  /** Null where the browser can't open a folder, as on most phones. */
  chooseFolder: (() => void) | null;
  /** The hidden inputs and the modal, rendered once on the page. */
  dialog: ReactNode;
}

const canChooseFolder = "webkitdirectory" in HTMLInputElement.prototype;

export const useImportPicker = (): ImportPicker => {
  const pushToast = useStore((s) => s.pushToast);
  const filesInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState<ImportSelection | null>(null);

  const onPicked = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = selectImportFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
    if (picked.files.length) setSelection(picked);
    else
      pushToast(
        picked.tooDeepCount
          ? "The files there are inside deeper folders. Choose the folder that holds them."
          : "No Word, PowerPoint or PDF files found there.",
        "error",
      );
  };

  return {
    chooseFiles: () => filesInput.current?.click(),
    chooseFolder: canChooseFolder ? () => folderInput.current?.click() : null,
    dialog: (
      <>
        <input
          ref={filesInput}
          type="file"
          accept={IMPORT_ACCEPT}
          multiple
          hidden
          onChange={onPicked}
        />
        <input
          ref={(input) => {
            folderInput.current = input;
            input?.setAttribute("webkitdirectory", "");
          }}
          type="file"
          multiple
          hidden
          onChange={onPicked}
        />
        {selection && (
          <ManuscriptImportModal
            selection={selection}
            onClose={() => setSelection(null)}
          />
        )}
      </>
    ),
  };
};
