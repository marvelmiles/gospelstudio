import { Check, Copy, Pencil, Trash2 } from "lucide-react";
import { cn } from "../../../lib/utils";
import { MoreMenu } from "@/components/shared/MoreMenu";
import {
  activeMenuItemClassName,
  type MenuItem,
} from "@/components/shared/menuItem";
import { KeepOnResetBadge } from "@/components/shared/KeepOnResetToggle";
import type { ProductionSummary } from "../types/production";
import { saveOfflineMenuItem } from "../../offline/offlineMenuItem";

interface ProductionListItemProps {
  production: ProductionSummary;
  isOpen: boolean;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onSaveOffline: () => void;
  onDelete: () => void;
  keepItem: MenuItem | null;
}

const sceneCountLabel = (count: number): string =>
  `${count} scene${count === 1 ? "" : "s"}`;

export const ProductionListItem = ({
  production,
  isOpen,
  onOpen,
  onRename,
  onDuplicate,
  onSaveOffline,
  onDelete,
  keepItem,
}: ProductionListItemProps) => (
  <li
    className={cn(
      "flex items-center gap-1 rounded-md pr-1",
      isOpen ? activeMenuItemClassName : "hover:bg-accent",
    )}
  >
    <button
      type="button"
      onClick={onOpen}
      aria-current={isOpen ? "true" : undefined}
      className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1.5 pl-2 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <Check
        size={16}
        aria-hidden
        className={cn("shrink-0", !isOpen && "invisible")}
      />
      <span className="min-w-0 flex-1 truncate">{production.name}</span>
      <KeepOnResetBadge item={production} />
      <span className="shrink-0 text-[11px] text-subtle-foreground">
        {sceneCountLabel(production.sceneCount)}
      </span>
    </button>
    <MoreMenu
      size="sm"
      title={`More actions for ${production.name}`}
      items={[
        { label: "Rename", icon: Pencil, onClick: onRename },
        { label: "Duplicate", icon: Copy, onClick: onDuplicate },
        saveOfflineMenuItem(
          onSaveOffline,
          "Keep a copy of every scene and what they show in this browser, ready to bring back without the internet",
        ),
        ...(keepItem ? [keepItem] : []),
        { divider: true },
        {
          label: "Delete production",
          icon: Trash2,
          danger: true,
          onClick: onDelete,
        },
      ]}
    />
  </li>
);
