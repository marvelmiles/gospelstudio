import {
  GalleryVerticalEnd,
  PictureInPicture2,
  SquarePen,
  Type,
} from "lucide-react";
import type { MenuItem } from "@/components/shared/menuItem";
import type { Layer } from "../types/layer";
import { isDeckLayer } from "./deckContent";
import { LAYER_ICONS } from "./layerCatalog";
import { hasContent, oneOfEachLinkGroup } from "./layerContent";

export const hasItemEditor = (layer: Layer): boolean =>
  (isDeckLayer(layer) || layer.type === "image" || layer.type === "video") &&
  hasContent(layer);

export const hasItemPip = (layer: Layer): boolean =>
  (isDeckLayer(layer) || layer.type === "video") && hasItemEditor(layer);

export const hasSlideList = (layer: Layer): boolean =>
  isDeckLayer(layer) && hasContent(layer);

/* Text, passages and manuscripts: the items whose words can be changed from Studio. */
export const hasEditableText = (layer: Layer): boolean =>
  layer.type === "text" || hasSlideList(layer);

export interface ItemOpeners {
  openEditor: (layerId: string) => void;
  openPip: (layerId: string) => void;
  openSlides: (layerId: string) => void;
  editText: (layerId: string) => void;
}

export const SHOW_SLIDES_TITLE =
  "List its slides in the sidebar, with their Ctrl shortcuts, to show any of them without opening the editor";
const EDIT_TEXT_TITLE =
  "Type straight into its frame on the Preview. Select words for bold, colour, size, spacing and more";
const EDIT_DECK_TEXT_TITLE =
  "Type straight into its frame on the Preview. Fixed words also change in your library; bold, colour, size and spacing stay in this production";

const showSlidesItem = (
  layer: Layer,
  openers: ItemOpeners,
  label: string,
  onStart?: () => void,
): MenuItem => ({
  label,
  icon: GalleryVerticalEnd,
  title: SHOW_SLIDES_TITLE,
  onClick: () => {
    onStart?.();
    openers.openSlides(layer.id);
  },
});

const editTextTitle = (layer: Layer): string =>
  layer.type === "text" ? EDIT_TEXT_TITLE : EDIT_DECK_TEXT_TITLE;

const editTextAction =
  (layer: Layer, openers: ItemOpeners, onStart?: () => void) => () => {
    onStart?.();
    openers.editText(layer.id);
  };

const editTextItem = (
  layer: Layer,
  openers: ItemOpeners,
  onStart?: () => void,
): MenuItem => ({
  label: "Edit text",
  icon: Type,
  title: editTextTitle(layer),
  onClick: editTextAction(layer, openers, onStart),
});

export const itemMenuItems = (
  layer: Layer,
  openers: ItemOpeners,
): MenuItem[] => [
  ...(hasSlideList(layer)
    ? [showSlidesItem(layer, openers, "Show slides")]
    : []),
  ...(hasEditableText(layer) ? [editTextItem(layer, openers)] : []),
  ...(hasItemEditor(layer)
    ? [
        {
          label: "Open editor",
          icon: SquarePen,
          title: "Changes made there only apply to this production",
          onClick: () => openers.openEditor(layer.id),
        },
      ]
    : []),
  ...(hasItemPip(layer)
    ? [
        {
          label: "Open PiP",
          icon: PictureInPicture2,
          title: "A small floating window to step through it from anywhere",
          onClick: () => openers.openPip(layer.id),
        },
      ]
    : []),
];

/* For a whole scene: Show slides for each passage and manuscript, then Edit text, which lists the items when there are several. */
export const sceneItemMenuItems = (
  layers: Layer[],
  openers: ItemOpeners,
  onStart?: () => void,
): MenuItem[] => {
  const items = oneOfEachLinkGroup(layers);
  const decks = items.filter(hasSlideList);
  const slideItems = decks.map((layer) =>
    showSlidesItem(
      layer,
      openers,
      decks.length > 1 ? `Show slides: ${layer.name}` : "Show slides",
      onStart,
    ),
  );
  const withText = items.filter(hasEditableText);
  const [onlyItem] = withText;
  if (withText.length <= 1)
    return onlyItem
      ? [...slideItems, editTextItem(onlyItem, openers, onStart)]
      : slideItems;
  return [
    ...slideItems,
    {
      label: "Edit text",
      icon: Type,
      items: withText.map((layer) => ({
        label: layer.name,
        icon: LAYER_ICONS[layer.type],
        title: editTextTitle(layer),
        onClick: editTextAction(layer, openers, onStart),
      })),
    },
  ];
};
