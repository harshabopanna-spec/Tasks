"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  completeTaskAction,
  deleteTaskAction,
  reopenTaskAction,
  updateTaskAction,
  type FormState,
} from "@/app/(app)/actions";
import { formatDueDate, formatTime } from "@/lib/dates";
import type { TaskRow } from "@/lib/tasks/types";
import { TaskFields, type ProjectOption } from "./task-fields";

// The checkbox ring colour shows priority (1 = highest).
const PRIORITY_COLOR: Record<number, string> = {
  1: "text-red-600",
  2: "text-orange-500",
  3: "text-sky-600",
  4: "text-stone-400",
};

function CheckButton({ done }: { done: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      aria-label={done ? "Mark as not done" : "Mark as done"}
      disabled={pending}
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-current text-xs disabled:opacity-40"
    >
      {done || pending ? "✓" : ""}
    </button>
  );
}

export function TaskItem({
  task,
  projects,
  today,
  showProject = true,
}: {
  task: TaskRow;
  projects: ProjectOption[];
  /** Today's IST date, computed on the server. */
  today: string;
  showProject?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const done = task.status === "done";
  const toggle = (done ? reopenTaskAction : completeTaskAction).bind(
    null,
    task.id,
  );

  if (editing) {
    return (
      <li className="py-2">
        <EditTask
          task={task}
          projects={projects}
          onClose={() => setEditing(false)}
        />
      </li>
    );
  }

  const overdue = !done && task.due_date !== null && task.due_date < today;
  const project = showProject
    ? projects.find((p) => p.id === task.project_id)
    : undefined;

  return (
    <li className="group -mx-2 flex items-start gap-3 rounded-md px-2 py-2 hover:bg-stone-100">
      <form action={toggle} className={`mt-0.5 ${PRIORITY_COLOR[task.priority]}`}>
        <CheckButton done={done} />
      </form>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex-1 cursor-pointer text-left"
      >
        <span className={done ? "text-stone-400 line-through" : ""}>
          {task.title}
        </span>
        <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-stone-500">
          {task.due_date && (
            <span className={overdue ? "font-medium text-red-700" : ""}>
              {formatDueDate(task.due_date, today)}
              {task.due_time && ` · ${formatTime(task.due_time)}`}
            </span>
          )}
          {project && <span># {project.name}</span>}
          {task.context && <span>@{task.context}</span>}
          {task.notes && <span title={task.notes}>≡ notes</span>}
        </span>
      </button>

      {/* Always visible (faint until the row is hovered) so they're easy to find. */}
      <div className="flex shrink-0 items-center gap-1 text-stone-300 group-hover:text-stone-500 group-focus-within:text-stone-500">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit "${task.title}"`}
          title="Edit"
          className="rounded p-1 hover:bg-stone-200 hover:text-stone-800"
        >
          <PencilIcon />
        </button>
        <form
          action={deleteTaskAction.bind(null, task.id)}
          onSubmit={(e) => {
            if (!confirm(`Delete "${task.title}"?`)) e.preventDefault();
          }}
        >
          <button
            type="submit"
            aria-label={`Delete "${task.title}"`}
            title="Delete"
            className="rounded p-1 hover:bg-red-50 hover:text-red-700"
          >
            <TrashIcon />
          </button>
        </form>
      </div>
    </li>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden>
      <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden>
      <path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function EditTask({
  task,
  projects,
  onClose,
}: {
  task: TaskRow;
  projects: ProjectOption[];
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    async (prev, fd) => {
      const result = await updateTaskAction(task.id, prev, fd);
      if (!result.error) onClose();
      return result;
    },
    {},
  );

  return (
    <form
      action={action}
      className="flex flex-col gap-2 rounded-lg border border-stone-300 bg-white p-3"
    >
      <input
        name="title"
        defaultValue={task.title}
        aria-label="Title"
        autoFocus
        className="py-1 outline-none"
      />
      <textarea
        name="notes"
        defaultValue={task.notes ?? ""}
        placeholder="Notes"
        aria-label="Notes"
        rows={2}
        className="resize-y text-sm outline-none placeholder:text-stone-400"
      />
      <TaskFields values={task} projects={projects} />
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-stone-800 px-3 py-1 text-sm text-white hover:bg-stone-700 disabled:opacity-60"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-3 py-1 text-sm text-stone-600 hover:bg-stone-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          formAction={deleteTaskAction.bind(null, task.id)}
          formNoValidate
          onClick={(e) => {
            if (!confirm(`Delete "${task.title}"?`)) e.preventDefault();
          }}
          className="ml-auto rounded-md px-3 py-1 text-sm text-red-700 hover:bg-red-50"
        >
          Delete
        </button>
      </div>
    </form>
  );
}
