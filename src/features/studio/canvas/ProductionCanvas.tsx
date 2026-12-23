import { useCallback, useLayoutEffect, useRef } from "react";
import { Copy, Plus, SlidersHorizontal } from "lucide-react";
import { ActionContextMenu } from "@/components/shared/ContextMenu";
import type { MenuItem } from "@/components/shared/menuItem";
import type { Layer, LayerFrame } from "../types/layer";
import { frameOf } from "../lib/canvasCoordinates";
import {
  selectLayer,
  showSidebarView,
  useEditorStore,
} from "../store/editorStore";
import { duplicateScene } from "../store/sceneActions";
import { useLayerMenu } from "../layers/useLayerMenu";
import { useItemOpeners } from "../hooks/useItemOpeners";
import { sceneItemMenuItems } from "../lib/itemEditing";
import { useContentChanger } from "../library/useContentChanger";
import { saveOfflineMenuItem } from "../../offline/offlineMenuItem";
import { saveSceneForOffline } from "../../offline/saveForOffline";
import { useProductionStore } from "../store/productionStore";
import { useShownScene } from "../follow/followStore";
import { useFollowTargets } from "../follow/useFollowTargets";
import { RenderSurfaceContext } from "../render/renderSurface";
import { ScaledStage } from "../render/ScaledStage";
import { AlignmentGuides } from "./AlignmentGuides";
import { CanvasEmptyState } from "./CanvasEmptyState";
import { EditableLayer } from "./EditableLayer";

export const ProductionCanvas = () => {
  const scene = useShownScene();
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId);
  const textEditLayerId = useEditorStore((state) => state.textEditLayerId);
  const { targets, active } = useFollowTargets(scene);
  const markedTarget =
    selectedLayerId === null && targets.length > 1 ? active : null;
  const productionId = useProductionStore((state) => state.production?.id);
  const snapEnabled = useProductionStore(
    (state) => state.production?.settings.snapToGuides ?? true,
  );
  const layersRef = useRef<Layer[]>([]);

  useLayoutEffect(() => {
    layersRef.current = scene?.layers ?? [];
  });

  const snapTargets = useCallback(
    (layerId: string): LayerFrame[] =>
      layersRef.current
        .filter((layer) => layer.id !== layerId && layer.visible)
        .map(frameOf),
    [],
  );

  const contentChanger = useContentChanger();
  const layerMenu = useLayerMenu();
  const openers = useItemOpeners();
  const buildLayerMenu = layerMenu.menuItems;
  const layerMenuItems = useCallback(
    (layer: Layer): MenuItem[] =>
      buildLayerMenu(layer, layersRef.current, { onCanvas: true }),
    [buildLayerMenu],
  );

  if (!scene) return null;
  const sceneId = scene.id;
  const changeContentItems = contentChanger.menuItems(scene.layers);
  const itemActions = [
    ...changeContentItems,
    ...sceneItemMenuItems(scene.layers, openers),
  ];
  const sceneMenuItems = (): MenuItem[] => [
    ...itemActions,
    ...(itemActions.length > 0 ? [{ divider: true }] : []),
    {
      label: "Add to this scene",
      icon: Plus,
      onClick: () => showSidebarView("add"),
    },
    {
      label: "Scene settings",
      icon: SlidersHorizontal,
      title: "Scene name, colour and transition",
      onClick: () => showSidebarView("scene"),
    },
    { divider: true },
    {
      label: "Duplicate scene",
      icon: Copy,
      onClick: () => duplicateScene(sceneId),
    },
    ...(productionId
      ? [
          saveOfflineMenuItem(
            () => void saveSceneForOffline(productionId, sceneId),
            "Keep a copy of this scene and what it shows in this browser, ready to bring back without the internet",
          ),
        ]
      : []),
  ];
  const isEmpty = scene.layers.length === 0;

  return (
    <RenderSurfaceContext.Provider value="editor">
      <ScaledStage
        background={scene.background}
        className="aspect-video w-full rounded-xl ring-1 ring-border"
        overlay={isEmpty ? <CanvasEmptyState sceneId={scene.id} /> : undefined}
      >
        <ActionContextMenu
          items={sceneMenuItems}
          onOpen={() => selectLayer(null)}
        >
          <div
            aria-hidden
            onPointerDown={() => selectLayer(null)}
            className="absolute inset-0"
          />
        </ActionContextMenu>
        {scene.layers.map((layer, order) =>
          layer.visible ? (
            <EditableLayer
              key={layer.id}
              layer={layer}
              order={order}
              isSelected={layer.id === selectedLayerId}
              isEditingText={layer.id === textEditLayerId}
              followLabel={
                layer.id === markedTarget?.layer.id
                  ? markedTarget.label
                  : undefined
              }
              snapEnabled={snapEnabled}
              snapTargets={snapTargets}
              menuItems={layerMenuItems}
            />
          ) : null,
        )}
        <AlignmentGuides />
      </ScaledStage>
      {layerMenu.dialogs}
      {contentChanger.dialog}
    </RenderSurfaceContext.Provider>
  );
};
