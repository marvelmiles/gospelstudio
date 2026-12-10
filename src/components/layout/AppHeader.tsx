import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, LayoutGrid, Menu } from "lucide-react";
import { useWindowSize } from "usehooks-ts";
import { cn } from "../../lib/utils";
import { IconButton } from "@/components/shared/IconButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { activeMenuItemClassName } from "@/components/shared/menuItem";
import { NavDrawer } from "./NavDrawer";
import { navItemClassName } from "./navItem";
import { useAppNavigation, type AppNavigationItem } from "./appNavigation";
import { APP_ICON_PATH, APP_NAME } from "../../lib/appInfo";
import { isAccountsAvailable } from "../../lib/apiServer";
import routes, { isRouteActive } from "../../routes";
import { AccountMenu } from "../../features/account/components/AccountMenu";
import { PlanStatusChip } from "../../features/billing/components/PlanStatusChip";

/* Widths at which the bar changes shape. Below DRAWER_BELOW everything moves into the slide-out drawer. */
const LABELLED_FROM = 1180;
const WORDMARK_FROM = 860;
const DRAWER_BELOW = 640;
const ROOMY_FROM = 700;

interface MoreMenuProps {
  items: AppNavigationItem[];
  pathname: string;
}

const isItemActive = (item: AppNavigationItem, pathname: string): boolean =>
  item.path ? isRouteActive(item.path, pathname) : false;

const HeaderMoreMenu = ({ items, pathname }: MoreMenuProps) => {
  const places = items.filter((item) => item.path && item.id !== "themes");
  const tools = items.filter((item) => !places.includes(item));
  const anyActive = items.some((item) => isItemActive(item, pathname));
  const renderItem = (item: AppNavigationItem) => (
    <DropdownMenuItem
      key={item.id}
      onSelect={item.run}
      className={cn(
        "items-start py-2",
        isItemActive(item, pathname) && activeMenuItemClassName,
      )}
    >
      <item.icon className="mt-0.5" />
      <span className="grid gap-0.5">
        <span className="text-[13px] font-semibold">{item.label}</span>
        <span className="text-[11.5px] leading-snug text-muted-foreground">
          {item.description}
        </span>
      </span>
    </DropdownMenuItem>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="More pages and tools"
          aria-current={anyActive ? "page" : undefined}
          className={cn(navItemClassName(anyActive), "px-3")}
        >
          <LayoutGrid size={16} />
          More
          <ChevronDown size={14} className="opacity-70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[min(19rem,calc(100vw-1.5rem))]"
      >
        <DropdownMenuLabel className="section-label">Go to</DropdownMenuLabel>
        {places.map(renderItem)}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="section-label">Tools</DropdownMenuLabel>
        {tools.map(renderItem)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const AppHeader = () => {
  const location = useLocation();
  const { width } = useWindowSize();
  const { destinations, actions } = useAppNavigation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const labelled = width >= LABELLED_FROM;
  const showWordmark = width >= WORDMARK_FROM;
  const usesDrawer = width < DRAWER_BELOW;
  const roomy = width >= ROOMY_FROM;
  const primary = destinations.filter((item) => item.primary);
  const more = [...destinations.filter((item) => !item.primary), ...actions];

  return (
    <header
      className={cn(
        "relative flex h-14.5 shrink-0 items-center gap-3 border-b border-border bg-sidebar/75 backdrop-blur-xl",
        "after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-border",
        roomy ? "px-5" : "px-3",
      )}
    >
      <Link
        to={routes.dashboard()}
        aria-label={`${APP_NAME} home`}
        className="flex shrink-0 items-center gap-2.5 no-underline"
      >
        <img src={APP_ICON_PATH} alt="" width={32} height={32} />
        {showWordmark && (
          <span className="text-[17px] leading-[1.1] font-semibold tracking-[-0.3px] whitespace-nowrap text-foreground">
            {APP_NAME}
          </span>
        )}
      </Link>

      {!usesDrawer && (
        <nav
          aria-label="Primary"
          className="mx-auto flex min-w-0 items-center gap-0.5 rounded-xl border border-border bg-background/45 p-1"
        >
          {primary.map((item) => {
            const path = item.path ?? routes.dashboard();
            const active = isRouteActive(path, location.pathname);
            return (
              <Link
                key={item.id}
                to={path}
                title={labelled ? undefined : item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  navItemClassName(active),
                  labelled ? "px-3" : "w-9",
                )}
              >
                <item.icon size={16} />
                {labelled && item.label}
              </Link>
            );
          })}
        </nav>
      )}

      <div
        className={cn(
          "flex shrink-0 items-center gap-1.5",
          usesDrawer && "ml-auto",
        )}
      >
        {isAccountsAvailable() && <PlanStatusChip compact={!roomy} />}
        {usesDrawer ? (
          <IconButton
            icon={Menu}
            title="Open menu"
            onClick={() => setDrawerOpen(true)}
          />
        ) : (
          <HeaderMoreMenu items={more} pathname={location.pathname} />
        )}
        {isAccountsAvailable() && (
          <>
            <span aria-hidden className="mx-1 h-5 w-px bg-border" />
            <AccountMenu showLabel={showWordmark} />
          </>
        )}
      </div>

      <NavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        pathname={location.pathname}
        destinations={destinations}
        actions={actions}
      />
    </header>
  );
};
