import { memo, type CSSProperties } from "react";
import { cn } from "../../../lib/utils";
import { findMediaItem, type MediaLibrary } from "../../../lib/media";
import { useMediaLibrary } from "../../../hooks/useMediaLibrary";
import type { DeckLayer, Layer } from "../types/layer";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../lib/canvasCoordinates";
import { isDeckLayer } from "../lib/deckContent";
import { LAYER_ICONS, LAYER_TINTS } from "../lib/layerCatalog";
import { hasBorder, paintCss } from "../lib/paint";
import { clampIndex } from "../lib/slidePosition";
import { useDeckLook } from "../hooks/useContentLook";
import { FittedSlide } from "../elements/DeckElement";
import { IconElement } from "../elements/IconElement";
import { FittedText } from "../elements/TextElement";

const percent = (value: number, total: number): string =>
  `${(value / total) * 100}%`;

const scaled = (canvasPx: number): string =>
  `${(canvasPx / CANVAS_WIDTH) * 100}cqw`;

const cornersOf = ({ radius, corners }: Layer): string => {
  if (!corners) return scaled(radius);
  return [
    corners.topLeft,
    corners.topRight,
    corners.bottomRight,
    corners.bottomLeft,
  ]
    .map(scaled)
    .join(" ");
};

const paintOf = (layer: Layer, library: MediaLibrary): string | undefined => {
  switch (layer.type) {
    case "shape":
      return paintCss(layer.fill, layer.gradient, layer.fillOpacity);
    case "text":
    case "bible":
    case "manuscript":
    case "announcement":
    case "lowerThird":
      return layer.fill.kind === "color"
        ? paintCss(layer.fill.color, layer.fill.gradient, layer.fill.opacity)
        : undefined;
    case "qr":
      return layer.background;
    case "image": {
      const thumb = findMediaItem(
        library,
        layer.mediaId ?? undefined,
        "image",
      )?.thumbSrc;
      return thumb ? `center / cover no-repeat url("${thumb}")` : undefined;
    }
    default:
      return undefined;
  }
};

const frameStyle = (
  layer: Layer,
  paint: string | undefined,
): CSSProperties => ({
  left: percent(layer.position.x, CANVAS_WIDTH),
  top: percent(layer.position.y, CANVAS_HEIGHT),
  width: percent(layer.dimensions.width, CANVAS_WIDTH),
  height: percent(layer.dimensions.height, CANVAS_HEIGHT),
  opacity: layer.opacity / 100,
  borderRadius:
    layer.type === "shape" && layer.shape === "ellipse"
      ? "50%"
      : cornersOf(layer),
  background: paint,
  boxShadow: hasBorder(layer.border)
    ? `inset 0 0 0 max(1px, ${scaled(layer.border.width)}) ${layer.border.color}`
    : undefined,
});

const TINTED_FRAME = "border border-white/25 text-white/80";

const DiagramDeckLayer = ({
  layer,
  paint,
}: {
  layer: DeckLayer;
  paint: string | undefined;
}) => {
  const { doc, theme } = useDeckLook(layer);
  const slide = doc?.slides[clampIndex(layer.slideIndex, doc.slides.length)];
  const Icon = LAYER_ICONS[layer.type];
  const showsSlide = Boolean(doc && slide && theme);

  return (
    <span
      style={frameStyle(layer, paint)}
      className={cn(
        "absolute grid place-items-center overflow-hidden",
        !paint && !showsSlide && cn(TINTED_FRAME, LAYER_TINTS[layer.type]),
      )}
    >
      {doc && slide && theme ? (
        <FittedSlide
          layer={layer}
          doc={doc}
          slide={slide}
          theme={theme}
          live={false}
        />
      ) : (
        !paint && <Icon className="size-[min(14px,60%)]" />
      )}
    </span>
  );
};

const DiagramLayer = ({
  layer,
  library,
}: {
  layer: Layer;
  library: MediaLibrary;
}) => {
  const paint = paintOf(layer, library);
  if (isDeckLayer(layer))
    return <DiagramDeckLayer layer={layer} paint={paint} />;
  if (layer.type === "icon")
    return (
      <span style={frameStyle(layer, paint)} className="absolute">
        <IconElement layer={layer} />
      </span>
    );
  const Icon = LAYER_ICONS[layer.type];
  const showsWords = layer.type === "text";
  const showsIcon = !paint || layer.type === "qr";

  return (
    <span
      style={frameStyle(layer, paint)}
      className={cn(
        "absolute grid place-items-center overflow-hidden",
        !paint &&
          !showsWords &&
          cn("border border-white/25", LAYER_TINTS[layer.type]),
        showsIcon && "text-white/80",
      )}
    >
      {showsWords && (
        <FittedText
          layer={layer}
          containerWidth={CANVAS_WIDTH}
          shadow={false}
        />
      )}
      {showsIcon && !showsWords && (
        <Icon
          style={layer.type === "qr" ? { color: layer.foreground } : undefined}
          className="size-[min(14px,60%)]"
        />
      )}
    </span>
  );
};

export const LayoutDiagram = memo(
  ({
    layers,
    background,
    className,
  }: {
    layers: Layer[];
    background: string;
    className?: string;
  }) => {
    const library = useMediaLibrary();
    return (
      <div
        aria-hidden
        style={{ background }}
        className={cn(
          "@container relative aspect-video w-full overflow-hidden rounded-md border border-white/8",
          className,
        )}
      >
        {layers
          .filter((layer) => layer.visible)
          .map((layer) => (
            <DiagramLayer key={layer.id} layer={layer} library={library} />
          ))}
      </div>
    );
  },
);

LayoutDiagram.displayName = "LayoutDiagram";
