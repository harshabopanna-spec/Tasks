/**
 * Translating between what the connector's tools receive/return and the task
 * fields used by lib/tasks. Pure functions (no database), so they're tested
 * directly in fields.test.ts.
 */
import {
  resolveShortcut,
  todayIST,
  toISTDateTime,
  type DueShortcut,
} from "@/lib/dates";
import type { TaskPatch, TaskRow } from "@/lib/tasks/types";

const SHORTCUTS: Record<string, DueShortcut> = {
  today: "today",
  tomorrow: "tomorrow",
  next_week: "next_week",
  "next week": "next_week",
};

/**
 * A due date as sent by Claude: YYYY-MM-DD, or one of the words today /
 * tomorrow / next_week (resolved in IST, so Claude doesn't have to do date
 * arithmetic). Anything else is passed through for lib/tasks to validate.
 */
export function resolveDueDate(
  value: string | null | undefined,
  now: Date,
): string | null | undefined {
  if (value == null) return value;
  const shortcut = SHORTCUTS[value.trim().toLowerCase()];
  return shortcut ? resolveShortcut(shortcut, now) : value;
}

/** The task fields a tool can set. Omitted = leave alone; null = clear. */
export type ToolTaskFields = {
  title?: string;
  notes?: string | null;
  due_date?: string | null;
  due_time?: string | null;
  remind_at?: string | null;
  priority?: number | null;
  project?: string | null;
  context?: string | null;
};

/**
 * Turn tool arguments into lib/tasks fields. Only keys that were actually
 * given are included, so "omitted" and "cleared (null)" stay different.
 * `findProjectId` looks a project up by name (and throws a helpful error if
 * there's no such project).
 */
export async function toTaskFields(
  args: ToolTaskFields,
  {
    now,
    findProjectId,
  }: { now: Date; findProjectId: (name: string) => Promise<string> },
): Promise<TaskPatch> {
  const out: TaskPatch = {};
  if (args.title !== undefined) out.title = args.title;
  if (args.notes !== undefined) out.notes = args.notes;
  if (args.due_date !== undefined)
    out.due_date = resolveDueDate(args.due_date, now);
  if (args.due_time !== undefined) out.due_time = args.due_time;
  if (args.remind_at !== undefined) out.remind_at = args.remind_at;
  if (args.priority !== undefined) out.priority = args.priority;
  if (args.context !== undefined) out.context = args.context;
  if (args.project !== undefined) {
    out.project_id =
      args.project === null || args.project.trim() === ""
        ? null
        : await findProjectId(args.project);
  }
  return out;
}

/** A task as the tools report it: readable, with dates and times in IST. */
export type TaskSummary = {
  id: string;
  title: string;
  status: "open" | "done";
  notes: string | null;
  due_date: string | null;
  due_time: string | null;
  overdue: boolean;
  remind_at: string | null;
  priority: number;
  project: string | null;
  context: string | null;
  /** When it was marked done (IST), for done tasks. */
  completed_at: string | null;
};

export function summarizeTask(
  task: TaskRow,
  projectNames: Map<string, string>,
  now: Date,
): TaskSummary {
  return {
    id: task.id,
    title: task.title,
    status: task.status as "open" | "done",
    notes: task.notes,
    due_date: task.due_date,
    due_time: task.due_time?.slice(0, 5) ?? null,
    overdue:
      task.status === "open" &&
      task.due_date !== null &&
      task.due_date < todayIST(now),
    remind_at: task.remind_at ? toISTDateTime(task.remind_at) : null,
    priority: task.priority,
    project: task.project_id
      ? (projectNames.get(task.project_id) ?? null)
      : null,
    context: task.context,
    completed_at: task.completed_at ? toISTDateTime(task.completed_at) : null,
  };
}
