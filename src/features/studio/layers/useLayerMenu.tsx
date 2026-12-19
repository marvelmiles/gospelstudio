import { useCallback, useState, type ReactNode } from "react";
import {
  BringToFront,
  ChevronDown,
  ChevronUp,
  Copy,
  EyeOff,
  Lock,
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

interface LayerMenuOptions {
  /** The preview canvas has no eye or lock buttons, so its menu offers them. */
  onCanvas?: boolean;
}

export interface LayerMenu {
  menuItems: (
    layer: Layer,
    all: Layer[],
    options?: LayerMenuOptions,
  ) => MenuItem[];
  /** Render this once; it shows the dialogs that Rename and Change open. */
  dialogs: ReactNode;
}

/* One menu for an item in the scene, shared by the item list and a right-click on the preview. */
export const useLayerMenu = (): LayerMenu => {
  const openers = useItemOpeners();
  const contentChanger = useContentChanger();
  const changeContentItems = contentChanger.menuItems;
  const [renaming, setRenaming] = useState<Layer | null>(null);

  const menuItems = useCallback(
    (layer: Layer, all: Layer[], options: LayerMenuOptions = {}) => {
      const itemActions = [
        ...changeContentItems([layer]),
        ...itemMenuItems(layer, openers),
      ];
      const items: MenuItem[] = [
        ...itemActions,
        ...(itemActions.length > 0 ? [{ divider: true }] : []),
        { label: "Rename", icon: Pencil, onClick: () => setRenaming(layer) },
        {
          label: "Duplicate",
          icon: Copy,
          title: "A separate copy you can change on its own",
          onClick: () => duplicateLayer(layer.id),
        },
        ...cloneMenuItems(layer),
      ];
      if (options.onCanvas)
        items.push(
          { divider: true },
          {
            label: "Hide",
            icon: EyeOff,
            title: "Show it again from the list of items in this scene",
            onClick: () => toggleLayerVisible(layer),
          },
          {
            label: "Lock in place",
            icon: Lock,
            title: "Unlock it from the list of items in this scene",
            onClick: () => toggleLayerLocked(layer),
          },
        );
      items.push(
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
          danger: true,
          onClick: () => deleteLayer(layer.id),
        },
      );
      return items;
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
