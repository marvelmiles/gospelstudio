import type { SlideShortcutBadge } from "../../editor/SlideThumbnail";
import type { SlideShortcut } from "../lib/slideJumps";

/* Words for the Ctrl badges, saying what each shortcut jumps to. */
export const slideBadges = (
  shortcut: SlideShortcut | undefined,
  isPassage: boolean,
): SlideShortcutBadge[] => {
  if (!shortcut) return [];
  const { number, tag } = shortcut;
  return [
    ...(number === undefined
      ? []
      : [
          {
            label: String(number),
            title: `Hold Ctrl, type ${number}, then let go of Ctrl to show ${isPassage ? `verse ${number}` : "this slide"}`,
          },
        ]),
    ...(tag
      ? [
          {
            label: tag.letter.toUpperCase(),
            title: `Press Ctrl+${tag.letter.toUpperCase()} to show the first ${tag.label} slide`,
            highlight: true,
          },
        ]
      : []),
  ];
};
