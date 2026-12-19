import { useCallback, useState, type ReactNode } from "react";
import { Replace } from "lucide-react";
import type { MenuItem } from "@/components/shared/menuItem";
import type { Layer } from "../types/layer";
import { contentChoices, type ContentLayer } from "../lib/layerContent";
import { LayerContentPicker } from "./LayerContentPicker";

export interface ContentChanger {
  menuItems: (layers: Layer[], onStart?: () => void) => MenuItem[];
  /** Render this once; it shows the picker when a change is chosen from the menu. */
  dialog: ReactNode;
}

export const useContentChanger = (): ContentChanger => {
  const [changing, setChanging] = useState<ContentLayer | null>(null);

  const menuItems = useCallback(
    (layers: Layer[], onStart?: () => void): MenuItem[] =>
      contentChoices(layers).map(({ layer, label }) => ({
        label,
        icon: Replace,
        title:
          "Pick something else to show here. Its place and size stay the same",
        onClick: () => {
          onStart?.();
          setChanging(layer);
        },
      })),
    [],
  );

  return {
    menuItems,
    dialog: (
      <LayerContentPicker layer={changing} onClose={() => setChanging(null)} />
    ),
  };
};
