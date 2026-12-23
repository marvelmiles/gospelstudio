import {
  useEffect,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { BookOpen, FileText, Search } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import type { DeckLayer } from "../types/layer";
import { isDeckLayer } from "../lib/deckContent";
import { previewSceneOf } from "../lib/productionFactory";
import { selectLayer, useEditorStore } from "../store/editorStore";
import { useProductionStore } from "../store/productionStore";
import {
  chooseFollowTarget,
  claimFollowFocus,
  endFollowSearch,
  setFollowQuery,
  useFollowStore,
} from "./followStore";
import { HintButton } from "./HintButton";
import { nextFollowTarget, type FollowTarget } from "./lib/followTargets";
import type { StepDirection } from "./lib/passageSteps";
import { useFollowKeys } from "./useFollowKeys";
import { keepFollowDraft, type FollowSync } from "./useFollowSync";

const TARGET_ICONS = { bible: BookOpen, manuscript: FileText };

/* Following a deck item that is selected moves the selection too, so the sidebar and the bar agree. */
const switchTarget = (layer: DeckLayer, takesFocus: boolean): void => {
  chooseFollowTarget(layer.id, takesFocus);
  const { selectedLayerId } = useEditorStore.getState();
  const { production } = useProductionStore.getState();
  const selected =
    production &&
    previewSceneOf(production).layers.find(
      (entry) => entry.id === selectedLayerId,
    );
  if (selected && isDeckLayer(selected)) selectLayer(layer.id);
};

export interface FollowBarProps {
  targets: FollowTarget[];
  active: FollowTarget;
  className?: string;
}

interface FollowFrameProps extends FollowBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  sync: FollowSync;
  inputLabel: string;
  placeholder: string;
  /** How the typed words were understood, such as "Romans 8:28". */
  reading: string;
  canSubmit: boolean;
  onSubmit: () => void | Promise<void>;
  onStep: (direction: StepDirection) => void;
  /** Moves between the matches. Left out when there is nothing to move through. */
  onChoose?: (direction: StepDirection) => void;
  options?: ReactNode;
  children: ReactNode;
}

export const FollowFrame = ({
  targets,
  active,
  className,
  inputRef,
  sync,
  inputLabel,
  placeholder,
  reading,
  canSubmit,
  onSubmit,
  onStep,
  onChoose,
  options,
  children,
}: FollowFrameProps) => {
  const query = useFollowStore((state) => state.query);
  const isSearching = query !== "";
  useFollowKeys({ inputRef, onStep });

  useEffect(() => {
    if (claimFollowFocus()) inputRef.current?.focus({ preventScroll: true });
  }, [inputRef]);

  const submit = async () => {
    await onSubmit();
    if (!useFollowStore.getState().query) inputRef.current?.blur();
  };

  const cancel = () => {
    endFollowSearch();
    inputRef.current?.blur();
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    /* While words are being typed, undo belongs to them and not to the scene. */
    if ((event.ctrlKey || event.metaKey) && isSearching) {
      if (/^[zy]$/i.test(event.key)) event.stopPropagation();
      return;
    }
    const isTab = event.key === "Tab" && !event.shiftKey && targets.length > 1;
    const direction =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : null;

    if (event.key === "Enter") void submit();
    else if (event.key === "Escape") cancel();
    else if (isTab) switchTarget(nextFollowTarget(targets, active).layer, true);
    else if (direction && isSearching && onChoose) onChoose(direction);
    else return;
    event.preventDefault();
  };

  /* Leaving the search keeps what it found in the Preview. Switching windows is not leaving. */
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    const hasMovedInside = event.currentTarget.contains(event.relatedTarget);
    const isWindowBlur = document.activeElement === event.target;
    if (!hasMovedInside && !isWindowBlur) keepFollowDraft();
  };

  return (
    <section
      aria-label="Find and follow"
      onBlur={onBlur}
      className={cn(
        "group/follow @container/follow flex shrink-0 flex-col overflow-hidden rounded-[14px] border border-input bg-card transition-shadow",
        "has-[input:focus]:border-primary has-[input:focus]:ring-[3px] has-[input:focus]:ring-primary/30",
        className,
      )}
    >
      <div className="flex min-h-12 flex-wrap items-center gap-x-2.5 gap-y-1.5 px-2 py-1.5">
        <TargetPicker targets={targets} active={active} />
        <div className="relative flex min-w-40 flex-1 items-center">
          <Search
            size={16}
            className="pointer-events-none absolute left-1.5 text-subtle-foreground"
          />
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => setFollowQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            aria-label={inputLabel}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint={sync.isOnAir ? "send" : "done"}
            className={cn(
              "h-8.5 border-0 bg-transparent pr-1 pl-8 shadow-none focus-visible:ring-0 dark:bg-transparent",
              isSearching && "text-base font-semibold md:text-base",
            )}
          />
          <span
            aria-live="polite"
            className="max-w-[55%] shrink-0 truncate text-[12.5px] font-medium text-subtle-foreground empty:hidden"
          >
            {isSearching ? reading : ""}
          </span>
        </div>
        {isSearching ? (
          <div
            className="flex shrink-0 items-center gap-0.5"
            onMouseDown={(event) => event.preventDefault()}
          >
            <HintButton
              keyName="Enter"
              disabled={!canSubmit}
              title={
                sync.isOnAir
                  ? "Show this on the live screen now"
                  : "Keep this in the preview. This scene is not on the live screen yet"
              }
              className={cn(sync.isOnAir && "text-destructive-foreground")}
              onClick={() => void submit()}
            >
              {sync.isOnAir ? "Live" : "Keep"}
            </HintButton>
            <HintButton
              keyName="Esc"
              title="Go back to what was shown before"
              onClick={cancel}
            >
              <span className="@max-[45rem]/follow:@lg/follow:sr-only">
                Put back
              </span>
            </HintButton>
          </div>
        ) : (
          targets.length > 1 && (
            <span className="hidden shrink-0 items-center gap-1.5 text-[12px] font-medium text-muted-foreground group-has-[input:focus]/follow:flex touch:hidden">
              <Kbd>Tab</Kbd>
              Switch
            </span>
          )
        )}
        {options}
      </div>
      <div
        onMouseDown={(event) => event.preventDefault()}
        className="flex min-h-39 flex-1 flex-col gap-2 border-t border-border px-3 py-2.5 low:min-h-30 low:gap-1.5 low:py-2 lowest:min-h-19.5"
      >
        {children}
      </div>
    </section>
  );
};

const TargetPicker = ({ targets, active }: FollowBarProps) => (
  <div
    role="group"
    aria-label="What to change"
    className="flex max-w-full shrink-0 gap-0.5 overflow-x-auto rounded-[9px] border border-border bg-background p-0.75"
  >
    {targets.map((target) => {
      const { layer, label } = target;
      const Icon = TARGET_ICONS[layer.type];
      const isActive = layer.id === active.layer.id;
      return (
        <button
          key={layer.id}
          type="button"
          aria-pressed={isActive}
          title={`Change what "${layer.name}" shows`}
          onClick={() => {
            if (!isActive)
              switchTarget(layer, useFollowStore.getState().query !== "");
          }}
          className={cn(
            "flex h-7 max-w-40 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset",
            isActive
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon size={14} className="shrink-0" />
          <span
            className={cn(
              "truncate",
              !isActive && "@max-2xl/follow:@lg/follow:sr-only",
            )}
          >
            {label}
          </span>
        </button>
      );
    })}
  </div>
);
