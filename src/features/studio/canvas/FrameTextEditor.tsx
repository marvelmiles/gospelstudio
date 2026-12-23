import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { SlideDeckDoc, Theme } from "../../../types";
import {
  useTextFormatting,
  type EditHistory,
  type TextChangeMeta,
} from "../../../hooks/useTextFormatting";
import {
  useSlideTextEditor,
  type SlideTextEditing,
} from "../../../hooks/useSlideTextEditor";
import { afterMenusClose } from "../../../lib/focusAfterMenus";
import { resolveStyle } from "../../../lib/resolve";
import { slideBodySyntax, type TextSyntax } from "../../../lib/textSyntax";
import { trimLineOverrides } from "../../editor/deckEditor/slideEditHelpers";
import type { DeckLayer, Layer, TextLayer } from "../types/layer";
import { isDeckLayer } from "../lib/deckContent";
import { clampIndex } from "../lib/slidePosition";
import { CANVAS_WIDTH } from "../lib/canvasCoordinates";
import { useDeckLook, useResolvedBackground } from "../hooks/useContentLook";
import { DeckElement, FittedSlide } from "../elements/DeckElement";
import { FittedText } from "../elements/TextElement";
import { LayerBackdrop } from "../elements/LayerBackdrop";
import { useDraftHistory } from "../hooks/useDraftHistory";
import { finishTextEdit } from "../store/editorStore";
import { changeLayerContent } from "../store/layerActions";
import { saveDeckText } from "../store/deckTextActions";
import {
  KEEPS_TEXT_EDITING_ATTRIBUTE,
  useOfferFrameDraft,
  useOfferFrameUndo,
} from "./frameEditing";
import {
  FRAME_TOOLBAR_ATTRIBUTE,
  FrameTextToolbar,
  type FrameTextLook,
} from "./FrameTextToolbar";

export const TEXT_EDITING_FRAME_ATTRIBUTE = "data-text-editing-frame";

const STAYS_EDITING = `[${TEXT_EDITING_FRAME_ATTRIBUTE}], [${FRAME_TOOLBAR_ATTRIBUTE}], [${KEEPS_TEXT_EDITING_ATTRIBUTE}]`;

const isUndoKey = (event: KeyboardEvent): boolean => {
  if (!event.ctrlKey && !event.metaKey) return false;
  const key = event.key.toLowerCase();
  return key === "z" || key === "y";
};

const mergeKeyOf = ({ typing, coalesceKey }: TextChangeMeta): string | null =>
  typing ? "typing" : (coalesceKey ?? null);

interface FrameEditingOptions {
  text: string;
  syntax: TextSyntax;
  history: EditHistory;
  onChange: (text: string, meta: TextChangeMeta) => void;
}

/* Typing straight into a frame: the caret starts after the last word, Esc or a click elsewhere finishes. */
const useFrameEditing = ({
  text,
  syntax,
  history,
  onChange,
}: FrameEditingOptions) => {
  const formatting = useTextFormatting({
    value: text,
    onChange,
    history,
    syntax,
  });
  useOfferFrameUndo({
    canUndo: formatting.canUndo,
    canRedo: formatting.canRedo,
    undo: formatting.undo,
    redo: formatting.redo,
  });
  const {
    ref: attachEditor,
    onKeyDown: editorKeyDown,
    selectionRect,
    focusAt,
  } = useSlideTextEditor({ text, formatting });
  const [root, setRoot] = useState<HTMLDivElement | null>(null);

  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      attachEditor(node);
      setRoot(node);
    },
    [attachEditor],
  );

  useEffect(() => {
    if (!root) return;
    return afterMenusClose(() => {
      const box = root.getBoundingClientRect();
      focusAt({ x: box.right - 1, y: box.bottom - 1 });
    });
  }, [root, focusAt]);

  useEffect(() => {
    const finishOutside = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest?.(STAYS_EDITING)) finishTextEdit();
    };
    /* Esc finishes from the words or from the toolbar, unless a dialog above it takes Esc first. */
    const finishOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target as Element | null;
      if (target?.closest?.('[role="dialog"]')) return;
      event.preventDefault();
      finishTextEdit();
    };
    document.addEventListener("pointerdown", finishOutside, true);
    window.addEventListener("keydown", finishOnEscape);
    return () => {
      document.removeEventListener("pointerdown", finishOutside, true);
      window.removeEventListener("keydown", finishOnEscape);
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    editorKeyDown(event);
    /* Undo inside the words never reaches the production's own undo. */
    if (isUndoKey(event)) event.preventDefault();
  };

  const editing: SlideTextEditing = {
    ref,
    onKeyDown,
    selectionRect,
    focusAt,
  };
  return { formatting, editing };
};

/* The typed words reach the scene when typing finishes, or sooner when GO LIVE asks for them, so undo in the production takes back the whole edit in one step. */
const useSavedDraft = <T,>(
  draft: T,
  original: T,
  save: (from: T, to: T) => void,
): void => {
  const latest = useRef({ draft, save });
  const savedRef = useRef(original);
  const [saved, setSaved] = useState(original);
  useEffect(() => {
    latest.current = { draft, save };
  });
  const saveNow = useCallback(() => {
    const { draft: current, save: write } = latest.current;
    if (Object.is(current, savedRef.current)) return;
    write(savedRef.current, current);
    savedRef.current = current;
    setSaved(current);
  }, []);
  useEffect(() => saveNow, [saveNow]);
  useOfferFrameDraft({ changed: !Object.is(draft, saved), save: saveNow });
};

interface TextDraft {
  content: string;
  lineHeight: number;
}

