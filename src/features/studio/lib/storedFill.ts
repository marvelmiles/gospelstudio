import type { LayerType, TextLayer, TextPreset } from "../types/layer";
import { DEFAULT_TEXT_APPEARANCE } from "./layerDefaults";
import { TEXT_PRESETS } from "./textPresets";

interface StoredWords {
  preset?: TextPreset;
  text?: Partial<TextLayer["text"]>;
  fill?: { kind?: string };
  passage?: { style?: { fontFamily?: string; fontSize?: number } } | null;
}

const keepsPresetSize = ({ preset = "body", text }: StoredWords): boolean => {
  const look = {
    ...DEFAULT_TEXT_APPEARANCE,
    ...TEXT_PRESETS[preset]?.text,
  };
  return (
    (text?.fontSize ?? look.fontSize) === look.fontSize &&
    (text?.padding ?? look.padding) === look.padding
  );
};

const isDesignedOverlay = ({ fill, passage }: StoredWords): boolean =>
  fill?.kind === "none" &&
  Boolean(passage?.style?.fontFamily && passage.style.fontSize);

/* Items saved before words could fill their frame start filling it, unless someone had already chosen their size or a template placed them by hand. */
export const storedFillsFrame = (type: LayerType, stored: object): boolean => {
  const words = stored as StoredWords;
  if (type === "text") return keepsPresetSize(words);
  return type !== "bible" || !isDesignedOverlay(words);
};
