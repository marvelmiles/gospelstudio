import {
  BookOpenText,
  FileUp,
  Image,
  RefreshCw,
  Replace,
  Tags,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface ReleaseNote {
  icon: LucideIcon;
  title: string;
  text: string;
}

/* Change this when the notes change, so everyone sees the new list once. */
export const RELEASE_ID = "2026-12-19-3";

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    icon: FileUp,
    title: "Upload your songs and sermons",
    text: "On the Manuscripts page, press Upload and choose Word, PowerPoint or PDF files, or a whole folder. Files in the folders directly inside it are read too. Each song or sermon found becomes its own manuscript.",
  },
  {
    icon: Image,
    title: "Pictures become backgrounds",
    text: "One picture in an uploaded song or sermon goes behind every slide. With several, each slide keeps its own.",
  },
  {
    icon: Tags,
    title: "Smarter titles and tags",
    text: "Write HYMN 02 and the next line becomes the title. Verse 1, V2, Chorus and Bridge pick up the words after them, with or without brackets or a gap.",
  },
  {
    icon: Replace,
    title: "Change what a scene shows",
    text: "In the Studio, right-click a scene to change its passage, manuscript, picture or video. The new one takes the same place and size.",
  },
  {
    icon: RefreshCw,
    title: "Updates wait for you",
    text: "A new version no longer reloads the page while you work. A message tells you when it is ready, and you choose when to update.",
  },
  {
    icon: BookOpenText,
    title: "Clearer help",
    text: "About & Help now explains uploading files and folders. In a manuscript, press Text and then the info button to see how your words are read and what regenerating slides clears.",
  },
];
