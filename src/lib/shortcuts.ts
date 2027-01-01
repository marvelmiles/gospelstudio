import { FIXED_TAG_SHORTCUTS } from "./tagGroups";
import { VIEW_COMMANDS, type ViewCommand } from "./viewCommands";
import { INLINE_FORMATS, INLINE_FORMAT_NAMES } from "./textFormatting";

interface Shortcut {
  keys: string[];
  description: string;
}

export interface ShortcutGroup {
  title: string;
  shortcuts: Shortcut[];
  note?: string;
}

export type EditorCommand =
  "save" | "updatePresentation" | "goLive" | "preview";

export interface EditorCommandDefinition {
  key: string;
  shift: boolean;
  keys: string[];
  hint: string;
  description: string;
}

export const EDITOR_COMMANDS: Record<EditorCommand, EditorCommandDefinition> = {
  save: {
    key: "s",
    shift: false,
    keys: ["Ctrl", "+", "S"],
    hint: "Ctrl+S",
    description: "Save changes",
  },
  updatePresentation: {
    key: "u",
    shift: true,
    keys: ["Ctrl", "+", "Shift", "+", "U"],
    hint: "Ctrl+Shift+U",
    description: "Push this document to the running presentation",
  },
  goLive: {
    key: "enter",
    shift: true,
    keys: ["Ctrl", "+", "Shift", "+", "Enter"],
    hint: "Ctrl+Shift+Enter",
    description: "Go live: project it and keep the floating presenter",
  },
  preview: {
    key: "enter",
    shift: false,
    keys: ["Ctrl", "+", "Enter"],
    hint: "Ctrl+Enter",
    description: "Preview here: present on this screen only",
  },
};

const EDITOR_COMMAND_NAMES = Object.keys(EDITOR_COMMANDS) as EditorCommand[];

export const matchEditorCommand = (
  event: KeyboardEvent,
): EditorCommand | null => {
  if (event.altKey) return null;
  if (!event.ctrlKey && !event.metaKey) return null;
  const key = event.key.toLowerCase();
  return (
    EDITOR_COMMAND_NAMES.find((name) => {
      const command = EDITOR_COMMANDS[name];
      return command.key === key && command.shift === event.shiftKey;
    }) ?? null
  );
};

const editorCommandShortcut = (name: EditorCommand): Shortcut => ({
  keys: EDITOR_COMMANDS[name].keys,
  description: EDITOR_COMMANDS[name].description,
});

const viewCommandShortcut = (name: ViewCommand): Shortcut => ({
  keys: VIEW_COMMANDS[name].keys,
  description: VIEW_COMMANDS[name].description,
});

const inlineFormatShortcuts: Shortcut[] = INLINE_FORMAT_NAMES.map((name) => ({
  keys: ["Ctrl", "+", INLINE_FORMATS[name].shortcutKey.toUpperCase()],
  description: INLINE_FORMATS[name].label,
}));

const tagShortcuts: Shortcut[] = FIXED_TAG_SHORTCUTS.map((tag) => ({
  keys: ["Ctrl", "+", tag.letter.toUpperCase()],
  description: `Jump to first ${tag.label} slide`,
}));

export const STUDIO_SHORTCUT_GROUP: ShortcutGroup = {
  title: "Studio",
  note: "Available on the Studio page. The keys that change something act on the item selected on the preview or in the list called In this scene. Changing slides with left, right, Page Up, Page Down and Ctrl can be turned off in Studio settings, under Slide keys.",
  shortcuts: [
    {
      keys: ["A - Z", "1 - 9"],
      description:
        "Find a passage, verse, slide or manuscript for the scene. No need to click the search box first",
    },
    { keys: ["Enter"], description: "Show what you found on the Live screen" },
    { keys: ["Esc"], description: "Put back what was shown before" },
    {
      keys: ["Tab"],
      description:
        "While searching, switch between the scene's passage and manuscript",
    },
    {
      keys: ["left", "right"],
      description: "While searching, pick another match",
    },
    {
      keys: ["Page Dn"],
      description: "Next verse, slide or part in the Preview. GO LIVE sends it",
    },
    { keys: ["Page Up"], description: "Previous verse, slide or part" },
    { keys: ["Ctrl", "+", "Z"], description: "Undo" },
    { keys: ["Ctrl", "+", "Y"], description: "Redo" },
    { keys: ["Ctrl", "+", "S"], description: "Save now" },
    { keys: ["Ctrl", "+", "D"], description: "Duplicate the selected item" },
    { keys: ["Delete"], description: "Delete the selected item" },
    {
      keys: ["left", "right"],
      description:
        "Previous or next slide of the scene's passage or manuscript in the Preview. GO LIVE sends it",
    },
    {
      keys: ["arrows"],
      description:
        "Nudge the selected item. Left and right change slides instead on a passage or manuscript",
    },
    { keys: ["Shift", "+", "arrows"], description: "Nudge it further" },
    {
      keys: ["Alt"],
      description: "Hold while dragging to move freely, without snapping",
    },
    { keys: ["+"], description: "Zoom in on what the selected item shows" },
    { keys: ["-"], description: "Zoom out" },
    { keys: ["0"], description: "Zoom back to 100%" },
    {
      keys: ["Ctrl", "hold", "3", "then release Ctrl"],
      description:
        "Jump to slide or verse 3 of the scene's passage or manuscript in the Preview. GO LIVE sends it",
    },
    {
      keys: ["Ctrl", "+", "C"],
      description:
        "Jump to the first Chorus slide of that item. The other section letters work too",
    },
    { keys: ["Esc"], description: "Clear the selection" },
  ],
};

