import { MoreMenu } from "@/components/shared/MoreMenu";
import type { Layer } from "../types/layer";
import { LAYER_ICONS } from "../lib/layerCatalog";
import { selectLayer } from "../store/editorStore";
import { useShownScene } from "../follow/followStore";
import { useLayerMenu } from "../layers/useLayerMenu";
import { CloneNote } from "./CloneNote";
import { SidebarPane } from "../sidebar/SidebarPane";
import { AnnouncementProperties } from "./AnnouncementProperties";
import { ArrangeProperties } from "./ArrangeProperties";
import { BackgroundProperties } from "./BackgroundProperties";
import { CameraProperties } from "./CameraProperties";
import { DeckProperties } from "./DeckProperties";
import { IconProperties } from "./IconProperties";
import { ImageProperties } from "./ImageProperties";
import { LiveSceneNote } from "./LiveSceneNote";
import { LowerThirdProperties } from "./LowerThirdProperties";
import { QrProperties } from "./QrProperties";
import { ShapeProperties } from "./ShapeProperties";
import { TextProperties } from "./TextProperties";
import { useLayerEditor } from "./useLayerEditor";
import { VideoProperties } from "./VideoProperties";

export const LayerProperties = ({ layer }: { layer: Layer }) => {
  const edit = useLayerEditor(layer);
  const layerMenu = useLayerMenu();
  const layers = useShownScene()?.layers ?? [layer];

  return (
    <SidebarPane
      title={layer.name}
      icon={LAYER_ICONS[layer.type]}
      onBack={() => selectLayer(null)}
      actions={
        <MoreMenu
          items={layerMenu.menuItems(layer, layers)}
          size="sm"
          title={`More for ${layer.name}`}
        />
      }
    >
      <LiveSceneNote />
      {layer.linkId && <CloneNote />}
      <ContentProperties layer={layer} />
      <ArrangeProperties layer={layer} edit={edit} />
      {layerMenu.dialogs}
    </SidebarPane>
  );
};

const ContentProperties = ({ layer }: { layer: Layer }) => {
  switch (layer.type) {
    case "camera":
      return <CameraProperties layer={layer} />;
    case "bible":
    case "manuscript":
      return <DeckProperties layer={layer} />;
    case "text":
      return <TextProperties layer={layer} />;
    case "image":
      return <ImageProperties layer={layer} />;
    case "video":
      return <VideoProperties layer={layer} />;
    case "announcement":
      return <AnnouncementProperties layer={layer} />;
    case "lowerThird":
      return <LowerThirdProperties layer={layer} />;
    case "qr":
      return <QrProperties layer={layer} />;
    case "shape":
      return <ShapeProperties layer={layer} />;
    case "icon":
      return <IconProperties layer={layer} />;
    case "background":
      return <BackgroundProperties layer={layer} />;
  }
};
