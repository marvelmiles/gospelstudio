import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Combine,
  Download,
  Replace,
  Share2,
  Shield,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ImportMode } from "../../types";
import { useStore } from "../../store/useStore";
import { duringWork } from "../../lib/workInProgress";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/shared/InfoTip";
import { SectionTitle } from "@/components/shared/Field";
import { ProgressBar } from "@/components/shared/ProgressBar";
import routes from "../../routes";

const EXPORT_SETTLE_MS = 450;
const IMPORT_SETTLE_MS = 300;

const IMPORT_OPTIONS: {
  mode: ImportMode;
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    mode: "override",
    title: "Replace everything",
    description: "Clear current data, then load the file.",
    icon: Replace,
  },
  {
    mode: "merge-imported",
    title: "Merge · imported wins",
    description: "Combine both; the file overrides clashes.",
    icon: Combine,
  },
  {
    mode: "merge-existing",
    title: "Merge · keep mine",
    description: "Combine both; current data wins clashes.",
    icon: Shield,
  },
];

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const DataSection = () => {
  const navigate = useNavigate();
  const closeOverlay = useStore((s) => s.closeOverlay);
  const exportData = useStore((s) => s.exportData);
  const importData = useStore((s) => s.importData);
  const pushToast = useStore((s) => s.pushToast);
  const isMemoryFallback = useStore((s) => s.isMemoryFallback);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingMode = useRef<ImportMode | null>(null);
  const [isChoosingMode, setIsChoosingMode] = useState(false);
  const [busyWith, setBusyWith] = useState<"export" | "import" | null>(null);
  const [progress, setProgress] = useState(0);

  const runExport = async () => {
    if (busyWith) return;
    setBusyWith("export");
    setProgress(0);
    const result = await duringWork("a backup export", () =>
      exportData((fraction) => setProgress(Math.round(fraction * 100))),
    );
    setProgress(100);
    await delay(EXPORT_SETTLE_MS);
    setBusyWith(null);
    if (result.ok) pushToast("Backup exported successfully.");
    else if (!result.cancelled) {
      pushToast("Export failed. Please try again.", "error");
    }
  };

  const runImport = async (file: File) => {
    const mode = pendingMode.current;
    if (!mode) return;
    setIsChoosingMode(false);
    setBusyWith("import");
    setProgress(0);
    const result = await duringWork("a backup import", () =>
      importData(file, mode, (fraction) =>
        setProgress(Math.round(fraction * 100)),
      ),
    );
    setProgress(100);
    await delay(IMPORT_SETTLE_MS);
    setBusyWith(null);
    pendingMode.current = null;
    pushToast(result.message, result.ok ? "success" : "error");
  };

  return (
    <>
      <SectionTitle
        info={
          <InfoTip title="Backup and restore">
            Export everything (manuscripts, scripture passages, images, videos,
            themes, custom backgrounds, audio, studio productions and settings)
            to a single backup file (.zip), then bring it back here on any
            device. Share sends the same data straight to a device on the same
            WiFi, with no file to carry.
          </InfoTip>
        }
      >
        Data
      </SectionTitle>

      {busyWith && (
        <div className="mb-3.5">
          <ProgressBar
            value={progress}
            label={busyWith === "export" ? "Exporting" : "Importing"}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <Button
          onClick={runExport}
          busy={busyWith === "export"}
          disabled={busyWith === "import"}
        >
          <Download size={15} />
          Export Data
        </Button>
        <Button
          variant="secondary"
          onClick={() => setIsChoosingMode((open) => !open)}
          busy={busyWith === "import"}
          disabled={busyWith === "export"}
        >
          <Upload size={15} />
          Import Data
        </Button>
        <Button
          variant="secondary"
          disabled={Boolean(busyWith)}
          onClick={() => {
            closeOverlay();
            navigate(routes.share());
          }}
          title="Send this library straight to another device on the same WiFi"
        >
          <Share2 size={15} />
          Share
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,application/zip"
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (file) await runImport(file);
            event.target.value = "";
          }}
        />
      </div>

      {isChoosingMode && !busyWith && (
        <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-2.5">
          {IMPORT_OPTIONS.map((option) => (
            <button
              key={option.mode}
              onClick={() => {
                pendingMode.current = option.mode;
                fileInputRef.current?.click();
              }}
              className="flex flex-col gap-2 rounded-xl border border-border bg-secondary p-3.5 text-left"
            >
              <div className="grid size-8.5 place-items-center rounded-[9px] bg-foreground/7 text-primary">
                <option.icon size={17} />
              </div>
              <div className="text-[13.5px] font-semibold text-foreground">
                {option.title}
              </div>
              <div className="text-xs leading-[1.45] text-muted-foreground">
                {option.description}
              </div>
            </button>
          ))}
        </div>
      )}

      {isMemoryFallback() && (
        <p className="mt-3 mb-0 text-[12.5px] font-medium text-destructive-soft">
          Memory-only storage: data won&apos;t survive a refresh.
        </p>
      )}
    </>
  );
};
