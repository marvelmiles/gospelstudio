const OPEN_MENUS = '[role="menu"], [data-slot="popover-content"]';
const MAX_WAIT_FRAMES = 60;

/* An open menu keeps the keyboard and hands it back to its button as it closes, so focusing waits until it has gone. Returns a cancel. */
export const afterMenusClose = (focus: () => void): (() => void) => {
  let frames = 0;
  let frame = 0;
  const tryFocus = () => {
    if (document.querySelector(OPEN_MENUS) && frames++ < MAX_WAIT_FRAMES) {
      frame = requestAnimationFrame(tryFocus);
      return;
    }
    focus();
  };
  frame = requestAnimationFrame(tryFocus);
  return () => cancelAnimationFrame(frame);
};
