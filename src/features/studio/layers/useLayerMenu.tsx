import { useCallback, useState, type ReactNode } from "react";
import {
  BringToFront,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Pencil,
  SendToBack,
  Trash2,
} from "lucide-react";
import type { MenuItem } from "@/components/shared/menuItem";
import type { Layer } from "../types/layer";
import { itemMenuItems } from "../lib/itemEditing";
import { canStepLayer } from "../lib/layerOrdering";
import {
  deleteLayer,
  duplicateLayer,
  renameLayer,
  stepLayerOrder,
  toggleLayerLocked,
  toggleLayerVisible,
} from "../store/layerActions";
import { useItemOpeners } from "../hooks/useItemOpeners";
import { useContentChanger } from "../library/useContentChanger";
import { NameDialog } from "../scenes/NameDialog";
import { cloneMenuItems, deleteItemLabel } from "./cloneMenuItems";

export interface LayerMenu {
  menuItems: (layer: Layer, all: Layer[]) => MenuItem[];
  /** Render this once; it shows the dialogs that Rename and Change open. */
  dialogs: ReactNode;
}

/* The one menu for an item in the scene: its row and details in the sidebar, and a right-click on the row or the preview, all offer the same list. */
export const useLayerMenu = (): LayerMenu => {
  const openers = useItemOpeners();
  const contentChanger = useContentChanger();
  const changeContentItems = contentChanger.menuItems;
  const [renaming, setRenaming] = useState<Layer | null>(null);

  const menuItems = useCallback(
    (layer: Layer, all: Layer[]): MenuItem[] => {
      const itemActions = [
        ...changeContentItems([layer]),
        ...itemMenuItems(layer, openers),
      ];
      return [
        ...itemActions,
        ...(itemActions.length > 0 ? [{ divider: true }] : []),
        { label: "Rename", icon: Pencil, onClick: () => setRenaming(layer) },
        {
          label: "Duplicate",
          icon: Copy,
          title: "A separate copy you can change on its own (Ctrl+D)",
          onClick: () => duplicateLayer(layer.id),
        },
        ...cloneMenuItems(layer),
        { divider: true },
        {
          label: layer.visible ? "Hide" : "Show",
          icon: layer.visible ? EyeOff : Eye,
          title: layer.visible
            ? "Show it again from the list of items in this scene"
            : undefined,
          onClick: () => toggleLayerVisible(layer),
        },
        {
          label: layer.locked ? "Unlock" : "Lock in place",
          icon: layer.locked ? LockOpen : Lock,
          onClick: () => toggleLayerLocked(layer),
        },
        { divider: true },
        {
          label: "Bring to front",
          icon: BringToFront,
          disabled: !canStepLayer(all, layer.id, "front"),
          onClick: () => stepLayerOrder(layer.id, "front"),
        },
        {
          label: "Bring forward",
          icon: ChevronUp,
          disabled: !canStepLayer(all, layer.id, "forward"),
          onClick: () => stepLayerOrder(layer.id, "forward"),
        },
        {
          label: "Send backward",
          icon: ChevronDown,
          disabled: !canStepLayer(all, layer.id, "backward"),
          onClick: () => stepLayerOrder(layer.id, "backward"),
        },
        {
          label: "Send to back",
          icon: SendToBack,
          disabled: !canStepLayer(all, layer.id, "back"),
          onClick: () => stepLayerOrder(layer.id, "back"),
        },
        { divider: true },
        {
          label: deleteItemLabel(layer),
          icon: Trash2,
          title: "Delete key",
          danger: true,
          onClick: () => deleteLayer(layer.id),
        },
      ];
    },
    [openers, changeContentItems],
  );

  const dialogs = (
    <>
      {contentChanger.dialog}
      {renaming && (
        <NameDialog
          title="Rename"
          label="Name"
          initialName={renaming.name}
          onSave={(name) => renameLayer(renaming.id, name)}
          onClose={() => setRenaming(null)}
        />
      )}
    </>
  );

  return { menuItems, dialogs };
};
