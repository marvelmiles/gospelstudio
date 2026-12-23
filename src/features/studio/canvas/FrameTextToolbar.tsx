import { useMemo, useState } from "react";
import type { FocusEvent, MouseEvent, ReactNode } from "react";
import {
  Blend,
  CaseSensitive,
  CaseUpper,
  Minus,
  MoveHorizontal,
  Plus,
  UnfoldVertical,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FormatToolbar } from "@/components/controls/FormatToolbar";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { FONTS } from "../../../data/slideFonts";
import type { TextFormattingController } from "../../../hooks/useTextFormatting";
import { TEXT_SHADOW_PRESET } from "../../../lib/inlineStyle";
import { cn } from "../../../lib/utils";
import { CANVAS_WIDTH } from "../lib/canvasCoordinates";

/* Sizes inside the words are in hundredths of the canvas width; the toolbar shows them as pixels on the full-size screen. */
const PX_PER_UNIT = CANVAS_WIDTH / 100;

const SIZE_STEP_PX = 2;
const SPACING_STEP_PX = 1;
const LINE_HEIGHT_STEP = 0.1;

export const FRAME_TOOLBAR_ATTRIBUTE = "data-frame-text-toolbar";

/* How the item's words look where the selection has no formatting of its own. */
export interface FrameTextLook {
  fontFamily: string;
  /* In hundredths of the canvas width, like sizes inside the words. */
  fontSize: number;
  letterSpacing: number;
  color: string;
  uppercase: boolean;
  shadow: boolean;
}

interface FrameTextToolbarProps {
  controller: TextFormattingController;
  rect: DOMRect | null;
  look: FrameTextLook;
  lineHeight: number;
  onLineHeight: (lineHeight: number) => void;
  /* Esc while the toolbar has the keyboard. */
  onEscape: () => void;
}

const isField = (target: EventTarget): boolean =>
  target instanceof HTMLSelectElement || target instanceof HTMLInputElement;

/* Buttons keep the text focused so the selection stays; the font list and colour need the click to open. */
const keepTextFocused = (event: MouseEvent) => {
  if (!isField(event.target)) event.preventDefault();
};

const keepFocus = (event: Event) => event.preventDefault();

const HEX = /^#[0-9a-f]{6}$/i;
const SHORT_HEX = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i;

