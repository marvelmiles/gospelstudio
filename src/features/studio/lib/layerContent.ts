import type {
  BackgroundLayer,
  CameraLayer,
  DeckLayer,
  ImageLayer,
  Layer,
  VideoLayer,
} from "../types/layer";
import { linkGroupOf } from "./linkedItems";

export type ContentLayer =
  DeckLayer | ImageLayer | VideoLayer | BackgroundLayer | CameraLayer;

const CONTENT_NOUNS: Record<ContentLayer["type"], string> = {
  bible: "passage",
  manuscript: "manuscript",
  video: "video",
  image: "image",
  background: "background",
  camera: "camera",
};

const CONTENT_ORDER = Object.keys(CONTENT_NOUNS);

const isContentLayer = (layer: Layer): layer is ContentLayer =>
  layer.type in CONTENT_NOUNS;

export const hasContent = (layer: ContentLayer): boolean => {
  switch (layer.type) {
    case "bible":
      return Boolean(layer.passage || layer.passageId);
    case "manuscript":
      return Boolean(layer.manuscript || layer.manuscriptId);
    case "video":
    case "image":
      return Boolean(layer.mediaId);
    case "background":
      return Boolean(layer.backgroundId);
    case "camera":
      return Boolean(layer.sourceId);
  }
};

export interface ContentChoice {
  layer: ContentLayer;
  label: string;
}

/* Clones share what they show, so a linked group is offered once. */
export const oneOfEachLinkGroup = <T extends Layer>(layers: T[]): T[] => {
  const seen = new Set<string>();
  return layers.filter((layer) => {
    const group = linkGroupOf(layer);
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  });
};

export const contentChoices = (layers: Layer[]): ContentChoice[] => {
  const changeable = oneOfEachLinkGroup(layers.filter(isContentLayer));
  const countOf = (type: ContentLayer["type"]): number =>
    changeable.filter((layer) => layer.type === type).length;

  return [...changeable]
    .sort(
      (a, b) => CONTENT_ORDER.indexOf(a.type) - CONTENT_ORDER.indexOf(b.type),
    )
    .map((layer) => {
      const verb = hasContent(layer) ? "Change" : "Choose";
      const action = `${verb} ${CONTENT_NOUNS[layer.type]}`;
      return {
        layer,
        label: countOf(layer.type) > 1 ? `${action}: ${layer.name}` : action,
      };
    });
};
