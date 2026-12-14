/**
 * Task operations. The web app (server actions) and the Duet connector both
 * call these — nothing else writes to the tasks table.
 *
 * Every function takes a Supabase client that is already signed in as the
 * user, so Row Level Security limits it to their own rows.
 */
import { todayIST, upcomingRange } from "@/lib/dates";
import {
  cleanContext,
  requireId,
  prepareNewTask,
  prepareTaskPatch,
} from "./validate";
import type { Db, NewTaskInput, Source, TaskPatch, TaskRow } from "./types";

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

export async function createTask(
  db: Db,
  input: NewTaskInput,
  source: Source = "web",
): Promise<TaskRow> {
  const row = prepareNewTask(input);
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
  const changes = prepareTaskPatch(patch);
  const { data, error } = await db
    .from("tasks")
    .update(changes)
    .eq("id", requireId(id))
    .select()
    .single();
  if (error) fail("update the task", error);
  return data;
}

export async function completeTask(db: Db, id: string): Promise<TaskRow> {
  // Recurring tasks (slice 5) will also create the next occurrence here.
  const { data, error } = await db
    .from("tasks")
    .update({ status: "done", completed_at: new Date().toISOString() })
    .eq("id", requireId(id))
    .select()
    .single();
  if (error) fail("complete the task", error);
  return data;
}

export async function reopenTask(db: Db, id: string): Promise<TaskRow> {
  const { data, error } = await db
    .from("tasks")
    .update({ status: "open", completed_at: null })
    .eq("id", requireId(id))
    .select()
    .single();
  if (error) fail("reopen the task", error);
  return data;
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

/** How many open tasks there are (all views). */
export async function countOpenTasks(db: Db): Promise<number> {
  const { count, error } = await db
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("status", "open");
  if (error) fail("count tasks", error);
  return count ?? 0;
}
