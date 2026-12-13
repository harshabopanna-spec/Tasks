import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export type Db = SupabaseClient<Database>;

export const CONTEXTS = [
  "work",
  "personal",
  "home",
  "health",
  "travel",
] as const;
export type Context = (typeof CONTEXTS)[number];

/** "work" → "Work", for display. */
export function contextLabel(context: Context): string {
  return context[0].toUpperCase() + context.slice(1);
}

export const PRIORITIES = [1, 2, 3, 4] as const;
export type Priority = (typeof PRIORITIES)[number];
export const DEFAULT_PRIORITY: Priority = 4;

export type Source = "web" | "duet";

export type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];
export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];

/** Fields a person can set when creating a task. */
export type NewTaskInput = {
  title: string;
  notes?: string | null;
  context?: string | null;
  project_id?: string | null;
  priority?: number | null;
  due_date?: string | null;
  due_time?: string | null;
  remind_at?: string | null;
};

/** Fields a person can change on an existing task. Omitted = unchanged. */
export type TaskPatch = Partial<NewTaskInput>;

export type NewProjectInput = {
  name: string;
  context?: string | null;
};

/** A problem with what the person typed — safe to show them. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
