/** Project operations. Same rules as tasks.ts: all writes go through here. */
import { prepareNewProject, requireId } from "./validate";
import {
  ValidationError,
  type Db,
  type NewProjectInput,
  type ProjectRow,
} from "./types";

function fail(action: string, error: { message: string }): never {
  throw new Error(`Couldn't ${action}: ${error.message}`);
}

export async function createProject(
  db: Db,
  input: NewProjectInput,
): Promise<ProjectRow> {
  const { data, error } = await db
    .from("projects")
    .insert(prepareNewProject(input))
    .select()
    .single();
  if (error) fail("create the project", error);
  return data;
}

export async function getProject(
  db: Db,
  id: string,
): Promise<ProjectRow | null> {
  const { data, error } = await db
    .from("projects")
    .select()
    .eq("id", requireId(id))
    .maybeSingle();
  if (error) fail("load the project", error);
  return data;
}

/** Active (non-archived) projects, alphabetically. */
export async function listProjects(db: Db): Promise<ProjectRow[]> {
  const { data, error } = await db
    .from("projects")
    .select()
    .eq("archived", false)
    .order("name");
  if (error) fail("load projects", error);
  return data;
}

export async function archiveProject(db: Db, id: string): Promise<void> {
  const { error } = await db
    .from("projects")
    .update({ archived: true })
    .eq("id", requireId(id));
  if (error) fail("archive the project", error);
}

function normaliseName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Pick a project by name, ignoring case and extra spaces. Never guesses: if
 * nothing matches exactly, the error lists the real names so the caller
 * (e.g. Duet) can ask or retry.
 */
export function matchProjectName(
  projects: ProjectRow[],
  name: string,
): ProjectRow {
  const wanted = normaliseName(name);
  const match = projects.find((p) => normaliseName(p.name) === wanted);
  if (match) return match;
  const names = projects.map((p) => p.name);
  throw new ValidationError(
    names.length
      ? `No project called "${name.trim()}". Projects: ${names.join(", ")}.`
      : `No project called "${name.trim()}" — there are no projects yet.`,
  );
}

/** An active project by name (see matchProjectName). */
export async function findProjectByName(
  db: Db,
  name: string,
): Promise<ProjectRow> {
  return matchProjectName(await listProjects(db), name);
}

/** Open-task counts per project id, from rows of { project_id }. */
export function countByProject(
  rows: { project_id: string | null }[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const r of rows) {
    if (r.project_id)
      counts.set(r.project_id, (counts.get(r.project_id) ?? 0) + 1);
  }
  return counts;
}

export type ProjectWithCount = ProjectRow & { open_tasks: number };

/** Active projects with how many open tasks each has. */
export async function listProjectsWithCounts(
  db: Db,
): Promise<ProjectWithCount[]> {
  const [projects, open] = await Promise.all([
    listProjects(db),
    db
      .from("tasks")
      .select("project_id")
      .eq("status", "open")
      .not("project_id", "is", null),
  ]);
  if (open.error) fail("count tasks per project", open.error);
  const counts = countByProject(open.data);
  return projects.map((p) => ({ ...p, open_tasks: counts.get(p.id) ?? 0 }));
}
