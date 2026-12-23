import { MoreHorizontal } from "lucide-react";
import { cn } from "../../lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "./IconButton";
import {
  MENU_MAX_HEIGHT,
  activeMenuItemClassName,
  type MenuItem,
} from "./menuItem";

interface MoreMenuProps {
  items: MenuItem[];
  title?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  size?: "sm" | "md";
  filled?: boolean;
}

const menuHeight = {
  maxHeight: `min(var(--radix-dropdown-menu-content-available-height), ${MENU_MAX_HEIGHT})`,
};

const DropdownEntries = ({ items }: { items: MenuItem[] }) =>
  items.map((item, index) => {
    if (item.divider) return <DropdownMenuSeparator key={index} />;
    if (item.items)
      return (
        <DropdownMenuSub key={index}>
          <DropdownMenuSubTrigger title={item.title} disabled={item.disabled}>
            {item.icon && <item.icon />}
            {item.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent
              style={menuHeight}
              className="w-56 overflow-y-auto rounded-xl p-1.5 shadow-overlay"
            >
              <DropdownEntries items={item.items} />
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>
      );
    return (
      <DropdownMenuItem
        key={index}
        title={item.title}
        disabled={item.disabled}
        variant={item.danger ? "destructive" : "default"}
        onSelect={item.onClick}
        className={cn(item.active && activeMenuItemClassName)}
      >
        {item.icon && <item.icon />}
        {item.label}
      </DropdownMenuItem>
    );
  });

export const MoreMenu = ({
  items,
  title = "More actions",
  side = "bottom",
  align = "end",
  size = "md",
  filled,
}: MoreMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <IconButton
        icon={MoreHorizontal}
        title={title}
        size={size}
        filled={filled}
      />
    </DropdownMenuTrigger>
    <DropdownMenuContent
      side={side}
      align={align}
      className="min-w-52.5"
      style={menuHeight}
    >
      <DropdownEntries items={items} />
    </DropdownMenuContent>
  </DropdownMenu>
);
