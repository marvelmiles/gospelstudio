/* Blue on the blue of a chosen tile is hard to read, so there the found words are underlined instead. */
export const foundWordsClassName = (isChosen: boolean): string | undefined =>
  isChosen ? "text-foreground underline underline-offset-2" : undefined;

export const tileRowClassName =
  "flex min-h-0 flex-1 gap-2 overflow-x-auto overflow-y-hidden lowest:[scrollbar-width:none]";

export const rowTileClassName = "w-40 shrink-0 grow";
