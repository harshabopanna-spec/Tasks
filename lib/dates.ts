/**
 * All date handling for the app lives here.
 *
 * - A "date string" is an IST calendar date in the form YYYY-MM-DD, exactly
 *   what Postgres stores in tasks.due_date.
 * - "Today" is always computed in Asia/Kolkata, never UTC or the server's
 *   local zone. IST has no daylight saving, so it is always UTC+05:30.
 * - Calendar arithmetic is done in UTC on midnight dates so it can never be
 *   shifted by a time zone.
 */

export const TIME_ZONE = "Asia/Kolkata";

/** How many days ahead the Upcoming view looks. */
export const UPCOMING_DAYS = 14;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const istDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** True for a real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isDateString(value: string): boolean {
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === mo - 1 &&
    dt.getUTCDate() === d
  );
}

function parse(date: string): Date {
  if (!isDateString(date)) throw new Error(`Invalid date: ${date}`);
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function format(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

/** Today's date in IST, as YYYY-MM-DD. */
export function todayIST(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return istDateFormatter.format(now);
}

/** Add (or subtract) whole calendar days. */
export function addDays(date: string, days: number): string {
  const dt = parse(date);
  dt.setUTCDate(dt.getUTCDate() + days);
  return format(dt);
}

/** Day of week, 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: string): number {
  return parse(date).getUTCDay();
}

export type DueShortcut = "today" | "tomorrow" | "next_week";

/**
 * Resolve a quick-pick shortcut to a date. "Next week" means the coming
 * Monday (if today is Monday, the Monday after).
 */
export function resolveShortcut(
  shortcut: DueShortcut,
  now: Date = new Date(),
): string {
  const today = todayIST(now);
  switch (shortcut) {
    case "today":
      return today;
    case "tomorrow":
      return addDays(today, 1);
    case "next_week": {
      const daysUntilMonday = (8 - dayOfWeek(today)) % 7 || 7;
      return addDays(today, daysUntilMonday);
    }
  }
}

/**
 * The Upcoming view's range: tomorrow through UPCOMING_DAYS days from today,
 * inclusive. Today's tasks live in the Today view instead.
 */
export function upcomingRange(now: Date = new Date()): {
  from: string;
  to: string;
} {
  const today = todayIST(now);
  return { from: addDays(today, 1), to: addDays(today, UPCOMING_DAYS) };
}

const labelFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC", // the Date is already the calendar day at UTC midnight
  weekday: "short",
  day: "numeric",
  month: "short",
});

/**
 * A friendly label for a due date: "Today", "Tomorrow", "Yesterday", or
 * e.g. "Mon, 15 Dec". `today` is passed in (from todayIST() on the server)
 * so components never read the clock while rendering.
 */
export function formatDueDate(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  if (date === addDays(today, -1)) return "Yesterday";
  return labelFormatter.format(parse(date));
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);
}

/** How late an overdue date is: "1 day late", "3 days late". */
export function formatLateness(date: string, today: string): string {
  const days = daysBetween(date, today);
  return days === 1 ? "1 day late" : `${days} days late`;
}

/**
 * The moment a due date + time (both IST) happens, as a UTC ISO string.
 * `time` is HH:MM or HH:MM:SS.
 */
export function istToInstant(date: string, time: string): string {
  const hhmmss = time.length === 5 ? `${time}:00` : time.slice(0, 8);
  const ms = Date.parse(`${date}T${hhmmss}+05:30`);
  if (Number.isNaN(ms)) throw new Error(`Invalid date/time: ${date} ${time}`);
  return new Date(ms).toISOString();
}

/**
 * An instant (e.g. remind_at, stored in UTC) written in IST with its offset:
 * "2026-12-15T10:00:00+05:30". IST has no daylight saving, so the offset is
 * always +05:30.
 */
export function toISTDateTime(instant: string): string {
  const ms = Date.parse(instant);
  if (Number.isNaN(ms)) throw new Error(`Invalid time: ${instant}`);
  return new Date(ms + 330 * 60_000).toISOString().slice(0, 19) + "+05:30";
}

/** A plain date label, e.g. "Sun, 13 Dec" (no "Today"/"Tomorrow"). */
export function formatDate(date: string): string {
  return labelFormatter.format(parse(date));
}

/** "14:30:00" or "14:30" → "2:30 pm". */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h < 12 ? "am" : "pm";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}
