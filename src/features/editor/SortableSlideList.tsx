import { useCallback, useEffect, useRef } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { ActionContextMenu } from "@/components/shared/ContextMenu";
import type { MenuItem } from "@/components/shared/menuItem";
import type { Background, Slide, SlideDeckDoc, Theme } from "../../types";
import { cn } from "../../lib/utils";
import { FIXED_SHORTCUT_BY_TYPE, type TagGroup } from "../../lib/tagGroups";
import { revealInScrollParent } from "../../lib/scrollReveal";
import { SlideThumbnail } from "./SlideThumbnail";

interface SortableSlideListProps {
  slides: Slide[];
  selId: string | null;
  setSelId: (id: string) => void;
  doc: SlideDeckDoc;
  theme: Theme;
  bgMap: Record<string, Background>;
  onReorder: (next: Slide[]) => void;
  slideMenuItems: (slideIndex: number) => MenuItem[];
  tagGroups?: TagGroup[];
}

interface RowProps {
  slide: Slide;
  index: number;
  selId: string | null;
  setSelId: (id: string) => void;
  doc: SlideDeckDoc;
  theme: Theme;
  bgMap: Record<string, Background>;
  slideMenuItems: (slideIndex: number) => MenuItem[];
  shortcutNum?: number;
  fixedShortcut?: { letter: string; label: string };
}

const SortableRow = ({
  slide,
  index,
  selId,
  setSelId,
  doc,
  theme,
  bgMap,
  slideMenuItems,
  shortcutNum,
  fixedShortcut,
}: RowProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: slide.id });

  const selected = slide.id === selId;
  const allSlidesMode = doc.shortcutMode === "all-slides";

  const rowRef = useRef<HTMLDivElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      rowRef.current = node;
      setNodeRef(node);
    },
    [setNodeRef],
  );

  useEffect(() => {
    if (!selected) return;
    const frame = requestAnimationFrame(() => {
      if (rowRef.current) revealInScrollParent(rowRef.current);
    });
    return () => cancelAnimationFrame(frame);
  }, [selected]);

  return (
    <ActionContextMenu
      items={() => slideMenuItems(index)}
      onOpen={() => setSelId(slide.id)}
    >
      <div
        ref={setRefs}
        onClick={() => setSelId(slide.id)}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        className={cn(
          "mb-2 flex cursor-pointer scroll-mt-16 items-stretch gap-2.25 rounded-[11px] border p-1.75",
          selected
            ? "border-primary bg-foreground/8"
            : "border-transparent bg-transparent",
          isDragging && "opacity-40",
        )}
      >
        <div
          {...attributes}
          {...listeners}
          title="Drag to reorder"
          onClick={(e) => e.stopPropagation()}
          className="flex cursor-grab touch-none flex-col justify-center text-subtle-foreground"
        >
          <GripVertical size={15} />
        </div>
        <div className="flex w-8 items-center text-xs text-subtle-foreground tabular-nums">
          {index + 1}
        </div>
        <SlideThumbnail
          slide={slide}
          doc={doc}
          theme={theme}
          bgMap={bgMap}
          selected={selected}
          badges={[
            ...(shortcutNum !== undefined
              ? [
                  {
                    label: String(shortcutNum),
                    title: allSlidesMode
                      ? `Press Ctrl then type ${shortcutNum}, release Ctrl to jump here`
                      : `Press Ctrl then hold and type ${shortcutNum}, release Ctrl to jump here`,
                  },
                ]
              : []),
            ...(fixedShortcut
              ? [
                  {
                    label: fixedShortcut.letter.toUpperCase(),
                    title: `Press Ctrl+${fixedShortcut.letter.toUpperCase()} to jump to first ${fixedShortcut.label} slide`,
                    highlight: true,
                  },
                ]
              : []),
          ]}
        />
      </div>
    </ActionContextMenu>
  );
};

export const SortableSlideList = ({
  slides,
  selId,
  setSelId,
  doc,
  theme,
  bgMap,
  onReorder,
  slideMenuItems,
  tagGroups,
}: SortableSlideListProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = slides.findIndex((s) => s.id === active.id);
    const to = slides.findIndex((s) => s.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(slides, from, to));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={slides.map((s) => s.id)}
        strategy={verticalListSortingStrategy}
      >
        {slides.map((s, i) => {
          const allSlidesMode = doc.shortcutMode === "all-slides";
          const group = tagGroups?.find((g) => g.firstIndex === i);
          const shortcutNum = allSlidesMode ? i + 1 : group?.shortcutNum;
          const fixedShortcut = group
            ? FIXED_SHORTCUT_BY_TYPE[group.type]
            : undefined;
          return (
            <SortableRow
              key={s.id}
              slide={s}
              index={i}
              selId={selId}
              setSelId={setSelId}
              doc={doc}
              theme={theme}
              bgMap={bgMap}
              slideMenuItems={slideMenuItems}
              shortcutNum={shortcutNum}
              fixedShortcut={fixedShortcut}
            />
          );
        })}
      </SortableContext>
    </DndContext>
  );
};
