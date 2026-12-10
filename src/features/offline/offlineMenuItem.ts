import { HardDriveDownload } from "lucide-react";
import type { MenuItem } from "@/components/shared/menuItem";
import { useStore } from "../../store/useStore";
import { OFFLINE_BLOCK_REASONS, offlineSaveBlock } from "./saveForOffline";

export const SAVE_OFFLINE_ICON = HardDriveDownload;

/** Why Save for offline can't be used right now, or null when it can. */
const offlineSaveBlockedReason = (): string | null => {
  const block = offlineSaveBlock(useStore.getState().storage);
  return block ? OFFLINE_BLOCK_REASONS[block] : null;
};

/* Saving a copy stays possible after an item has synced: the copy in this browser does not depend on the cloud or an account. It turns off once storage passes 70%. */
export const saveOfflineMenuItem = (
  onClick: () => void,
  title = "Keep a copy in this browser that works without the internet or an account",
): MenuItem => {
  const blockedReason = offlineSaveBlockedReason();
  return {
    label: "Save for offline",
    icon: SAVE_OFFLINE_ICON,
    title: blockedReason ?? title,
    disabled: blockedReason !== null,
    onClick,
  };
};
