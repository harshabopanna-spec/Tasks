/**
 * Task operations. The web app (server actions) and the Duet connector both
 * call these — nothing else writes to the tasks table.
 *
 * Every function takes a Supabase client that is already signed in as the
 * user, so Row Level Security limits it to their own rows.
 */
import { addDays, istToInstant, todayIST, upcomingRange } from "@/lib/dates";
import { reminderFollowingDueTime, withDefaultReminder } from "./reminders";
import {
  cleanContext,
  cleanDate,
  requireId,
  prepareNewTask,
  prepareTaskPatch,
} from "./validate";
import {
  ValidationError,
  type Db,
  type NewTaskInput,
  type Source,
  type TaskPatch,
  type TaskRow,
} from "./types";

export type View =
  | { kind: "inbox" }
  | { kind: "today" }
  | { kind: "upcoming" }
  | { kind: "project"; projectId: string };

export type ListOptions = {
  context?: string | null;
  /** For tests and the connector; defaults to the current time. */
  now?: Date;
};

function fail(action: string, error: { message: string }): never {
  throw new Error(`Couldn't ${action}: ${error.message}`);
}

/** No row came back: the id doesn't exist, or isn't one of the user's tasks. */
function found(data: TaskRow | null): TaskRow {
  if (!data) throw new ValidationError("No task with that id.");
  return data;
}

export async function createTask(
  db: Db,
  input: NewTaskInput,
  source: Source = "web",
): Promise<TaskRow> {
  const row = withDefaultReminder(prepareNewTask(input), new Date());
  const { data, error } = await db
    .from("tasks")
    .insert({ ...row, source })
    .select()
    .single();
  if (error) fail("create the task", error);
  return data;
}

export async function getTask(db: Db, id: string): Promise<TaskRow | null> {
  const { data, error } = await db
    .from("tasks")
    .select()
    .eq("id", requireId(id))
    .maybeSingle();
  if (error) fail("load the task", error);
  return data;
}

export async function updateTask(
  db: Db,
  id: string,
  patch: TaskPatch,
): Promise<TaskRow> {
  let changes = prepareTaskPatch(patch);
  // If the due date/time moves, the reminder may need to follow it.
  if (
    ("due_date" in changes || "due_time" in changes) &&
    !("remind_at" in changes)
  ) {
    const current = await getTask(db, id);
    if (!current) throw new ValidationError("No task with that id.");
    changes = reminderFollowingDueTime(current, changes, new Date());
  }
  const { data, error } = await db
    .from("tasks")
    .update(changes)
    .eq("id", requireId(id))
    .select()
    .maybeSingle();
  if (error) fail("update the task", error);
  return found(data);
}

export async function completeTask(db: Db, id: string): Promise<TaskRow> {
  // Recurring tasks (slice 5) will also create the next occurrence here.
  const { data, error } = await db
    .from("tasks")
    .update({ status: "done", completed_at: new Date().toISOString() })
    .eq("id", requireId(id))
    .select()
    .maybeSingle();
  if (error) fail("complete the task", error);
  return found(data);
}

export async function reopenTask(db: Db, id: string): Promise<TaskRow> {
  const { data, error } = await db
    .from("tasks")
    .update({ status: "open", completed_at: null })
    .eq("id", requireId(id))
    .select()
    .maybeSingle();
  if (error) fail("reopen the task", error);
  return found(data);
}

export async function deleteTask(db: Db, id: string): Promise<void> {
  const { error } = await db.from("tasks").delete().eq("id", requireId(id));
  if (error) fail("delete the task", error);
}

/**
 * Open tasks for a view, in display order:
 * - Inbox: no project and no due date
 * - Today: due today or earlier (overdue first)
 * - Upcoming: due tomorrow through 14 days out, by date
 * - Project: open tasks in that project
 */
