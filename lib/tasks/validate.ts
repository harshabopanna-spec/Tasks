/**
 * Pure input checks and clean-up. No database access, so these are easy to
 * unit-test. The database has matching check constraints as a safety net.
 */
import { isDateString } from "@/lib/dates";
import {
  CONTEXTS,
  DEFAULT_PRIORITY,
  ValidationError,
  type Context,
  type NewProjectInput,
  type NewTaskInput,
  type Priority,
  type TaskPatch,
} from "./types";

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Empty strings from forms count as "not set". */
function blankToNull(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function cleanTitle(title: string): string {
  const t = (title ?? "").trim();
  if (!t) throw new ValidationError("Title can't be empty.");
  return t;
}

export function cleanContext(value: string | null | undefined): Context | null {
  const v = blankToNull(value);
  if (v === null) return null;
  const lower = v.toLowerCase();
  if (!(CONTEXTS as readonly string[]).includes(lower)) {
    throw new ValidationError(
      `Context must be one of: ${CONTEXTS.join(", ")}.`,
    );
  }
  return lower as Context;
}

/**
 * The context filter from a URL (?context=work). Unlike cleanContext it
 * never throws: anything unknown just means "no filter".
 */
export function contextFromParam(value: unknown): Context | null {
  if (typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  return (CONTEXTS as readonly string[]).includes(lower)
    ? (lower as Context)
    : null;
}

export function cleanPriority(value: number | null | undefined): Priority {
  if (value == null) return DEFAULT_PRIORITY;
  if (!Number.isInteger(value) || value < 1 || value > 4) {
    throw new ValidationError("Priority must be 1, 2, 3 or 4.");
  }
  return value as Priority;
}

export function cleanDate(value: string | null | undefined): string | null {
  const v = blankToNull(value);
  if (v === null) return null;
  if (!isDateString(v)) throw new ValidationError(`"${v}" isn't a valid date.`);
  return v;
}

/** Returns HH:MM:SS. */
export function cleanTime(value: string | null | undefined): string | null {
  const v = blankToNull(value);
  if (v === null) return null;
  const m = TIME_RE.exec(v);
  if (!m) throw new ValidationError(`"${v}" isn't a valid time (use HH:MM).`);
  return `${m[1]}:${m[2]}:${m[4] ?? "00"}`;
}

/** remind_at must be an absolute instant (with a time zone offset or Z). */
export function cleanRemindAt(value: string | null | undefined): string | null {
  const v = blankToNull(value);
  if (v === null) return null;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(v);
  const ms = Date.parse(v);
  if (!hasZone || Number.isNaN(ms)) {
    throw new ValidationError(
      "Reminder time must be an absolute time, e.g. 2026-12-14T10:00:00+05:30.",
    );
  }
  return new Date(ms).toISOString();
}

export function cleanId(value: string | null | undefined): string | null {
  const v = blankToNull(value);
  if (v === null) return null;
  if (!UUID_RE.test(v)) throw new ValidationError("Invalid id.");
  return v;
}

export function cleanNotes(value: string | null | undefined): string | null {
  return blankToNull(value);
}

/** Validate a new task and return the columns to insert. */
export function prepareNewTask(input: NewTaskInput) {
  const due_date = cleanDate(input.due_date);
  const due_time = cleanTime(input.due_time);
  if (due_time && !due_date) {
    throw new ValidationError("A due time needs a due date.");
  }
  return {
    title: cleanTitle(input.title),
    notes: cleanNotes(input.notes),
    context: cleanContext(input.context),
    project_id: cleanId(input.project_id),
    priority: cleanPriority(input.priority),
    due_date,
    due_time,
    remind_at: cleanRemindAt(input.remind_at),
  };
}

/**
 * Validate a partial update. Only keys present in the patch are returned,
 * so omitted fields stay as they are.
 */
export function prepareTaskPatch(patch: TaskPatch) {
  const out: {
    title?: string;
    notes?: string | null;
    context?: Context | null;
    project_id?: string | null;
    priority?: Priority;
    due_date?: string | null;
    due_time?: string | null;
    remind_at?: string | null;
    reminded_at?: null;
  } = {};

  if ("title" in patch) out.title = cleanTitle(patch.title ?? "");
  if ("notes" in patch) out.notes = cleanNotes(patch.notes);
  if ("context" in patch) out.context = cleanContext(patch.context);
  if ("project_id" in patch) out.project_id = cleanId(patch.project_id);
  if ("priority" in patch) out.priority = cleanPriority(patch.priority);
  if ("due_date" in patch) out.due_date = cleanDate(patch.due_date);
  if ("due_time" in patch) out.due_time = cleanTime(patch.due_time);

  if ("due_date" in out && out.due_date === null) {
    if (out.due_time) {
      throw new ValidationError("A due time needs a due date.");
    }
    // Removing the due date also removes the due time.
    out.due_time = null;
  }

  if ("remind_at" in patch) {
    out.remind_at = cleanRemindAt(patch.remind_at);
    // A changed reminder should fire again (SPEC §5).
    out.reminded_at = null;
  }

  return out;
}

export function prepareNewProject(input: NewProjectInput) {
  const name = (input.name ?? "").trim();
  if (!name) throw new ValidationError("Project name can't be empty.");
  return { name, context: cleanContext(input.context) };
}

/** Like cleanId, but the id is required. */
export function requireId(value: string | null | undefined): string {
  const id = cleanId(value);
  if (!id) throw new ValidationError("Missing id.");
  return id;
}
