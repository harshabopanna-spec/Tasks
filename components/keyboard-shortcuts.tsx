"use client";

import { useEffect } from "react";

export const QUICK_ADD_INPUT_ID = "quick-add-title";

/** True when a key press is going into something the user is typing in. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable]") !== null
  );
}

/**
 * Page-wide shortcuts. `n` jumps to quick add — but never while typing in a
 * field (the edit form, the new-project box, quick add itself), so the
 * letter n can always be typed normally.
 */
export function KeyboardShortcuts() {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (isTyping(e.target)) return;
      const input = document.getElementById(QUICK_ADD_INPUT_ID);
      if (!input) return;
      e.preventDefault(); // don't type the "n" into the box
      input.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
