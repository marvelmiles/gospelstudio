import { useRef, useState } from "react";
import { FileX } from "lucide-react";
import type { ManuscriptFormat, Theme } from "../../../types";
import { EmptyState } from "@/components/shared/EmptyState";
import { Field } from "@/components/shared/Field";
import { Modal } from "@/components/shared/Modal";
import { OptionSelect } from "@/components/shared/OptionSelect";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Button } from "@/components/ui/button";
import { formatCountLabel } from "../../../lib/formatNumber";
import { MANUSCRIPT_FORMAT_OPTIONS } from "../../../lib/manuscript/format";
import { DEFAULT_MANUSCRIPT_THEME_ID } from "../../../data/themes";
import { useWorkInProgress } from "../../../hooks/useWorkInProgress";
import { useStore } from "../../../store/useStore";
import { ImportItemRow } from "./ImportItemRow";
import { titleFromFileName, type ImportSelection } from "./importFiles";
import { saveImport, type SaveProgress } from "./saveImport";
import { useImportItems } from "./useImportItems";

const MIXED_FORMATS = "mixed";

const useDefaultTheme = (): Theme =>
  useStore((s) => {
    const wanted =
      s.prefs.defaultManuscriptThemeId || DEFAULT_MANUSCRIPT_THEME_ID;
    return s.themes.find((theme) => theme.id === wanted) ?? s.themes[0];
  });

interface ManuscriptImportModalProps {
  selection: ImportSelection;
  onClose: () => void;
}

export const ManuscriptImportModal = ({
  selection: { files, skippedCount, tooDeepCount },
  onClose,
}: ManuscriptImportModalProps) => {
  const theme = useDefaultTheme();
  const pushToast = useStore((s) => s.pushToast);
  const { items, setFormat, setAllFormats, remove } = useImportItems(
    files,
    theme,
  );
  const [progress, setProgress] = useState<SaveProgress | null>(null);
  const isStopped = useRef(false);
  useWorkInProgress(true, "a manuscript import");

  const isSaving = progress !== null;
  const doneReading = items.filter(
    ({ read }) => read.status === "ready" || read.status === "failed",
  ).length;
  const isReading = doneReading < items.length;
  const manuscriptCount = items.reduce(
    (total, { plans }) => total + plans.length,
    0,
  );
  const formats = new Set(items.map(({ format }) => format));
  const sharedFormat = formats.size === 1 ? [...formats][0] : MIXED_FORMATS;

  const save = async () => {
    const documents = items.flatMap(({ file, read, plans }) =>
      read.status === "ready" && plans.length
        ? [
            {
              name: titleFromFileName(file.name),
              document: read.document,
              plans,
            },
          ]
        : [],
    );
    setProgress({ fileIndex: 0, fileCount: documents.length });
    const { savedCount, arePicturesMissing } = await saveImport(documents, {
      onProgress: setProgress,
      isStopped: () => isStopped.current,
    });
    setProgress(null);
    if (savedCount)
      pushToast(
        `Added ${formatCountLabel(savedCount, "manuscript")} to your library.${
          arePicturesMissing ? " Some pictures couldn't be saved." : ""
        }`,
      );
    if (savedCount || isStopped.current) onClose();
  };

  const cancel = () => {
    if (isSaving) isStopped.current = true;
    else onClose();
  };

  return (
    <Modal
      open
      onClose={cancel}
      dismissible={false}
      title="Upload manuscripts"
      width={640}
      footer={
        <>
          <Button variant="secondary" onClick={cancel}>
            {isSaving ? "Stop" : "Cancel"}
          </Button>
          <Button
            onClick={() => void save()}
            busy={isSaving}
            disabled={isReading || manuscriptCount === 0}
          >
            {manuscriptCount > 0 && !isReading
              ? `Create ${formatCountLabel(manuscriptCount, "manuscript")}`
              : "Create manuscripts"}
          </Button>
        </>
      }
    >
      <p className="mt-0 mb-3.5 text-[13px] leading-[1.6] text-muted-foreground">
        Each song or sermon found in a file becomes its own manuscript. Check
        the titles, and pick the format that matches how the words are written.
      </p>
      {items.length > 1 && (
        <Field label="Format type for every file">
          <OptionSelect
            aria-label="Format type for every file"
            value={sharedFormat}
            valueLabel={
              sharedFormat === MIXED_FORMATS
                ? "Different for each file"
                : undefined
            }
            options={MANUSCRIPT_FORMAT_OPTIONS}
            disabled={isSaving}
            onValueChange={(next) => setAllFormats(next as ManuscriptFormat)}
          />
        </Field>
      )}
      {isSaving && (
        <div className="mb-3.5" role="status">
          <ProgressBar
            label={`Saving file ${progress.fileIndex + 1} of ${progress.fileCount}`}
            value={(progress.fileIndex / progress.fileCount) * 100}
          />
        </div>
      )}
      {!isSaving && isReading && items.length > 1 && (
        <div className="mb-3.5" role="status">
          <ProgressBar
            label={`Read ${doneReading} of ${items.length} files`}
            value={(doneReading / items.length) * 100}
          />
        </div>
      )}
      {items.length ? (
        <ul className="m-0 grid list-none gap-2.5 p-0">
          {items.map((item) => (
            <ImportItemRow
              key={item.id}
              item={item}
              disabled={isSaving}
              onFormat={(format) => setFormat(item.id, format)}
              onRemove={() => remove(item.id)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          compact
          bare
          icon={FileX}
          title="No files left"
          message="Every file was removed from this upload."
        />
      )}
      {skippedCount > 0 && (
        <p className="mt-3 mb-0 text-[12.5px] text-subtle-foreground">
          {formatCountLabel(skippedCount, "other file")} skipped. Only Word,
          PowerPoint and PDF files are read.
        </p>
      )}
      {tooDeepCount > 0 && (
        <p className="mt-3 mb-0 text-[12.5px] text-subtle-foreground">
          {formatCountLabel(tooDeepCount, "file")} in deeper folders left out.
          Only the folder you chose and the folders directly inside it are
          opened. To add the rest, upload the folder that holds them.
        </p>
      )}
    </Modal>
  );
};
