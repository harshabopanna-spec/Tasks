"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  archiveProject,
  completeTask,
  createProject,
  createTask,
  deleteTask,
  reopenTask,
  updateTask,
  ValidationError,
  type NewTaskInput,
} from "@/lib/tasks";

export type FormState = {
  error?: string;
  savedAt?: number;
  /** Echoed back on error so the typed title isn't lost. */
  title?: string;
};

function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  return typeof v === "string" ? v : null;
}

/** Read the shared task fields from a form. Blank values mean "not set". */
function readTaskForm(fd: FormData): NewTaskInput {
  const priority = text(fd, "priority");
  const fields: NewTaskInput = {
    title: text(fd, "title") ?? "",
    due_date: text(fd, "due_date"),
    due_time: text(fd, "due_time"),
    priority: priority ? Number(priority) : null,
    project_id: text(fd, "project_id"),
    context: text(fd, "context"),
  };
  if (fd.has("notes")) fields.notes = text(fd, "notes");
  return fields;
}

function errorMessage(e: unknown): string {
  if (e instanceof ValidationError) return e.message;
  console.error(e);
  return "Something went wrong. Please try again.";
}

export async function createTaskAction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const { db } = await requireUser();
  const input = readTaskForm(fd);
  try {
    await createTask(db, input, "web");
  } catch (e) {
    return { error: errorMessage(e), title: input.title };
  }
  refresh();
  return { savedAt: Date.now() };
}

export async function updateTaskAction(
  id: string,
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const { db } = await requireUser();
  try {
    await updateTask(db, id, readTaskForm(fd));
  } catch (e) {
    return { error: errorMessage(e) };
  }
  refresh();
  return { savedAt: Date.now() };
}

export async function completeTaskAction(id: string): Promise<void> {
  const { db } = await requireUser();
  await completeTask(db, id);
  refresh();
}

export async function reopenTaskAction(id: string): Promise<void> {
  const { db } = await requireUser();
  await reopenTask(db, id);
  refresh();
}

export async function deleteTaskAction(id: string): Promise<void> {
  const { db } = await requireUser();
  await deleteTask(db, id);
  refresh();
}

export async function createProjectAction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const { db } = await requireUser();
  let projectId: string;
  try {
    const project = await createProject(db, {
      name: text(fd, "name") ?? "",
      context: text(fd, "context"),
    });
    projectId = project.id;
  } catch (e) {
    return { error: errorMessage(e) };
  }
  redirect(`/projects/${projectId}`);
}

export async function archiveProjectAction(id: string): Promise<void> {
  const { db } = await requireUser();
  await archiveProject(db, id);
  redirect("/today");
}