interface TextEdit {
  layer: TextLayer;
  original: TextDraft;
  draft: TextDraft;
}

const saveTextDraft = ({ layer, original, draft }: TextEdit): void => {
  if (
    draft.content === original.content &&
    draft.lineHeight === original.lineHeight
  )
    return;
  changeLayerContent<TextLayer>(layer.id, {
    content: draft.content,
    text: { ...layer.text, lineHeight: draft.lineHeight },
  });
};

const TextFrameEditor = ({ layer }: { layer: TextLayer }) => {
  const [original] = useState<TextDraft>(() => ({
    content: layer.content,
    lineHeight: layer.text.lineHeight,
  }));
  const { draft, change, history } = useDraftHistory(original);
  useSavedDraft(draft, original, (from, to) =>
    saveTextDraft({ layer, original: from, draft: to }),
  );
  const { formatting, editing } = useFrameEditing({
    text: draft.content,
    syntax: "plain",
    history,
    onChange: (content, meta) =>
      change((current) => ({ ...current, content }), {
        caret: meta.caret,
        mergeKey: mergeKeyOf(meta),
      }),
  });
  const text = { ...layer.text, lineHeight: draft.lineHeight };
  const shown: TextLayer = { ...layer, content: draft.content, text };
  const look: FrameTextLook = {
    fontFamily: text.fontFamily,
    fontSize: (text.fontSize / CANVAS_WIDTH) * 100,
    letterSpacing: 0,
    color: text.color,
    uppercase: text.uppercase,
    shadow: text.shadow,
  };

  return (
    <>
      <div className="@container relative size-full">
        <LayerBackdrop fill={layer.fill} />
        <FittedText
          layer={shown}
          containerWidth={layer.dimensions.width}
          shadow={text.shadow}
          editing={editing}
        />
      </div>
      <FrameTextToolbar
        controller={formatting}
        rect={editing.selectionRect}
        onEscape={finishTextEdit}
        look={look}
        lineHeight={draft.lineHeight}
        onLineHeight={(lineHeight) =>
          change((current) => ({ ...current, lineHeight }), {
            caret: null,
            mergeKey: "lineHeight",
          })
        }
      />
    </>
  );
};

const withSlideText = (
  doc: SlideDeckDoc,
  slideId: string,
  text: string,
): SlideDeckDoc => ({
  ...doc,
  slides: doc.slides.map((slide) => {
    if (slide.id !== slideId) return slide;
    const lines = text.split("\n");
    return {
      ...slide,
      lines,
      lineOverrides: trimLineOverrides(slide.lineOverrides, lines.length),
    };
  }),
});

/* One line height for the whole item, so no slide keeps an older one of its own. */
const withLineHeight = (
  doc: SlideDeckDoc,
  lineHeight: number,
): SlideDeckDoc => ({
  ...doc,
  style: { ...doc.style, lineHeight },
  slides: doc.slides.map((slide) => {
    const { lineHeight: _ownLineHeight, ...overrides } = slide.overrides;
    return { ...slide, overrides };
  }),
});

interface DeckDraftEditorProps {
  layer: DeckLayer;
  source: SlideDeckDoc;
  theme: Theme;
}

const DeckDraftEditor = ({ layer, source, theme }: DeckDraftEditorProps) => {
  const [original] = useState(source);
  const { draft, change, history } = useDraftHistory(source);
  useSavedDraft(draft, original, (from, to) => saveDeckText(layer, from, to));

  const slide = draft.slides[clampIndex(layer.slideIndex, draft.slides.length)];
  const slideId = slide.id;
  const { formatting, editing } = useFrameEditing({
    text: slide.lines.join("\n"),
    syntax: slideBodySyntax(slide),
    history,
    onChange: (text, meta) =>
      change((doc) => withSlideText(doc, slideId, text), {
        caret: meta.caret,
        mergeKey: mergeKeyOf(meta),
      }),
  });
  const background = useResolvedBackground(slide, draft, theme);
  const style = resolveStyle(slide, draft, theme);
  const look: FrameTextLook = {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    letterSpacing: style.letterSpacing || 0,
    color: style.color,
    uppercase: style.uppercase,
    shadow: Boolean(style.textShadow) && style.textShadow !== "none",
  };

  return (
    <>
      <div className="relative size-full overflow-hidden">
        <LayerBackdrop fill={layer.fill} source={background} />
        <div className="absolute inset-0">
          <FittedSlide
            layer={layer}
            doc={draft}
            slide={slide}
            theme={theme}
            live
            editing={editing}
          />
        </div>
      </div>
      <FrameTextToolbar
        controller={formatting}
        rect={editing.selectionRect}
        onEscape={finishTextEdit}
        look={look}
        lineHeight={style.lineHeight}
        onLineHeight={(lineHeight) =>
          change((doc) => withLineHeight(doc, lineHeight), {
            caret: null,
            mergeKey: "lineHeight",
          })
        }
      />
    </>
  );
};

const DeckFrameEditor = ({ layer }: { layer: DeckLayer }) => {
  const { doc, theme } = useDeckLook(layer);
  if (!doc?.slides.length || !theme) return <DeckElement layer={layer} />;
  return <DeckDraftEditor layer={layer} source={doc} theme={theme} />;
};

/* The item's own words, made editable where they show on the Preview. */
export const FrameTextEditor = ({ layer }: { layer: Layer }) => {
  if (layer.type === "text") return <TextFrameEditor layer={layer} />;
  if (isDeckLayer(layer)) return <DeckFrameEditor layer={layer} />;
  return null;
};
