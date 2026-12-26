import {
  BookOpenText,
  CircleHelp,
  FileUp,
  GalleryHorizontal,
  GalleryVerticalEnd,
  Image,
  MousePointerClick,
  Move,
  CornerDownLeft,
  PencilLine,
  RefreshCw,
  RotateCw,
  Undo2,
  ZoomIn,
  Replace,
  Radio,
  Search,
  ShieldCheck,
  SwitchCamera,
  Tags,
  Type,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FREE_KEEP_LIMIT } from "../../lib/keepOnReset";

export interface ReleaseNote {
  icon: LucideIcon;
  title: string;
  text: string;
}

/* Change this when the notes change, so everyone sees the new list once. */
export const RELEASE_ID = "2026-12-26-19";

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    icon: SwitchCamera,
    title: "Brighten and colour your cameras",
    text: "Select a camera in the Studio to change its brightness, contrast and colour under Picture. Phones also keep sending full HD while you zoom in and out.",
  },
  {
    icon: SwitchCamera,
    title: "The big screen matches the phone",
    text: "The big screen now shows the same view as the phone sharing its camera. When the phone goes full screen, the camera covers the whole big screen. Hold the phone sideways so the room sees everything on it. The picture is sent with more detail too, so it looks sharper.",
  },
  {
    icon: MousePointerClick,
    title: "Picked slides always show in the Preview",
    text: "Clicking a slide or verse in the bar under the Preview shows it straight away, even if its item sat behind a camera or picture. The item is brought to the front, so GO LIVE sends exactly what you see. Ctrl+Z puts it back. Hidden items leave the bar, and the bar hides when nothing in the scene can be followed.",
  },
  {
    icon: SwitchCamera,
    title: "Shared camera fills the screen",
    text: "On the camera sharing page the picture now fills its box, the full screen and the sideways view, with no black bands.",
  },
  {
    icon: RefreshCw,
    title: "Updating is clearer",
    text: "Update now and Later always respond. If something open would be interrupted, the update message says what to finish first. Later reminds you after 5, 15 and 30 minutes, then explains how to update by reopening the app.",
  },
  {
    icon: SwitchCamera,
    title: "A clear view for the camera operator",
    text: "On a phone or tablet sharing its camera, the zoom and other buttons over the picture now hide after a few seconds. Tap or point at the picture to bring them back.",
  },
  {
    icon: MousePointerClick,
    title: "Pick a slide, then GO LIVE",
    text: "Clicking a slide or verse in the bar under the Preview now prepares it in the Preview and highlights its item, and GO LIVE lights up to send it. An item now has the same menu everywhere: its row, its details and a right-click. The bar's passages and manuscripts are now picked from a list.",
  },
  {
    icon: Move,
    title: "Drag the Studio's Live screen",
    text: "Drag the Live screen in the Studio, or the big screen itself, to move everything but the background. With Send zoom and dragging straight away off in Settings, a move on the Live screen waits for Send move.",
  },
  {
    icon: CircleHelp,
    title: "About & Help is a page now",
    text: "About & Help in the More menu now opens a page of its own, with every answer open, a list of topics down the side and a Contact us button at the end.",
  },
  {
    icon: Radio,
    title: "GO LIVE after editing",
    text: "Change anything in a scene that is on the Live screen, even a passage or manuscript in your library, and GO LIVE lights up as soon as you start typing. The Preview shows the change and the room keeps seeing the old version until you press it. Undo the change and GO LIVE turns off again.",
  },
  {
    icon: MousePointerClick,
    title: "Double-click for full screen",
    text: "Double-click the big screen to fill it, and double-click again to leave full screen, without highlighting any words. F11 still works. The full screen button and the press any key message are gone.",
  },
  {
    icon: ZoomIn,
    title: "You choose when zoom goes live",
    text: "While you are live, zooming in or out and dragging the words or picture change your own view first. Press Send zoom or Enter in a presentation, or GO LIVE in the Studio, to show them on the big screen. Turn on Send zoom and dragging to the big screen straight away in Settings to skip that step. You can also drag the content on the big screen itself, and its background always fills the screen.",
  },
  {
    icon: Undo2,
    title: "Undo your typing",
    text: "While you type in a frame, Ctrl+Z, Ctrl+Y and the Undo and Redo buttons step through the words. Once you finish, one Ctrl+Z takes the whole edit back, library word fixes included.",
  },
  {
    icon: RotateCw,
    title: "Phone cameras turn sideways",
    text: "Turn a phone that shares its camera and its page turns too, giving the picture the whole screen. The big screen gets the wide picture the right way up.",
  },
  {
    icon: Search,
    title: "Keep up with the preacher",
    text: "In the Studio, just start typing: rom 8 28, 17 for verse 17, or words from a song. The Preview changes as you type. Enter shows it live, Esc puts it back.",
  },
  {
    icon: GalleryHorizontal,
    title: "Scenes moved to the top",
    text: "Your scenes now sit in a list at the top of the Studio, next to the production name, with a plus button to add one. The Preview and the search bar get the room they had.",
  },
  {
    icon: GalleryVerticalEnd,
    title: "See the slides without the editor",
    text: "Right-click a manuscript or passage in the Studio and choose Show slides. The sidebar lists them with their Ctrl shortcuts, and a click shows one.",
  },
  {
    icon: Type,
    title: "Type straight into the Preview",
    text: "Right-click a text item, passage or manuscript and choose Edit text, then type in its frame. Select words for a floating toolbar with bold, colour, size, uppercase, capitalize, shadow, letter spacing and line height.",
  },
  {
    icon: PencilLine,
    title: "Fix a typo from the Studio",
    text: "A word you fix in a passage or manuscript's frame also changes in your library, unless you turn that off in Studio settings. The formatting you add there stays in the production.",
  },
  {
    icon: CornerDownLeft,
    title: "Press Enter to add",
    text: "When you add a passage, manuscript, image or video to a scene, type to search and press Enter to add the ringed result. The arrow keys move the ring.",
  },
  {
    icon: ShieldCheck,
    title: "Keep more through a reset",
    text: `Saved passages, images, videos and studio productions can now be kept on reset too, from their menus. The Free plan keeps ${FREE_KEEP_LIMIT} items, and paid plans keep more.`,
  },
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
    text: "In the Studio, right-click an item in the Preview to change its passage, manuscript, picture or video. The new one takes the same place and size.",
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
