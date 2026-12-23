import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, ChevronDown, GalleryHorizontal, Plus } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { IconButton } from "@/components/shared/IconButton";
import { ActionContextMenu } from "@/components/shared/ContextMenu";
import { MoreMenu } from "@/components/shared/MoreMenu";
import type { MenuItem } from "@/components/shared/menuItem";
import type { Scene } from "../types/scene";
import { useProductionStore } from "../store/productionStore";
import { moveScene, showSceneInPreview } from "../store/sceneActions";
import { LayoutDiagram } from "./LayoutDiagram";
import { useSceneMenu } from "./useSceneMenu";

const NO_SCENES: Scene[] = [];

const LiveTag = () => (
  <span className="shrink-0 rounded-sm bg-destructive px-1.25 py-px text-[9.5px] font-extrabold tracking-[0.06em] text-white uppercase">
    Live
  </span>
);

/* The scenes of the production, in the header so the Preview keeps its room. */
export const ScenesMenu = () => {
  const scenes = useProductionStore(
    (state) => state.production?.scenes ?? NO_SCENES,
  );
  const previewSceneId = useProductionStore(
    (state) => state.production?.previewSceneId,
  );
  const liveSceneId = useProductionStore(
    (state) => state.production?.program?.sceneId,
  );
  const sceneMenu = useSceneMenu();
  const [isOpen, setIsOpen] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const previewIndex = scenes.findIndex((scene) => scene.id === previewSceneId);
  const previewScene = scenes[previewIndex];
  if (!previewScene) return null;

  /* A menu action opens a dialog or changes the Preview, so the list gets out of its way first. */
  const closingFirst = (items: MenuItem[]): MenuItem[] =>
    items.map((item) => {
      const { onClick } = item;
      return {
        ...item,
        items: item.items && closingFirst(item.items),
        onClick:
          onClick &&
          (() => {
            setIsOpen(false);
            onClick();
          }),
      };
    });

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const targetIndex = scenes.findIndex((scene) => scene.id === over.id);
    if (targetIndex >= 0) moveScene(String(active.id), targetIndex);
  };

  const addScene = () => {
    setIsOpen(false);
    sceneMenu.addScene();
  };

  return (
    <div className="flex min-w-0 items-center gap-0.5 rounded-lg border border-border bg-background/40 p-0.5">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="max-w-60 min-w-0 gap-1.5 px-2"
            title="Switch, add or rearrange the scenes of this production"
          >
            <GalleryHorizontal className="text-primary" />
            <span className="text-[11px] font-bold text-subtle-foreground tabular-nums">
              {previewIndex + 1}/{scenes.length}
            </span>
            <span className="min-w-0 truncate text-[13px] text-foreground">
              {previewScene.name}
            </span>
            {previewScene.id === liveSceneId && <LiveTag />}
            <ChevronDown className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="flex w-80 flex-col p-1"
          onCloseAutoFocus={(event) => {
            /* Rename and the other dialogs open as the list closes: leave focus in them. */
            if (document.activeElement?.closest('[role="dialog"]')) {
              event.preventDefault();
            }
          }}
        >
          <p className="m-0 px-2 pt-1 pb-1.5 text-[11px] font-bold tracking-[0.06em] text-subtle-foreground uppercase">
            Scenes
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={scenes.map((scene) => scene.id)}
              strategy={verticalListSortingStrategy}
            >
              <ol
                aria-label="Scenes"
                className="m-0 flex max-h-[min(28rem,65vh)] list-none flex-col gap-0.5 overflow-y-auto p-0"
              >
                {scenes.map((scene, index) => (
                  <SceneRow
                    key={scene.id}
                    scene={scene}
                    number={index + 1}
                    isPreview={scene.id === previewSceneId}
                    isLive={scene.id === liveSceneId}
                    menuItems={closingFirst(sceneMenu.menuItems(scene))}
                    onShow={() => {
                      showSceneInPreview(scene.id);
                      setIsOpen(false);
                    }}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
          <Button
            variant="ghost"
            size="sm"
            className="mt-1 justify-start"
            onClick={addScene}
          >
            <Plus />
            New scene
          </Button>
        </PopoverContent>
      </Popover>
      <IconButton
        icon={Plus}
        size="sm"
        title="Add a scene from a ready-made layout or start blank"
        onClick={addScene}
      />
      {sceneMenu.dialogs}
    </div>
  );
};

interface SceneRowProps {
  scene: Scene;
  number: number;
  isPreview: boolean;
  isLive: boolean;
  menuItems: MenuItem[];
  onShow: () => void;
}

const SceneRow = ({
  scene,
  number,
  isPreview,
  isLive,
  menuItems,
  onShow,
}: SceneRowProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: scene.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "relative z-10 opacity-60")}
    >
      <ActionContextMenu items={() => menuItems}>
        <div
          className={cn(
            "flex items-center gap-1 rounded-md pr-1 transition-colors",
            isPreview ? "bg-foreground/8" : "hover:bg-accent",
          )}
        >
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={onShow}
            aria-current={isPreview ? "true" : undefined}
            aria-label={`Scene ${number}: ${scene.name}${isLive ? ", on the live screen" : ""}. Click to prepare it, drag to reorder.`}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md p-1.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <LayoutDiagram
              layers={scene.layers}
              background={scene.background}
              className={cn(
                "w-18 shrink-0",
                isLive && "ring-2 ring-destructive/80",
              )}
            />
            <span className="w-4 shrink-0 text-right text-[11px] font-bold text-subtle-foreground tabular-nums">
              {number}
            </span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-[13px] font-semibold",
                isPreview ? "text-primary" : "text-foreground",
              )}
            >
              {scene.name}
            </span>
            {isLive && <LiveTag />}
            <Check
              size={15}
              aria-hidden
              className={cn("shrink-0 text-primary", !isPreview && "invisible")}
            />
          </button>
          <MoreMenu
            items={menuItems}
            size="sm"
            title={`More actions for ${scene.name}`}
          />
        </div>
      </ActionContextMenu>
    </li>
  );
};
