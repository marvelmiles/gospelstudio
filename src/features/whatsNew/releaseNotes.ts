import {
  FileUp,
  PencilLine,
  Radio,
  Search,
  ShieldCheck,
  SwitchCamera,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FREE_KEEP_LIMIT } from "../../lib/keepOnReset";

export interface ReleaseGroup {
  icon: LucideIcon;
  title: string;
  points: readonly string[];
}

/* Change this when something new is added, so everyone sees the list once. */
export const RELEASE_ID = "2026-12-26-19";

/* One group per part of the app. Add news to the group it belongs to, and merge it with a point that covers the same thing. */
export const RELEASE_GROUPS: readonly ReleaseGroup[] = [
  {
    icon: SwitchCamera,
    title: "Phone cameras",
    points: [
      "The big screen matches the phone's view, sharper and with no black bands.",
      "In full screen, hold the phone sideways to fill the big screen.",
      "Adjust brightness, contrast and colour in the Studio.",
    ],
  },
  {
    icon: Radio,
    title: "Going live",
    points: [
      "Edits, zooming and dragging stay on your screen until you send them.",
      "GO LIVE lights up when you have changes to send.",
      "Double-click the big screen for full screen.",
    ],
  },
  {
    icon: Search,
    title: "Finding slides and scenes",
    points: [
      "Just start typing in the Studio, such as rom 8 28. Enter shows it live.",
      "Right-click a passage or manuscript to show its slides in the sidebar.",
      "Scenes are now in a list at the top.",
    ],
  },
  {
    icon: PencilLine,
    title: "Editing in the Studio",
    points: [
      "Right-click words and choose Edit text to type in the Preview.",
      "Typos you fix there are fixed in your library too.",
      "Right-click an item to swap what it shows.",
    ],
  },
  {
    icon: FileUp,
    title: "Uploading songs and sermons",
    points: [
      "Upload Word, PowerPoint or PDF files, or a whole folder.",
      "Titles, verses and choruses are recognised, and pictures become backgrounds.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Updates, help and resets",
    points: [
      "New versions wait until you choose to update.",
      "About & Help has its own page.",
      `Keep passages, media and productions through a reset, up to ${FREE_KEEP_LIMIT} on the Free plan.`,
    ],
  },
];
