import {
  BookOpen,
  Clapperboard,
  HelpCircle,
  Image as ImageIcon,
  MonitorUp,
  Video,
  WifiOff,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { APP_NAME } from "../../lib/appInfo";

export interface TourStep {
  /* "app" shows GospelStudio's own icon. */
  icon: LucideIcon | "app";
  title: string;
  text: string;
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    icon: "app",
    title: `Welcome to ${APP_NAME}`,
    text: "Lyrics, scripture, media and live cameras, presented from one place.",
  },
  {
    icon: BookOpen,
    title: "Lyrics and scripture",
    text: "Paste lyrics to get clean slides, or pick any Bible verse and present it.",
  },
  {
    icon: ImageIcon,
    title: "Media and themes",
    text: "Add images, videos and sound. Pick a theme and every slide follows it.",
  },
  {
    icon: MonitorUp,
    title: "Present on the big screen",
    text: "Connect a projector or TV, press Present, then Go Live.",
  },
  {
    icon: Clapperboard,
    title: "Build a live scene",
    text: "Mix cameras, verses and lyrics in the Studio, then press GO LIVE.",
  },
  {
    icon: Video,
    title: "Any phone is a camera",
    text: "Open Share camera on a phone and pick it from the Studio.",
  },
  {
    icon: WifiOff,
    title: "Works offline",
    text: "Install it from your browser. Your library stays on this device.",
  },
  {
    icon: HelpCircle,
    title: "Help is one tap away",
    text: "Open About & Help in the More menu for answers, or to reach us.",
  },
];
