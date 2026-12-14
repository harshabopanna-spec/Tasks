/**
 * Default reminders: a task with a due time gets a reminder at that time
 * unless it has its own. Pure functions, used by createTask/updateTask so the
 * web app and the connector behave the same. Tested in reminders.test.ts.
 */
import { istToInstant } from "@/lib/dates";

type DueFields = {
  due_date: string | null;
  due_time: string | null;
  remind_at: string | null;
};

/** When the task is due, as a UTC instant, or null if it has no time. */
function dueMoment(t: { due_date: string | null; due_time: string | null }) {
  return t.due_date && t.due_time ? istToInstant(t.due_date, t.due_time) : null;
}

function sameInstant(a: string | null, b: string | null): boolean {
  if (a === null || b === null) return a === b;
  return Date.parse(a) === Date.parse(b);
}

/** A reminder at the due moment — but never one that's already past. */
function upcoming(moment: string | null, now: Date): string | null {
  return moment && Date.parse(moment) > now.getTime() ? moment : null;
}

/**
 * New task: no reminder given + a due time in the future → remind at the due
 * time.
 */
export function withDefaultReminder<T extends DueFields>(row: T, now: Date): T {
  if (row.remind_at) return row;
  return { ...row, remind_at: upcoming(dueMoment(row), now) };
}

/**
 * Edit: when the due date/time moves, the reminder follows — if it was empty
 * or still at the old due time. A reminder set to a different time is left
 * alone, and an edit that doesn't move the due time never touches it (so a
 * reminder that already went off doesn't go off again).
 */
export function reminderFollowingDueTime<
  C extends Partial<DueFields> & { reminded_at?: null },
>(
  current: DueFields,
  changes: C,
  now: Date,
): C & { remind_at?: string | null; reminded_at?: null } {
  if ("remind_at" in changes) return changes; // set explicitly: respect it
  const next = {
    due_date:
      "due_date" in changes ? (changes.due_date ?? null) : current.due_date,
    due_time:
      "due_time" in changes ? (changes.due_time ?? null) : current.due_time,
  };
  const oldMoment = dueMoment(current);
  const newMoment = dueMoment(next);
  if (sameInstant(oldMoment, newMoment)) return changes;

  const wasDefault =
    current.remind_at === null || sameInstant(current.remind_at, oldMoment);
  if (!wasDefault) return changes;

  const target = upcoming(newMoment, now);
  if (sameInstant(target, current.remind_at)) return changes;
  // A new reminder time should fire again (SPEC §5).
  return { ...changes, remind_at: target, reminded_at: null };
}
