import { Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface ReleaseGroup {
  icon: LucideIcon;
  title: string;
  points: readonly string[];
}

/* Change this when something new is added, so everyone sees the list once. */
export const RELEASE_ID = "2026-12-31-20";

/* One group per part of the app. Add news to the group it belongs to, and merge it with a point that covers the same thing. */
export const RELEASE_GROUPS: readonly ReleaseGroup[] = [
  {
    icon: Search,
    title: "Bible search",
    points: [
      "Search for a verse with spaces, such as john 3 16. You no longer need the colon.",
      "Verse ranges work too: john 3 16 18 finds John 3:16-18.",
    ],
  },
];
