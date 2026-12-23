import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import {
  ContextMenu as ContextMenuRoot,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPortal,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  MENU_MAX_HEIGHT,
  activeMenuItemClassName,
  type MenuItem,
} from "./menuItem";

interface ActionContextMenuProps {
  items: () => MenuItem[];
  onOpen?: () => void;
  children: ReactNode;
}

const menuHeight = {
  maxHeight: `min(var(--radix-context-menu-content-available-height), ${MENU_MAX_HEIGHT})`,
};

const ContextMenuEntries = ({ items }: { items: MenuItem[] }) =>
  items.map((item, index) => {
    if (item.divider) return <ContextMenuSeparator key={index} />;
    if (item.items)
      return (
        <ContextMenuSub key={index}>
          <ContextMenuSubTrigger
            title={item.title}
            disabled={item.disabled}
            className="gap-2"
          >
            {item.icon && <item.icon />}
            {item.label}
          </ContextMenuSubTrigger>
          <ContextMenuPortal>
            <ContextMenuSubContent
              style={menuHeight}
              className="w-56 overflow-y-auto rounded-xl p-1.5 shadow-overlay"
            >
              <ContextMenuEntries items={item.items} />
            </ContextMenuSubContent>
          </ContextMenuPortal>
        </ContextMenuSub>
      );
    return (
      <ContextMenuItem
        key={index}
        title={item.title}
        disabled={item.disabled}
        variant={item.danger ? "destructive" : "default"}
        onSelect={item.onClick}
        className={cn(item.active && activeMenuItemClassName)}
      >
        {item.icon && <item.icon />}
        {item.label}
      </ContextMenuItem>
    );
  });

export const ActionContextMenu = ({
  items,
  onOpen,
  children,
}: ActionContextMenuProps) => (
  <ContextMenuRoot onOpenChange={(open) => open && onOpen?.()}>
    <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
    <ContextMenuContent className="w-49" style={menuHeight}>
      <ContextMenuEntries items={items()} />
    </ContextMenuContent>
  </ContextMenuRoot>
);
