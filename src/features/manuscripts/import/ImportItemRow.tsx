import { useState } from "react";
import {
  CircleAlert,
  Clock,
  FileText,
  Folder,
  Presentation,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { ManuscriptFormat } from "../../../types";
import { IconButton } from "@/components/shared/IconButton";
import { OptionSelect } from "@/components/shared/OptionSelect";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatCountLabel } from "../../../lib/formatNumber";
import { MANUSCRIPT_FORMAT_OPTIONS } from "../../../lib/manuscript/format";
import { cn } from "../../../lib/utils";
import {
  importKindOf,
  importPathOf,
  subfolderOf,
  type ImportFileKind,
} from "./importFiles";
import type { ManuscriptPlan } from "./planManuscripts";
import type { ImportItem } from "./useImportItems";

const KIND_ICONS: Record<ImportFileKind, LucideIcon> = {
  word: FileText,
  pdf: FileText,
  powerpoint: Presentation,
};

const TITLES_SHOWN = 3;

const pictureNote = ({
  sharedPicture,
  slidePictures,
}: ManuscriptPlan): string => {
  if (sharedPicture) return ", one picture behind every slide";
  if (slidePictures.size)
    return `, pictures on ${formatCountLabel(slidePictures.size, "slide")}`;
  return "";
};

const PlanList = ({ plans }: { plans: ManuscriptPlan[] }) => {
  const [showsAll, setShowsAll] = useState(false);
  const shown = showsAll ? plans : plans.slice(0, TITLES_SHOWN);
  return (
    <>
      <ul className="m-0 mt-1.5 grid list-none gap-1 p-0">
        {shown.map((plan) => (
          <li
            key={plan.manuscript.id}
            className="text-[12.5px] leading-[1.45] break-words text-muted-foreground"
          >
            <span className="font-semibold text-foreground">
              {plan.manuscript.title}
            </span>{" "}
            ({formatCountLabel(plan.manuscript.slides.length, "slide")}
            {pictureNote(plan)})
          </li>
        ))}
      </ul>
      {plans.length > TITLES_SHOWN && (
        <Button
          variant="link"
          size="sm"
          className="h-7 px-0"
          aria-expanded={showsAll}
          onClick={() => setShowsAll(!showsAll)}
        >
          {showsAll ? "Show fewer" : `Show all ${plans.length}`}
        </Button>
      )}
    </>
  );
};

const ItemResult = ({ item }: { item: ImportItem }) => {
  const { read, plans } = item;
  if (read.status === "failed")
    return (
      <p className="m-0 mt-1 flex gap-1.5 text-[12.5px] leading-[1.45] text-destructive-soft">
        <CircleAlert size={14} className="mt-0.5 shrink-0" />
        {read.message}
      </p>
    );
  if (read.status !== "ready")
    return (
      <p className="m-0 mt-1 flex items-center gap-1.5 text-[12.5px] text-subtle-foreground">
        {read.status === "reading" ? (
          <Spinner size={13} />
        ) : (
          <Clock size={13} />
        )}
        {read.status === "reading" ? "Reading the file" : "Waiting"}
      </p>
    );
  const { unreadablePictures } = read.document;
  return (
    <>
      <p className="m-0 mt-1 text-[12.5px] text-subtle-foreground">
        {formatCountLabel(plans.length, "manuscript")} found
      </p>
      <PlanList plans={plans} />
      {unreadablePictures > 0 && (
        <p className="m-0 mt-1 text-[12px] text-subtle-foreground">
          {formatCountLabel(unreadablePictures, "picture")} left out because
          browsers can't show that picture type.
        </p>
      )}
    </>
  );
};

interface ImportItemRowProps {
  item: ImportItem;
  disabled: boolean;
  onFormat: (format: ManuscriptFormat) => void;
  onRemove: () => void;
}

export const ImportItemRow = ({
  item,
  disabled,
  onFormat,
  onRemove,
}: ImportItemRowProps) => {
  const { file, format, read } = item;
  const Icon = KIND_ICONS[importKindOf(file.name) ?? "word"];
  const isFailed = read.status === "failed";
  const subfolder = subfolderOf(file);
  return (
    <li className="rounded-xl border border-border bg-foreground/3 p-3">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg bg-foreground/7",
            isFailed ? "text-muted-foreground" : "text-primary",
          )}
        >
          <Icon size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="truncate text-[13.5px] font-semibold text-foreground"
            title={importPathOf(file)}
          >
            {file.name}
          </div>
          {subfolder && (
            <p className="m-0 mt-0.5 flex min-w-0 items-center gap-1.5 text-[12px] text-subtle-foreground">
              <Folder size={12} className="shrink-0" aria-label="In folder" />
              <span className="truncate">{subfolder}</span>
            </p>
          )}
          <ItemResult item={item} />
        </div>
        <IconButton
          icon={Trash2}
          size="sm"
          title={`Remove ${file.name}`}
          disabled={disabled}
          onClick={onRemove}
        />
      </div>
      {!isFailed && (
        <OptionSelect
          className="mt-2.5"
          aria-label={`Format type for ${file.name}`}
          value={format}
          options={MANUSCRIPT_FORMAT_OPTIONS}
          disabled={disabled}
          onValueChange={(next) => onFormat(next as ManuscriptFormat)}
        />
      )}
    </li>
  );
};