export async function listTasks(
  db: Db,
  view: View,
  options: ListOptions = {},
): Promise<TaskRow[]> {
  const now = options.now ?? new Date();
  const context = cleanContext(options.context);

  let query = db.from("tasks").select().eq("status", "open");

  switch (view.kind) {
    case "inbox":
      query = query.is("project_id", null).is("due_date", null);
      break;
    case "today":
      query = query.lte("due_date", todayIST(now));
      break;
    case "upcoming": {
      const { from, to } = upcomingRange(now);
      query = query.gte("due_date", from).lte("due_date", to);
      break;
    }
    case "project":
      query = query.eq("project_id", requireId(view.projectId));
      break;
  }

  if (context) query = query.eq("context", context);

  const { data, error } = await query
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("due_time", { ascending: true, nullsFirst: false })
    .order("priority", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) fail("load tasks", error);
  return data;
}

/** Completed tasks in a project, most recent first. */
export async function listCompletedProjectTasks(
  db: Db,
  projectId: string,
  limit = 50,
): Promise<TaskRow[]> {
  const { data, error } = await db
    .from("tasks")
    .select()
    .eq("status", "done")
    .eq("project_id", requireId(projectId))
    .order("completed_at", { ascending: false })
    .limit(limit);
  if (error) fail("load completed tasks", error);
  return data;
}

/**
 * True if every word of the query appears in the title, ignoring case and
 * word order: "electricity bill" finds "Pay the electricity bill".
 */
export function titleMatches(title: string, query: string): boolean {
  const haystack = title.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

function normaliseTitle(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** True if the title is exactly the query, ignoring case and extra spaces. */
export function isExactTitle(title: string, query: string): boolean {
  return normaliseTitle(title) === normaliseTitle(query);
}

/**
 * Tasks whose title matches the query, exact matches first (otherwise in
 * the order given).
 */
export function rankByTitle<T extends { title: string }>(
  tasks: T[],
  query: string,
): T[] {
  const matches = tasks.filter((t) => titleMatches(t.title, query));
  const exact = matches.filter((t) => isExactTitle(t.title, query));
  return [...exact, ...matches.filter((t) => !isExactTitle(t.title, query))];
}

/** Open tasks (in any view) whose title matches the query, exact first. */
export async function searchOpenTasks(
  db: Db,
  query: string,
  options: { context?: string | null } = {},
): Promise<TaskRow[]> {
  if (!query.trim())
    throw new ValidationError("Give some words to search for.");
  const context = cleanContext(options.context);
  let q = db.from("tasks").select().eq("status", "open");
  if (context) q = q.eq("context", context);
  // One person's open tasks: few enough to match here, which keeps the
  // matching simple and free of SQL pattern-escaping pitfalls.
  const { data, error } = await q
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("due_time", { ascending: true, nullsFirst: false })
    .order("priority", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) fail("search tasks", error);
  return rankByTitle(data, query);
}

/** How far back "recently done" looks by default. */
export const RECENTLY_DONE_DAYS = 7;

/**
 * The first day (IST, YYYY-MM-DD) "recently done" covers: the given date, or
 * RECENTLY_DONE_DAYS days before today. Can't be in the future.
 */
export function recentlyDoneSince(
  since: string | null | undefined,
  now: Date = new Date(),
): string {
  const today = todayIST(now);
  const date = cleanDate(since) ?? addDays(today, -RECENTLY_DONE_DAYS);
  if (date > today) {
    throw new ValidationError("The since date can't be in the future.");
  }
  return date;
}

/**
 * Tasks completed from the start of `since` (an IST date; default
 * RECENTLY_DONE_DAYS days ago) until now, newest first — so a completion
 * from an earlier chat can still be found and reopened.
 */
export async function listRecentlyCompleted(
  db: Db,
  options: ListOptions & { since?: string | null } = {},
): Promise<TaskRow[]> {
  const since = recentlyDoneSince(options.since, options.now);
  const context = cleanContext(options.context);
  let q = db
    .from("tasks")
    .select()
    .eq("status", "done")
    .gte("completed_at", istToInstant(since, "00:00"));
  if (context) q = q.eq("context", context);
  const { data, error } = await q.order("completed_at", { ascending: false });
  if (error) fail("load recently completed tasks", error);
  return data;
}
