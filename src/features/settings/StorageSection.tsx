import { SectionTitle } from "@/components/shared/Field";
import {
  getStorageLabel,
  WARN_RATIO,
  type StorageInfo,
} from "../../lib/storageStats";
import { cn } from "../../lib/utils";

const BAR_CLASSES: Record<StorageInfo["level"], string> = {
  critical: "bg-destructive",
  warn: "bg-warning",
  ok: "bg-success",
};

export const StorageSection = ({ storage }: { storage: StorageInfo }) => {
  const usedPercent = Math.min(100, Math.round(storage.pct * 100));
  const isOverOfflineLimit = storage.pct >= WARN_RATIO;

  return (
    <>
      <SectionTitle>Storage</SectionTitle>
      <div className="mb-4.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2.5">
          <div
            className={cn(
              "text-xl leading-none font-semibold",
              storage.level === "critical"
                ? "text-destructive-soft"
                : "text-foreground",
            )}
          >
            {usedPercent}%
          </div>
          <div className="text-xs text-muted-foreground">
            {getStorageLabel(storage)}
          </div>
        </div>
        <div className="mt-2.25 h-1.75 overflow-hidden rounded-full bg-secondary">
          <div
            style={{ width: `${Math.max(2, usedPercent)}%` }}
            className={cn(
              "h-full rounded-full transition-[width] duration-400",
              BAR_CLASSES[storage.level],
            )}
          />
        </div>
        <p className="mt-2 mb-0 text-[11.5px] leading-relaxed text-muted-foreground">
          {isOverOfflineLimit
            ? "Over 70% full: Save for offline is off until you free up space."
            : "Save for offline turns off once storage passes 70%."}
        </p>
      </div>
    </>
  );
};
