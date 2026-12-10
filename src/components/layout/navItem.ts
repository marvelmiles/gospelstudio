import { cn } from "../../lib/utils";

/* One look for everything in the header bar: the page links, More and Sign in. The active one gets a grey fill and a blue first icon. */
export const navItemClassName = (active: boolean): string =>
  cn(
    "flex h-8 cursor-pointer items-center justify-center gap-2 rounded-[9px] border-0 bg-transparent text-[13px] font-semibold whitespace-nowrap no-underline transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
    "data-[state=open]:bg-foreground/8 data-[state=open]:text-foreground",
    active
      ? "bg-foreground/8 text-foreground [&>svg:first-child]:text-primary"
      : "text-muted-foreground hover:bg-foreground/6 hover:text-foreground",
  );
