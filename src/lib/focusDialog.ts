/* For a dialog's onOpenAutoFocus: focuses the dialog itself rather than its first control, so no focus ring shows on open. Tab still moves to each control, with its ring. */
export const focusDialogItself = (event: Event): void => {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement)
    event.currentTarget.focus({ preventScroll: true });
};
