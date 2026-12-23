import { useState, type RefObject } from "react";
import { BookOpen, Check, ChevronDown, FileText } from "lucide-react";
import { cn } from "../../../lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { LAYER_NAMES } from "../lib/layerDefaults";
import { switchFollowTarget } from "./followActions";
import { useFollowStore } from "./followStore";
import {
  FOLLOW_TARGET_MENU_ATTRIBUTE,
  type FollowTarget,
} from "./lib/followTargets";

const TARGET_ICONS = { bible: BookOpen, manuscript: FileText };

const triggerClassName =
  "flex h-8 max-w-56 min-w-0 shrink-0 items-center gap-1.5 rounded-[9px] border border-border bg-background px-2.5 text-[12.5px] font-semibold text-foreground";

interface FollowTargetMenuProps {
  targets: FollowTarget[];
  active: FollowTarget;
  inputRef: RefObject<HTMLInputElement | null>;
}

/* The passage or manuscript the search bar changes, picked from the items in the scene. */
export const FollowTargetMenu = ({
  targets,
  active,
  inputRef,
}: FollowTargetMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const ActiveIcon = TARGET_ICONS[active.layer.type];
  const activeName = (
    <>
      <ActiveIcon size={14} className="shrink-0 text-primary" />
      <span className="min-w-0 truncate">{active.layer.name}</span>
    </>
  );

  if (targets.length < 2)
    return (
      <span
        className={triggerClassName}
        title={`The search changes what "${active.layer.name}" shows`}
      >
        {activeName}
      </span>
    );

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={`Pick which of the ${targets.length} items in this scene the search changes`}
          className={cn(
            triggerClassName,
            "cursor-pointer transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring data-[state=open]:border-primary",
          )}
        >
          {activeName}
          <span className="shrink-0 text-[11px] font-bold text-subtle-foreground tabular-nums">
            {targets.indexOf(active) + 1}/{targets.length}
          </span>
          <ChevronDown
            size={14}
            className={cn(
              "shrink-0 text-muted-foreground transition-transform",
              isOpen && "rotate-180",
            )}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-72"
        {...{ [FOLLOW_TARGET_MENU_ATTRIBUTE]: "" }}
        onCloseAutoFocus={(event) => {
          /* Picking mid-search carries on typing where it was. */
          if (useFollowStore.getState().query === "") return;
          event.preventDefault();
          inputRef.current?.focus({ preventScroll: true });
        }}
      >
        <DropdownMenuLabel className="flex items-center justify-between gap-2 text-[11px] font-bold tracking-[0.06em] text-subtle-foreground uppercase">
          Items in this scene
          <span className="flex items-center gap-1 font-medium tracking-normal normal-case touch:hidden">
            <Kbd>Tab</Kbd>
            next
          </span>
        </DropdownMenuLabel>
        {targets.map(({ layer }) => {
          const Icon = TARGET_ICONS[layer.type];
          const isActive = layer.id === active.layer.id;
          return (
            <DropdownMenuItem
              key={layer.id}
              aria-current={isActive ? "true" : undefined}
              title={`Change what "${layer.name}" shows`}
              onSelect={() => {
                if (!isActive)
                  switchFollowTarget(
                    layer,
                    useFollowStore.getState().query !== "",
                  );
              }}
            >
              <Icon className={cn(isActive && "text-primary")} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={cn(
                    "truncate font-semibold",
                    isActive && "text-primary",
                  )}
                >
                  {layer.name}
                </span>
                <span className="text-[11.5px] text-subtle-foreground">
                  {LAYER_NAMES[layer.type]}
                </span>
              </span>
              <Check
                aria-hidden
                className={cn("text-primary", !isActive && "invisible")}
              />
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
