/**
 * After an action unmounts the control that had focus, moves focus to the
 * first of `ids` on the page, so it doesn't fall back to the page body.
 * Focus that is still somewhere is left alone.
 */
export function rescueFocus(...ids: string[]) {
  requestAnimationFrame(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    for (const id of ids) {
      const target = document.getElementById(id);
      if (target) {
        target.focus();
        return;
      }
    }
  });
}
