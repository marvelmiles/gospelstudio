/* For a dialog's onOpenAutoFocus: focuses the dialog itself rather than its first control, so no focus ring shows on open. Tab still moves to each control, with its ring. */
export const focusDialogItself = (event: Event): void => {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement)
    event.currentTarget.focus({ preventScroll: true });
};

/* For a dialog's onOpenAutoFocus: focuses the field marked data-autofocus. React's autoFocus is not enough when the
   dialog opens from a menu, because the closing menu takes focus back first. */
export const focusMarkedField = (event: Event): void => {
  if (!(event.currentTarget instanceof HTMLElement)) return;
  const field =
    event.currentTarget.querySelector<HTMLElement>("[data-autofocus]");
  if (!field) return;
  event.preventDefault();
  field.focus();
};
