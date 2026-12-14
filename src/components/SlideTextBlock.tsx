import { useMemo } from "react";
import type { PointerEvent, ReactNode } from "react";
import type { Align, ResolvedStyle, VerticalAlign } from "../types";
import { cn } from "../lib/utils";
import { lineContentOffsets } from "../lib/inlineDocument";
import { analyzeLines, listMarkerLabel } from "../lib/lists";
import type { ListKind, ListLine } from "../lib/lists";
import type { TextSyntax } from "../lib/textSyntax";
import {
  LIST_INDENT_CQW,
  LIST_MARKER_GAP_CQW,
  LIST_MARKER_MIN_CQW,
} from "../lib/slideLayout";
import type { SlideTextEditing } from "../hooks/useSlideTextEditor";
import { FormattedText } from "./FormattedText";

const FLEX_VERTICAL: Record<VerticalAlign, string> = {
  top: "items-start",
  middle: "items-center",
  bottom: "items-end",
};

interface ListItemLineProps {
  item: ListLine & { kind: ListKind };
  align: Align;
  painted: ReactNode;
  editable: boolean;
  scale: number;
}

const ListItemLine = ({
  item,
  align,
  painted,
  editable,
  scale,
}: ListItemLineProps) => {
  const label = listMarkerLabel(item.kind, item.index, item.level);
  const marker = cn("tabular-nums", editable && "select-none");
  const gap = `${LIST_MARKER_GAP_CQW * scale}cqw`;

  if (align !== "left")
    return (
      <>
        <span
          aria-hidden
          contentEditable={false}
          style={{ marginInlineEnd: gap }}
          className={marker}
        >
          {label}
        </span>
        {painted}
      </>
    );

  return (
    <span style={{ gap }} className="flex items-baseline">
      <span
        aria-hidden
        contentEditable={false}
        style={{ minWidth: `${LIST_MARKER_MIN_CQW * scale}cqw` }}
        className={cn(marker, "flex-none text-end")}
      >
        {label}
      </span>
      <span className="flex-1 text-start">{painted}</span>
    </span>
  );
};

interface SlideTextBlockProps {
  lines: string[];
  syntax?: TextSyntax;
  style: ResolvedStyle;
  lineStyles?: ResolvedStyle[];
  selectedLine?: number | null;
  editing?: SlideTextEditing;
  marked?: boolean;
  verticalAlign?: VerticalAlign;
  padding?: string;
  /* Lines already worked out by the caller, so a list cut into parts keeps its numbers. */
  lineItems?: ListLine[];
  /* Multiplies every text size, for words sized to their box. */
  scale?: number;
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
}

export const SlideTextBlock = ({
  lines,
  syntax = "lists",
  style,
  lineStyles,
  selectedLine,
  editing,
  marked,
  verticalAlign = "middle",
  padding,
  lineItems,
  scale = 1,
  onPointerDown,
}: SlideTextBlockProps) => {
  const editable = Boolean(editing);
  const content = useMemo(() => (lines.length ? lines : [""]), [lines]);
  const items = useMemo(
    () => lineItems ?? analyzeLines(content, syntax),
    [lineItems, content, syntax],
  );
  const sourceOffsets = useMemo(
    () => (editable ? lineContentOffsets(content, syntax) : null),
    [editable, content, syntax],
  );
  const outlined = Boolean(marked) || selectedLine != null;

  return (
    <div
      ref={editing?.ref}
      contentEditable={editable || undefined}
      suppressContentEditableWarning={editable}
      spellCheck={editable ? false : undefined}
      role={editable ? "textbox" : undefined}
      aria-multiline={editable || undefined}
      aria-label={editable ? "Slide text" : undefined}
      onKeyDown={editing?.onKeyDown}
      onPointerDown={onPointerDown}
      style={{ padding }}
      className={cn(
        "absolute inset-0 flex outline-none",
        FLEX_VERTICAL[verticalAlign],
        editable && "cursor-text",
      )}
    >
      <div className="w-full">
        {items.map((item, index) => {
          const lineStyle = lineStyles?.[index] ?? style;
          const selected = selectedLine === index;
          const align = lineStyle.align || "center";
          const painted =
            sourceOffsets || item.content ? (
              <FormattedText
                text={item.content}
                baseWeight={lineStyle.fontWeight}
                sourceBase={sourceOffsets?.[index]}
                scale={scale}
              />
            ) : (
              " "
            );
          return (
            <div
              key={index}
              style={{
                textAlign: align,
                color: lineStyle.color,
                fontFamily: `'${lineStyle.fontFamily}', serif`,
                fontWeight: lineStyle.fontWeight,
                fontSize: `${lineStyle.fontSize * scale}cqw`,
                lineHeight: lineStyle.lineHeight,
                letterSpacing: `${(lineStyle.letterSpacing || 0) * scale}cqw`,
                textShadow: lineStyle.textShadow,
                paddingInlineStart: item.level
                  ? `${item.level * LIST_INDENT_CQW * scale + (outlined ? 0.6 : 0)}cqw`
                  : undefined,
              }}
              className={cn(
                "rounded-md outline-offset-2",
                lineStyle.uppercase && "uppercase",
                editable && "whitespace-pre-wrap",
                outlined &&
                  "mx-[-0.6cqw] my-[-0.3cqw] px-[0.6cqw] py-[0.3cqw] outline-[0.25cqw] transition-[outline-color,background-color] duration-150",
                selected
                  ? "bg-foreground/8 outline-primary"
                  : outlined && "outline-transparent outline-dashed",
              )}
            >
              {item.kind ? (
                <ListItemLine
                  item={{ ...item, kind: item.kind }}
                  align={align}
                  painted={painted}
                  editable={editable}
                  scale={scale}
                />
              ) : (
                painted
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
