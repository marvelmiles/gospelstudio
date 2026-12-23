const MINUTE_MS = 60 * 1000;

/* After each Later, the update notice comes back after the next of these waits. Once they run out, no more reminders. */
export const REMINDER_DELAYS_MS: readonly number[] = [
  5 * MINUTE_MS,
  15 * MINUTE_MS,
  30 * MINUTE_MS,
];

/** How long to wait before reminding again, given how many times Later has been pressed, or null when there are no reminders left. */
export const reminderDelayAfter = (laterCount: number): number | null =>
  laterCount >= 1 ? (REMINDER_DELAYS_MS[laterCount - 1] ?? null) : null;

/** The notice on screen is the last reminder, so pressing Later again ends them. */
export const isLastReminder = (laterCount: number): boolean =>
  laterCount === REMINDER_DELAYS_MS.length;

/** Lists work for a sentence: "a recording", "a recording and a camera that is on", "a, b and c". */
export const listWork = (labels: readonly string[]): string => {
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
};
