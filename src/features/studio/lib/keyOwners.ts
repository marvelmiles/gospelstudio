/* Places that answer typed keys themselves: dialogs, menus, pickers and the floating windows. */
const OWNS_TYPING = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="menu"]',
  '[role="listbox"]',
  '[role="combobox"]',
  '[role="region"]',
].join(", ");

export const isTypedElsewhere = (event: KeyboardEvent): boolean =>
  event.target instanceof HTMLElement &&
  Boolean(event.target.closest(OWNS_TYPING));