export const STUDIO_PIP_SHORTCUT_GROUP: ShortcutGroup = {
  title: "Studio PiP",
  note: "The small floating window for one manuscript, passage or video in a scene, with the slide's presenter notes. Each item has its own window, and keys only go to the one you clicked. Open PiP opens it, and it opens by itself when you open the editor of an item that is in the Preview or on the Live screen. It only answers once you click it, and stepping a live item changes the Live screen.",
  shortcuts: [
    { keys: ["right", "Page Dn"], description: "Next slide" },
    { keys: ["left", "Page Up"], description: "Previous slide" },
    { keys: ["Home"], description: "First slide, or restart a video" },
    { keys: ["End"], description: "Last slide" },
    {
      keys: ["Ctrl", "hold", "3", "then release Ctrl"],
      description: "Jump to the slide or verse numbered 3 in its editor",
    },
    {
      keys: ["Ctrl", "+", "C"],
      description:
        "Jump to the chorus. The other letters from the editor work too",
    },
    { keys: ["+"], description: "Zoom in, on the Live screen too" },
    { keys: ["-"], description: "Zoom out" },
    { keys: ["0"], description: "Zoom back to 100%" },
    {
      keys: ["Space"],
      description: "Pause or resume auto-play, or play and pause a video",
    },
    { keys: ["Esc"], description: "Close that window" },
  ],
};

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: "Editors",
    note: "Available in the manuscript, scripture, image, video, sound and theme editors. Undo, redo and the present commands only appear where they apply, and Update presentation only acts while that document is the one being presented. In an editor opened from the Studio, Ctrl+S updates the scene and Ctrl+Enter previews the edited version.",
    shortcuts: [
      editorCommandShortcut("save"),
      editorCommandShortcut("updatePresentation"),
      editorCommandShortcut("goLive"),
      editorCommandShortcut("preview"),
      { keys: ["Ctrl", "+", "Z"], description: "Undo the last change" },
      {
        keys: ["Ctrl", "+", "Y"],
        description: "Redo (Ctrl+Shift+Z works too)",
      },
    ],
  },
  {
    title: "Pop-out and Fullscreen",
    note: "The same two keys everywhere a module has both views: the presentation and the projected live window. A floating window only answers them once you click it, so it never steals keys while you work elsewhere. The live window has no floating view, so only fullscreen applies there.",
    shortcuts: [
      viewCommandShortcut("popOut"),
      viewCommandShortcut("fullscreen"),
      { keys: ["Esc"], description: "Leave fullscreen" },
    ],
  },
  {
    title: "Live Window",
    note: "The window Go Live opens on the audience screen. It asks for fullscreen by itself once it lands on the projector; when the browser refuses that, these keys fill the screen. Double-clicking the window fills the screen too, and double-clicking it again leaves fullscreen.",
    shortcuts: [
      {
        keys: ["F11"],
        description:
          "Fill the external screen, pressed right after Go Live while that window has focus",
      },
      viewCommandShortcut("fullscreen"),
      { keys: ["Esc"], description: "Leave fullscreen" },
    ],
  },
  {
    title: "Writing",
    note: "Available while writing on a slide, whether in its body text or in a text box placed on it. One undo step covers everything the editor holds: typing, formatting, slide changes and picture or clip settings alike.",
    shortcuts: [
      ...inlineFormatShortcuts,
      { keys: ["Tab"], description: "Indent the list item being written" },
      { keys: ["Shift", "+", "Tab"], description: "Outdent it again" },
      { keys: ["Enter"], description: "Continue the list on a new line" },
    ],
  },
  {
    title: "Placed Elements",
    note: "Available while a picture, clip or text box on the slide is selected in the editor.",
    shortcuts: [
      { keys: ["arrows"], description: "Nudge it across the slide" },
      { keys: ["Shift", "+", "arrows"], description: "Nudge it further" },
      { keys: ["Delete"], description: "Remove it from the slide" },
      { keys: ["Esc"], description: "Deselect it" },
    ],
  },
  {
    title: "Navigation",
    note: "Available while presenting.",
    shortcuts: [
      { keys: ["right", "Page Dn", "L"], description: "Next slide" },
      { keys: ["left", "Page Up", "H"], description: "Previous slide" },
      { keys: ["Home"], description: "First slide" },
      { keys: ["End"], description: "Last slide" },
    ],
  },
  {
    title: "Tag Navigation",
    note: "Numbers are verse-only and follow the order verses appear in the slide list. When presenting scripture, the number is the Bible verse number (Ctrl+1, Ctrl+100…). Every other section type uses a fixed Ctrl+letter shortcut.",
    shortcuts: [
      {
        keys: ["Ctrl", "hold", "1 – 9…", "then release Ctrl"],
        description: "Jump to Verse N",
      },
      ...tagShortcuts,
    ],
  },
  {
    title: "Playback",
    note: "Available while presenting, both on the stage and in the focused floating presenter.",
    shortcuts: [
      {
        keys: ["Space", "P"],
        description:
          "Pause / resume the slides, their transitions and any clip",
      },
      { keys: ["R"], description: "Read passage aloud / stop (scripture)" },
      { keys: ["Esc"], description: "Exit presentation" },
    ],
  },
  {
    title: "Bible Page & Scripture Editor",
    note: "Available while reading on the Bible page, or editing a saved passage.",
    shortcuts: [
      { keys: ["Click"], description: "Select a verse" },
      {
        keys: ["Ctrl", "+", "Click"],
        description: "Extend the selection to a verse",
      },
      {
        keys: ["Shift", "+", "up-down"],
        description: "Grow / shrink the selection from its active end",
      },
      {
        keys: ["Ctrl", "+", "A"],
        description: "Select / deselect the whole chapter",
      },
      {
        keys: ["Double-click"],
        description: "Present a single verse instantly",
      },
      {
        keys: ["Ctrl", "hold", "verse number", "then release Ctrl"],
        description: "In the scripture editor: present starting at that verse",
      },
      { keys: ["Enter"], description: "Jump to the reference being typed" },
    ],
  },
  {
    title: "Video",
    note: "Available while a video is on the stage. Space also plays and pauses the preview in the video and audio editors.",
    shortcuts: [
      { keys: ["Space"], description: "Play / pause the video" },
      { keys: ["right"], description: "Seek forward 5s" },
      { keys: ["left"], description: "Seek back 5s" },
      { keys: ["M"], description: "Mute / unmute" },
    ],
  },
  {
    title: "Floating Presenter",
    note: "The floating presenter keeps the presentation running in a small draggable window so you can keep using the app. It only takes over the keyboard while it is focused, so click it before using presentation shortcuts, and click away to type normally again.",
    shortcuts: [
      {
        keys: ["Click the window"],
        description: "Arm the presentation shortcuts",
      },
      {
        keys: ["Drag its title bar"],
        description: "Move it anywhere on the page",
      },
      viewCommandShortcut("popOut"),
      {
        keys: ["Ctrl", "hold", "3", "then release Ctrl"],
        description: "Jump to slide/verse 3 while it is focused",
      },
    ],
  },
  STUDIO_SHORTCUT_GROUP,
  STUDIO_PIP_SHORTCUT_GROUP,
  {
    title: "View",
    note: "Available while presenting.",
    shortcuts: [
      viewCommandShortcut("fullscreen"),
      viewCommandShortcut("popOut"),
      { keys: ["I"], description: "Toggle presenter bar" },
      { keys: ["V"], description: "Cycle screen fit (normal / cover / fill)" },
      { keys: ["+"], description: "Zoom in" },
      { keys: ["-"], description: "Zoom out" },
      { keys: ["0"], description: "Reset zoom" },
    ],
  },
];
