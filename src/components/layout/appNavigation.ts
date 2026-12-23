import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Camera,
  Clapperboard,
  FileText,
  Film,
  ScrollText,
  HelpCircle,
  Image as ImageIcon,
  Keyboard,
  LayoutDashboard,
  Palette,
  Settings,
  Tags,
  Share2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useStore } from "../../store/useStore";
import routes from "../../routes";

export interface AppNavigationItem {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  path?: string;
  /* Shown in the header bar itself; the rest wait in the More menu so the bar stays calm. */
  primary: boolean;
  run: () => void;
}

export interface MoreMenuGroups {
  places: AppNavigationItem[];
  customize: AppNavigationItem[];
}

/* Pages go under Go to; themes, assets, shortcuts and settings change how the app looks and works. */
export const groupMoreItems = (items: AppNavigationItem[]): MoreMenuGroups => {
  const places = items.filter((item) => item.path && item.id !== "themes");
  return {
    places,
    customize: items.filter((item) => !places.includes(item)),
  };
};

export interface AppNavigation {
  destinations: AppNavigationItem[];
  actions: AppNavigationItem[];
}

export const useAppNavigation = (): AppNavigation => {
  const navigate = useNavigate();
  const openOverlay = useStore((s) => s.openOverlay);

  return useMemo(() => {
    const destination = (
      id: string,
      label: string,
      description: string,
      icon: LucideIcon,
      path: string,
      primary = true,
    ): AppNavigationItem => ({
      id,
      label,
      description,
      icon,
      path,
      primary,
      run: () => navigate(path),
    });

    return {
      destinations: [
        destination(
          "dashboard",
          "Dashboard",
          "Your library at a glance",
          LayoutDashboard,
          routes.dashboard(),
        ),
        destination(
          "manuscripts",
          "Manuscripts",
          "Lyrics, hymns and sermons",
          FileText,
          routes.manuscripts(),
        ),
        destination(
          "bible",
          "Bible",
          "Read and project scripture",
          BookOpen,
          routes.bible(),
        ),
        destination(
          "images",
          "Images",
          "Your image library",
          ImageIcon,
          routes.images(),
        ),
        destination(
          "videos",
          "Videos",
          "Your video library",
          Film,
          routes.videos(),
        ),
        destination(
          "studio",
          "Studio",
          "Cameras, scripture and lyrics on one screen",
          Clapperboard,
          routes.studio(),
        ),
        destination(
          "camera",
          "Share camera",
          "Use this device as a Studio camera",
          Camera,
          routes.cameraShare(),
          false,
        ),
        destination(
          "share",
          "Share",
          "Send your library to a nearby device",
          Share2,
          routes.share(),
          false,
        ),
      ],
      actions: [
        {
          id: "about",
          label: "About & Help",
          description: "Questions, answers and how to reach us",
          icon: HelpCircle,
          path: routes.help(),
          primary: false,
          run: () => navigate(routes.help()),
        },
        {
          id: "assets",
          label: "Asset library",
          description: "Backgrounds, colors and sounds",
          icon: ImageIcon,
          primary: false,
          run: () => openOverlay("assets"),
        },
        {
          id: "themes",
          label: "Manage themes",
          description: "Fonts, colors, backgrounds",
          icon: Palette,
          path: routes.themes(),
          primary: false,
          run: () => navigate(routes.themes()),
        },
        {
          id: "pricing",
          label: "Plans & pricing",
          description: "What each plan includes",
          icon: Tags,
          path: routes.pricing(),
          primary: false,
          run: () => navigate(routes.pricing()),
        },
        {
          id: "terms",
          label: "Terms and conditions",
          description: "Billing, refunds and usage",
          icon: ScrollText,
          path: routes.terms(),
          primary: false,
          run: () => navigate(routes.terms()),
        },
        {
          id: "shortcuts",
          label: "Keyboard shortcuts",
          description: "Every key the studio listens for",
          icon: Keyboard,
          primary: false,
          run: () => openOverlay("shortcuts"),
        },
        {
          id: "settings",
          label: "Settings",
          description: "Playback, storage and backups",
          icon: Settings,
          primary: false,
          run: () => openOverlay("settings"),
        },
      ],
    };
  }, [navigate, openOverlay]);
};
