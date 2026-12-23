import { useState, type MouseEvent } from "react";
import {
  CircleCheck,
  LoaderCircle,
  Redo2,
  Settings,
  TriangleAlert,
  Undo2,
  Video,
} from "lucide-react";
import routes from "../../../routes";
import { Separator } from "@/components/ui/separator";
import { IconButton } from "@/components/shared/IconButton";
import {
  flushSave,
  redo,
  undo,
  useProductionStore,
  type SaveState,
} from "../store/productionStore";
import {
  KEEPS_TEXT_EDITING_ATTRIBUTE,
  useFrameEditingStore,
} from "../canvas/frameEditing";
import { DeviceSoundControls } from "./DeviceSoundControls";
import { ProductionMenu } from "./ProductionMenu";
import { ProjectorControl } from "./ProjectorControl";
import { StudioSettingsDialog } from "./StudioSettingsDialog";
import { ScenesMenu } from "../scenes/ScenesMenu";
import { RecordControl } from "../recording/RecordControl";
import { LiveStreamControl } from "../../liveStream/components/LiveStreamControl";

const KEEPS_TEXT_EDITING = { [KEEPS_TEXT_EDITING_ATTRIBUTE]: "" };

/* Keeps the caret in the words being typed when Undo or Redo is pressed. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

const useUndoActions = () => {
  const frame = useFrameEditingStore((state) => state.undo);
  const canUndo = useProductionStore((state) => state.past.length > 0);
  const canRedo = useProductionStore((state) => state.future.length > 0);
  return frame ?? { canUndo, canRedo, undo, redo };
};

export const ProductionHeader = () => {
  const { canUndo, canRedo, undo: undoLast, redo: redoLast } = useUndoActions();
  const saveState = useProductionStore((state) => state.saveState);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-border bg-sidebar/60 px-3 py-2 laptop:px-4">
      {/* A production holds its scenes, so the two lists sit side by side. */}
      <div className="flex min-w-0 items-center gap-1">
        <ProductionMenu />
        <ScenesMenu />
      </div>
      <SaveStatus saveState={saveState} />

      <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
        <IconButton
          icon={Undo2}
          title="Undo (Ctrl+Z)"
          disabled={!canUndo}
          onClick={undoLast}
          onMouseDown={keepFocus}
          {...KEEPS_TEXT_EDITING}
        />
        <IconButton
          icon={Redo2}
          title="Redo (Ctrl+Y)"
          disabled={!canRedo}
          onClick={redoLast}
          onMouseDown={keepFocus}
          {...KEEPS_TEXT_EDITING}
        />
        <Separator
          orientation="vertical"
          className="mx-1.5 data-[orientation=vertical]:h-6"
        />
        <DeviceSoundControls />
        <RecordControl />
        <LiveStreamControl />
        <IconButton
          icon={Video}
          title="Share a camera: opens a tab that turns this or another device into a Studio camera"
          onClick={openCameraShare}
        />
        <ProjectorControl />
        <IconButton
          icon={Settings}
          title="Studio settings"
          onClick={() => setIsSettingsOpen(true)}
        />
      </div>

      {isSettingsOpen && (
        <StudioSettingsDialog onClose={() => setIsSettingsOpen(false)} />
      )}
    </header>
  );
};

const openCameraShare = (): void => {
  window.open(routes.cameraShare(), "_blank", "noopener");
};

const SaveStatus = ({ saveState }: { saveState: SaveState }) => {
  if (saveState === "failed")
    return (
      <button
        type="button"
        onClick={() => void flushSave()}
        className="inline-flex items-center gap-1 rounded-md text-[12px] font-semibold text-destructive-soft underline-offset-4 hover:underline"
      >
        <TriangleAlert size={14} />
        Not saved. Try again
      </button>
    );
  const isSaved = saveState === "saved";
  return (
    <span
      aria-live="polite"
      title="Everything saves on this device by itself"
      className="inline-flex items-center gap-1 text-[12px] text-subtle-foreground"
    >
      {isSaved ? (
        <CircleCheck size={14} />
      ) : (
        <LoaderCircle size={14} className="animate-spin" />
      )}
      {isSaved ? "Saved" : "Saving"}
    </span>
  );
};
