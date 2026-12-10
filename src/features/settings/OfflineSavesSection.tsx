import { useState } from "react";
import { ArchiveRestore, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { InfoTip } from "@/components/shared/InfoTip";
import { SectionTitle } from "@/components/shared/Field";
import { timeAgo } from "../../lib/id";
import { formatBytes } from "../../lib/storageStats";
import {
  useOfflineSaves,
  type OfflineSaveSummary,
} from "../offline/offlineSavesStore";
import {
  OFFLINE_KIND_LABELS,
  removeOfflineSave,
  restoreOfflineSave,
} from "../offline/saveForOffline";

type PendingAction = { kind: "restore" | "remove"; save: OfflineSaveSummary };

const CONFIRM_COPY = {
  restore: {
    title: "Restore this offline copy?",
    message: (title: string) =>
      `"${title}" comes back as it was when you saved it. If it is still in your library, the saved version replaces it.`,
    confirmLabel: "Restore",
    tone: "default",
    icon: ArchiveRestore,
  },
  remove: {
    title: "Remove this offline copy?",
    message: (title: string) =>
      `Only the copy kept in this browser is removed. "${title}" itself stays in your library.`,
    confirmLabel: "Remove",
    tone: "danger",
    icon: Trash2,
  },
} as const;

export const OfflineSavesSection = () => {
  const saves = useOfflineSaves((state) => state.saves);
  const busyIds = useOfflineSaves((state) => state.busyIds);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const total = saves.reduce((sum, save) => sum + save.bytes, 0);
  const copy = pending ? CONFIRM_COPY[pending.kind] : null;

  const confirm = () => {
    if (!pending) return;
    setPending(null);
    if (pending.kind === "restore") void restoreOfflineSave(pending.save.id);
    else void removeOfflineSave(pending.save.id);
  };

  return (
    <>
      <SectionTitle
        info={
          <InfoTip title="Saved for offline">
            Copies made with Save for offline live in this browser's database on
            this device. They count towards your storage, and Save for offline
            turns off once storage is over 70% full.
          </InfoTip>
        }
      >
        Saved for offline
      </SectionTitle>
      {saves.length === 0 ? (
        <p className="mt-0 mb-4.5 text-xs leading-relaxed text-muted-foreground">
          Nothing saved yet. Right-click a manuscript, passage, image, video,
          sound, theme, production or scene and choose Save for offline.
        </p>
      ) : (
        <div className="mb-4.5">
          <p className="mt-0 mb-2 text-xs text-muted-foreground tabular-nums">
            {saves.length} cop{saves.length === 1 ? "y" : "ies"} ·{" "}
            {formatBytes(total)}
          </p>
          <ul className="m-0 flex list-none flex-col divide-y rounded-lg border p-0">
            {saves.map((save) => {
              const isBusy = busyIds.has(save.id);
              return (
                <li
                  key={save.id}
                  className="flex items-center gap-3 px-3 py-2.25"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-foreground">
                      {save.title}
                    </div>
                    <div className="truncate text-[11.5px] text-muted-foreground tabular-nums">
                      {OFFLINE_KIND_LABELS[save.kind]} ·{" "}
                      {formatBytes(save.bytes)} · saved {timeAgo(save.savedAt)}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    busy={isBusy}
                    title="Bring this copy back into your library"
                    onClick={() => setPending({ kind: "restore", save })}
                  >
                    <ArchiveRestore size={14} />
                    Restore
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    disabled={isBusy}
                    aria-label={`Remove the offline copy of ${save.title}`}
                    title="Remove this offline copy to free up space"
                    onClick={() => setPending({ kind: "remove", save })}
                  >
                    <Trash2 size={14} />
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <ConfirmDialog
        open={pending !== null}
        title={copy?.title ?? ""}
        message={copy && pending ? copy.message(pending.save.title) : ""}
        confirmLabel={copy?.confirmLabel}
        tone={copy?.tone}
        icon={copy?.icon}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      />
    </>
  );
};