const hexColor = (color: string): string => {
  if (HEX.test(color)) return color;
  const short = SHORT_HEX.exec(color);
  return short
    ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`
    : "#ffffff";
};

const round = (value: number, places: number): number =>
  Number(value.toFixed(places));

interface StepperProps {
  label: string;
  icon?: LucideIcon;
  value: number;
  /* Places after the point shown in the box. */
  decimals: number;
  step: number;
  onChange: (value: number) => void;
}

/* A number to type straight in, or to step with the buttons beside it. Never below zero. */
const Stepper = ({
  label,
  icon: Icon,
  value,
  decimals,
  step,
  onChange,
}: StepperProps) => {
  const [typed, setTyped] = useState<string | null>(null);
  const clamp = (next: number) => Math.max(0, next);
  const change = (direction: 1 | -1) =>
    onChange(round(clamp(value + direction * step), decimals + 2));

  /* Only digits and a point, so nothing below zero can be typed. */
  const type = (text: string) => {
    const digits = text.replace(/[^\d.]/g, "");
    setTyped(digits);
    const next = Number(digits);
    if (digits !== "" && Number.isFinite(next)) onChange(clamp(next));
  };

  return (
    <div
      role="group"
      aria-label={label}
      title={label}
      className="flex h-8 items-center rounded-lg border border-border bg-secondary"
    >
      {Icon && (
        <Icon size={14} aria-hidden className="ml-1.5 text-muted-foreground" />
      )}
      <ToolButton
        label={`Less ${label.toLowerCase()}`}
        onClick={() => change(-1)}
      >
        <Minus size={13} />
      </ToolButton>
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={typed ?? value.toFixed(decimals)}
        onChange={(event) => type(event.target.value)}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={() => setTyped(null)}
        onKeyDown={(event) => {
          if (event.key === "Enter") setTyped(null);
        }}
        className="h-6 w-10 rounded-md bg-transparent text-center text-xs font-semibold tabular-nums outline-none focus:bg-background/60 focus:ring-1 focus:ring-primary"
      />
      <ToolButton
        label={`More ${label.toLowerCase()}`}
        onClick={() => change(1)}
      >
        <Plus size={13} />
      </ToolButton>
    </div>
  );
};

interface ToolButtonProps {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  className?: string;
  children: ReactNode;
}

const ToolButton = ({
  label,
  onClick,
  pressed,
  className,
  children,
}: ToolButtonProps) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={pressed}
    onClick={onClick}
    className={cn(
      "grid h-7 min-w-7 place-items-center rounded-md text-foreground/85 hover:bg-foreground/8",
      pressed && "bg-primary/20 text-primary",
      className,
    )}
  >
    {children}
  </button>
);

/* Floats over the words picked in a frame on the Preview: emphasis, lists, font, size, colour, case, shadow and spacing. */
export const FrameTextToolbar = ({
  controller,
  rect,
  look,
  lineHeight,
  onLineHeight,
  onEscape,
}: FrameTextToolbarProps) => {
  const [lastRect, setLastRect] = useState<DOMRect | null>(rect);
  const [isUsed, setIsUsed] = useState(false);
  if (rect && rect !== lastRect) setLastRect(rect);
  const shownRect = rect ?? (isUsed ? lastRect : null);

  const anchor = useMemo(
    () => ({
      current: { getBoundingClientRect: () => shownRect ?? new DOMRect() },
    }),
    [shownRect],
  );

  if (!shownRect) return null;

  const { style, applyStyle } = controller;
  const fontFamily = style.fontFamily ?? look.fontFamily;
  const fontSize = style.fontSize ?? look.fontSize;
  const letterSpacing = style.letterSpacing ?? look.letterSpacing;
  const color = style.color ?? look.color;
  const uppercase = style.uppercase ?? look.uppercase;
  const capitalize = Boolean(style.capitalize);
  const shadow =
    style.textShadow === undefined ? look.shadow : style.textShadow !== "none";
  const fonts = FONTS.includes(fontFamily) ? FONTS : [fontFamily, ...FONTS];

  const leaveToolbar = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsUsed(false);
  };

  return (
    <Popover open modal={false}>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        side="top"
        role="toolbar"
        aria-label="Text formatting"
        {...{ [FRAME_TOOLBAR_ATTRIBUTE]: "" }}
        onOpenAutoFocus={keepFocus}
        onCloseAutoFocus={keepFocus}
        onEscapeKeyDown={onEscape}
        onMouseDown={keepTextFocused}
        onFocus={() => setIsUsed(true)}
        onBlur={leaveToolbar}
        className="w-auto max-w-[min(94vw,40rem)] p-1.5"
      >
        <FormatToolbar controller={controller} />
        <div className="mt-1.5 flex flex-wrap items-center gap-1 border-t border-border pt-1.5">
          <select
            aria-label="Font"
            title="Font"
            value={fontFamily}
            onChange={(event) => applyStyle("fontFamily", event.target.value)}
            className="h-8 max-w-36 rounded-lg border border-border bg-secondary px-1.5 text-xs"
          >
            {fonts.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
          <Stepper
            label="Size"
            value={fontSize * PX_PER_UNIT}
            decimals={0}
            step={SIZE_STEP_PX}
            onChange={(px) =>
              applyStyle("fontSize", round(px / PX_PER_UNIT, 3))
            }
          />
          <label
            title="Colour"
            className="relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-lg border border-border bg-secondary"
          >
            <span
              aria-hidden
              style={{ background: color }}
              className="size-4 rounded-full border border-foreground/30"
            />
            <input
              type="color"
              aria-label="Colour"
              value={hexColor(color)}
              onChange={(event) => applyStyle("color", event.target.value)}
              className="absolute inset-0 size-full min-w-0 cursor-pointer opacity-0"
            />
          </label>
          <ToolButton
            label="Uppercase"
            pressed={uppercase}
            onClick={() => applyStyle("uppercase", !uppercase)}
            className="h-8"
          >
            <CaseUpper size={16} />
          </ToolButton>
          <ToolButton
            label="Capitalize each word"
            pressed={capitalize}
            onClick={() => applyStyle("capitalize", !capitalize)}
            className="h-8"
          >
            <CaseSensitive size={16} />
          </ToolButton>
          <ToolButton
            label="Text shadow"
            pressed={shadow}
            onClick={() =>
              applyStyle("textShadow", shadow ? "none" : TEXT_SHADOW_PRESET)
            }
            className="h-8"
          >
            <Blend size={15} />
          </ToolButton>
          <Stepper
            label="Letter spacing"
            icon={MoveHorizontal}
            value={letterSpacing * PX_PER_UNIT}
            decimals={0}
            step={SPACING_STEP_PX}
            onChange={(px) =>
              applyStyle("letterSpacing", round(px / PX_PER_UNIT, 3))
            }
          />
          <Stepper
            label="Line height"
            icon={UnfoldVertical}
            value={lineHeight}
            decimals={1}
            step={LINE_HEIGHT_STEP}
            onChange={(next) => onLineHeight(round(next, 2))}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};
