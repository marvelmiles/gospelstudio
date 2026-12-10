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
}

export const activeMenuItemClassName =
  "bg-foreground/7 text-primary focus:bg-foreground/8 focus:text-primary [&_svg]:text-primary!";
