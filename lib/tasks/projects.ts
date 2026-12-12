/** Project operations. Same rules as tasks.ts: all writes go through here. */
import { prepareNewProject, requireId } from "./validate";
import type { Db, NewProjectInput, ProjectRow } from "./types";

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
