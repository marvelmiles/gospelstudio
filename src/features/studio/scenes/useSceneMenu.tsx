import { useCallback, useState, type ReactNode } from "react";
import {
  BookmarkPlus,
  Copy,
  LayoutTemplate,
  MonitorPlay,
  Pencil,
  Trash2,
} from "lucide-react";
import { useStore } from "../../../store/useStore";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import type { MenuItem } from "@/components/shared/menuItem";
import type { Scene } from "../types/scene";
import { sceneItemMenuItems } from "../lib/itemEditing";
import { useProductionStore } from "../store/productionStore";
import {
  duplicateScene,
  removeScene,
  renameScene,
  saveSceneAsLayout,
  showSceneInPreview,
} from "../store/sceneActions";
import { useItemOpeners } from "../hooks/useItemOpeners";
import { usePreviewTab } from "../hooks/usePreviewTab";
import { useContentChanger } from "../library/useContentChanger";
import { saveOfflineMenuItem } from "../../offline/offlineMenuItem";
import { saveSceneForOffline } from "../../offline/saveForOffline";
import { NameDialog } from "./NameDialog";
import { TemplateGallery, type GalleryTarget } from "./TemplateGallery";

type SceneDialog =
  | { kind: "rename"; scene: Scene }
  | { kind: "layout"; scene: Scene }
  | { kind: "delete"; scene: Scene };

export interface SceneMenu {
  menuItems: (scene: Scene) => MenuItem[];
  addScene: () => void;
  /** Render this once; it shows the dialogs the menu opens. */
  dialogs: ReactNode;
}

/* Everything that can be done to a scene, from its row in the scene list. */
export const useSceneMenu = (): SceneMenu => {
  const productionId = useProductionStore((state) => state.production?.id);
  const pushToast = useStore((state) => state.pushToast);
  const openPreviewTab = usePreviewTab();
  const openers = useItemOpeners();
  const contentChanger = useContentChanger();
  const changeContentItems = contentChanger.menuItems;
  const [dialog, setDialog] = useState<SceneDialog | null>(null);
  const [gallery, setGallery] = useState<GalleryTarget | null>(null);

  const menuItems = useCallback(
    (scene: Scene): MenuItem[] => {
      const prepare = () => showSceneInPreview(scene.id);
      const itemActions = [
        ...changeContentItems(scene.layers, prepare),
        ...sceneItemMenuItems(scene.layers, openers, prepare),
      ];
      return [
        {
          label: "Preview",
          icon: MonitorPlay,
          title: "Open this scene in the preview tab to check your changes",
          onClick: () => {
            prepare();
            openPreviewTab();
          },
        },
        ...itemActions,
        { divider: true },
        {
          label: "Rename",
          icon: Pencil,
          onClick: () => setDialog({ kind: "rename", scene }),
        },
        {
          label: "Duplicate",
          icon: Copy,
          onClick: () => duplicateScene(scene.id),
        },
        {
          label: "Change layout",
          icon: LayoutTemplate,
          onClick: () => setGallery({ kind: "apply", sceneId: scene.id }),
        },
        {
          label: "Save as a reusable layout",
          icon: BookmarkPlus,
          onClick: () => setDialog({ kind: "layout", scene }),
        },
        ...(productionId
          ? [
              saveOfflineMenuItem(
                () => void saveSceneForOffline(productionId, scene.id),
                "Keep a copy of this scene and what it shows in this browser, ready to bring back without the internet",
              ),
            ]
          : []),
        { divider: true },
        {
          label: "Delete scene",
          icon: Trash2,
          danger: true,
          onClick: () => setDialog({ kind: "delete", scene }),
        },
      ];
    },
    [openPreviewTab, productionId, changeContentItems, openers],
  );

  const dialogs = (
    <>
      {contentChanger.dialog}
      <TemplateGallery target={gallery} onClose={() => setGallery(null)} />
      {dialog?.kind === "rename" && (
        <NameDialog
          title="Rename scene"
          label="Scene name"
          initialName={dialog.scene.name}
          onSave={(name) => renameScene(dialog.scene.id, name)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "layout" && (
        <NameDialog
          title="Save as a reusable layout"
          label="Layout name"
          initialName={dialog.scene.name}
          confirmLabel="Save layout"
          onSave={(name) =>
            void saveSceneAsLayout(dialog.scene.id, name).then((saved) =>
              pushToast(
                saved
                  ? `Saved "${name}" as a layout.`
                  : "The layout could not be saved.",
                saved ? "success" : "error",
              ),
            )
          }
          onClose={() => setDialog(null)}
        />
      )}
      <ConfirmDialog
        open={dialog?.kind === "delete"}
        title={`Delete ${dialog?.scene.name ?? "this scene"}?`}
        message="Everything placed on this scene is removed. Press Ctrl+Z straight after if you change your mind."
        onConfirm={() => {
          if (dialog) removeScene(dialog.scene.id);
          setDialog(null);
        }}
        onCancel={() => setDialog(null)}
      />
    </>
  );

  return {
    menuItems,
    addScene: () => setGallery({ kind: "new" }),
    dialogs,
  };
};
