import { useMemo } from "react";
import { FormattedText } from "../../../components/FormattedText";
import type { TextLayer } from "../types/layer";
import { CANVAS_WIDTH } from "../lib/canvasCoordinates";
import { layoutText } from "../lib/textLayout";
import { useTextFitting } from "../hooks/useTextFitting";
import { LayerBackdrop } from "./LayerBackdrop";
import { panelStyle, typeStyle } from "./textAppearanceStyle";

/* Lengths are drawn against the nearest container: the item's own frame on a stage, or the whole canvas in a thumbnail. */
export const FittedText = ({
  layer,
  containerWidth,
  shadow,
}: {
  layer: TextLayer;
  containerWidth: number;
  shadow: boolean;
}) => {
  const fitting = useTextFitting();
  const layout = useMemo(() => layoutText(layer, fitting), [layer, fitting]);
  const { text } = layer;
  const inContainer = (canvasPx: number) =>
    `${(canvasPx / containerWidth) * 100}cqw`;

  return (
    <div
      style={{
        ...panelStyle(
          layout.overflows ? { ...text, verticalAlign: "top" } : text,
        ),
        padding: inContainer(text.padding),
      }}
      className="relative flex size-full flex-col overflow-hidden"
    >
      <div
        style={{
          ...typeStyle({ ...text, shadow }),
          fontSize: inContainer(layout.fontSize),
        }}
        className="w-full break-words whitespace-pre-wrap"
      >
        <FormattedText
          text={layout.contentAt(layer.part)}
          baseWeight={text.fontWeight}
          scale={(layout.scale * CANVAS_WIDTH) / containerWidth}
        />
      </div>
    </div>
  );
};

export const TextElement = ({ layer }: { layer: TextLayer }) => (
  <div className="@container relative size-full">
    <LayerBackdrop fill={layer.fill} />
    <FittedText
      layer={layer}
      containerWidth={layer.dimensions.width}
      shadow={layer.text.shadow}
    />
  </div>
);
