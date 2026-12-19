import { PassagePicker } from "../../bible/PassagePicker";
import { CameraPicker } from "../camera/CameraPicker";
import { hasContent, type ContentLayer } from "../lib/layerContent";
import { FIRST_PART, passagePatch } from "../lib/deckContent";
import { changeLayerContent } from "../store/layerActions";
import type {
  BackgroundLayer,
  BibleLayer,
  CameraLayer,
  ImageLayer,
  ManuscriptLayer,
  VideoLayer,
} from "../types/layer";
import { LibraryPicker, type LibraryChoice } from "./LibraryPicker";

interface LayerContentPickerProps {
  layer: ContentLayer | null;
  onClose: () => void;
}

const changeFromLibrary = (
  layer: ManuscriptLayer | ImageLayer | VideoLayer | BackgroundLayer,
  { id, name }: LibraryChoice,
): void => {
  switch (layer.type) {
    case "manuscript":
      return changeLayerContent<ManuscriptLayer>(layer.id, {
        manuscriptId: id,
        manuscript: null,
        ...FIRST_PART,
        name,
      });
    case "image":
    case "video":
      return changeLayerContent<ImageLayer | VideoLayer>(layer.id, {
        mediaId: id,
        overrides: {},
        name,
      });
    case "background":
      return changeLayerContent<BackgroundLayer>(layer.id, {
        backgroundId: id,
        name,
      });
  }
};

/* The one place that swaps what an item shows, opened from its settings or from a right-click. */
export const LayerContentPicker = ({
  layer,
  onClose,
}: LayerContentPickerProps) => {
  if (!layer) return null;

  switch (layer.type) {
    case "bible":
      return (
        <PassagePicker
          open
          title={hasContent(layer) ? "Change the passage" : undefined}
          destination="this scene"
          onClose={onClose}
          onPick={(pick) => {
            changeLayerContent<BibleLayer>(
              layer.id,
              passagePatch(pick, layer.passage),
            );
            onClose();
          }}
        />
      );
    case "camera":
      return (
        <CameraPicker
          open
          currentSourceId={layer.sourceId}
          onChoose={(sourceId) =>
            changeLayerContent<CameraLayer>(layer.id, { sourceId })
          }
          onClose={onClose}
        />
      );
    default:
      return (
        <LibraryPicker
          kind={layer.type}
          onPick={(choice) => {
            changeFromLibrary(layer, choice);
            onClose();
          }}
          onClose={onClose}
        />
      );
  }
};
