// Shared Tailwind class strings, so every button and field looks the same.
// Colours come from the Wada palette tokens in app/globals.css.

export const primaryButton =
  "transition-colors rounded-lg bg-accent px-3.5 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60";

export const ghostButton =
  "transition-colors rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-active hover:text-ink";

export const dangerButton =
  "transition-colors rounded-lg px-3 py-1.5 text-sm text-overdue hover:bg-sienna/10";

export const field =
  "transition-colors rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink outline-none focus:border-accent";

export const chip =
  "transition-colors rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-muted hover:border-faint hover:text-ink";

export const errorText = "text-sm text-overdue";
