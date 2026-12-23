import { LayersPanel } from "../layers/LayersPanel";
import { ElementsPanel } from "../library/ElementsPanel";
import { isDeckLayer } from "../lib/deckContent";
import { LayerProperties } from "../properties/LayerProperties";
import { SceneProperties } from "../properties/SceneProperties";
import { ItemSlidesPanel } from "../slides/ItemSlidesPanel";
import { useEditorStore } from "../store/editorStore";
import { usePreviewScene } from "../store/productionStore";

export const StudioSidebar = () => {
  const scene = usePreviewScene();
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId);
  const view = useEditorStore((state) => state.sidebarView);
  const slidesLayerId = useEditorStore((state) => state.slidesLayerId);
  if (!scene) return null;

  const layer = scene.layers.find((entry) => entry.id === selectedLayerId);
  if (layer) return <LayerProperties key={layer.id} layer={layer} />;
  if (view === "add") return <ElementsPanel />;
  if (view === "scene") return <SceneProperties scene={scene} />;
  const slidesLayer =
    view === "slides" &&
    scene.layers.find((entry) => entry.id === slidesLayerId);
  if (slidesLayer && isDeckLayer(slidesLayer))
    return <ItemSlidesPanel key={slidesLayer.id} layer={slidesLayer} />;
  return <LayersPanel />;
};
