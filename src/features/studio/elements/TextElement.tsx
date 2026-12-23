import { useMemo } from "react";
import { cn } from "../../../lib/utils";
import { FormattedText } from "../../../components/FormattedText";
import type { SlideTextEditing } from "../../../hooks/useSlideTextEditor";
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
  editing,
}: {
  layer: TextLayer;
  containerWidth: number;
  shadow: boolean;
  /* Typing in the frame: all the words show as one part, each mapped to where it sits in the text. */
  editing?: SlideTextEditing;
}) => {
  const shownFitting = useTextFitting();
  const isEditing = Boolean(editing);
  const fitting = useMemo(
    () => (isEditing ? { ...shownFitting, breakdown: false } : shownFitting),
    [isEditing, shownFitting],
  );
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
        ref={editing?.ref}
        contentEditable={isEditing || undefined}
        suppressContentEditableWarning={isEditing}
        spellCheck={isEditing ? false : undefined}
        role={isEditing ? "textbox" : undefined}
        aria-multiline={isEditing || undefined}
        aria-label={isEditing ? "Text" : undefined}
        onKeyDown={editing?.onKeyDown}
        style={{
          ...typeStyle({ ...text, shadow }),
          fontSize: inContainer(layout.fontSize),
        }}
        className={cn(
          "w-full break-words whitespace-pre-wrap",
          isEditing && "cursor-text outline-none",
        )}
      >
        <FormattedText
          text={isEditing ? layer.content : layout.contentAt(layer.part)}
          baseWeight={text.fontWeight}
          sourceBase={isEditing ? 0 : undefined}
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
