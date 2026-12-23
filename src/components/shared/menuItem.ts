import type { LucideIcon } from "lucide-react";

export interface MenuItem {
  label?: string;
  icon?: LucideIcon;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  active?: boolean;
  title?: string;
  divider?: boolean;
  /* Shown as a submenu that opens from this item. */
  items?: MenuItem[];
}

export const activeMenuItemClassName =
  "bg-foreground/7 text-primary focus:bg-foreground/8 focus:text-primary [&_svg]:text-primary!";

/* Long menus stop at this height and scroll, so they never cover the whole page. */
export const MENU_MAX_HEIGHT = "28rem";
