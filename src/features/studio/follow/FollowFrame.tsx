import {
  useEffect,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Search } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { switchFollowTarget } from "./followActions";
import { FollowTargetMenu } from "./FollowTargetMenu";
import {
  claimFollowFocus,
  endFollowSearch,
  setFollowQuery,
  useFollowStore,
} from "./followStore";
import { HintButton } from "./HintButton";
import {
  FOLLOW_TARGET_MENU_ATTRIBUTE,
  nextFollowTarget,
  type FollowTarget,
} from "./lib/followTargets";
import type { StepDirection } from "./lib/passageSteps";
import { useFollowKeys } from "./useFollowKeys";
import { keepFollowDraft, type FollowSync } from "./useFollowSync";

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
  /** Page Up and Page Down. They only change the Preview, so GO LIVE sends the result. */
  onKeyStep: (direction: StepDirection) => void;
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
  onKeyStep,
  onChoose,
  options,
  children,
}: FollowFrameProps) => {
  const query = useFollowStore((state) => state.query);
  const isSearching = query !== "";
  useFollowKeys({ inputRef, onStep: onKeyStep });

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
    else if (isTab)
      switchFollowTarget(nextFollowTarget(targets, active).layer, true);
    else if (direction && isSearching && onChoose) onChoose(direction);
    else return;
    event.preventDefault();
  };

  /* Leaving the search keeps what it found in the Preview. Switching windows is not leaving. */
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    const hasMovedInside =
      event.currentTarget.contains(event.relatedTarget) ||
      (event.relatedTarget instanceof Element &&
        event.relatedTarget.closest(`[${FOLLOW_TARGET_MENU_ATTRIBUTE}]`) !==
          null);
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
        <FollowTargetMenu
          targets={targets}
          active={active}
          inputRef={inputRef}
        />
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
