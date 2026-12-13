"use client";

import { useActionState, useOptimistic, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  completeTaskAction,
  deleteTaskAction,
  reopenTaskAction,
  updateTaskAction,
  type FormState,
} from "@/app/(app)/actions";
import { formatDueDate, formatLateness, formatTime } from "@/lib/dates";
import type { TaskRow } from "@/lib/tasks/types";
import { TaskFields, type ProjectOption } from "./task-fields";
import { useToast } from "./toast";
import { dangerButton, errorText, ghostButton, primaryButton } from "./styles";

// The checkbox ring colour shows priority (1 = highest).
const PRIORITY_COLOR: Record<number, string> = {
  1: "text-sienna",
  2: "text-accent",
  3: "text-ink",
  4: "text-faint",
};

function CheckButton({ done }: { done: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      aria-label={done ? "Mark as not done" : "Mark as done"}
      disabled={pending}
      className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-current text-[11px] transition-colors hover:bg-current/10 disabled:cursor-default"
    >
      {done ? "✓" : ""}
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
  // Shows the tick (and fades the row) immediately, before the server replies.
  const [shownDone, setShownDone] = useOptimistic(done);
  const showToast = useToast();

  async function toggle() {
    setShownDone(!done);
    if (done) {
      await reopenTaskAction(task.id);
      return;
    }
    await completeTaskAction(task.id);
    showToast({
      message: "Completed",
      action: { label: "Undo", run: () => reopenTaskAction(task.id) },
    });
  }

  if (editing) {
    return (
      <li className="py-1">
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
    <li
      className={`group flex items-start gap-3 rounded-lg px-2 py-2 transition-[background-color,opacity] duration-300 hover:bg-active/50 ${
        shownDone && !done ? "opacity-50" : ""
      }`}
    >
      <form
        action={toggle}
        className={`mt-[3px] ${PRIORITY_COLOR[task.priority]}`}
      >
        <CheckButton done={shownDone} />
      </form>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 text-left"
      >
        <span
          className={`text-[15px] leading-snug ${shownDone ? "text-muted line-through" : ""}`}
        >
          {task.title}
        </span>
        <span className="flex flex-wrap gap-x-3.5 gap-y-0.5 text-xs text-muted empty:hidden">
          {task.due_date && (
            <span className={overdue ? "font-medium text-overdue" : ""}>
              {formatDueDate(task.due_date, today)}
              {task.due_time && ` · ${formatTime(task.due_time)}`}
              {overdue && ` · ${formatLateness(task.due_date, today)}`}
            </span>
          )}
          {project && <span>{project.name}</span>}
          {task.context && <span>@{task.context}</span>}
          {task.notes && <span title={task.notes}>≡ notes</span>}
        </span>
      </button>

      {/* Always visible (faint until the row is hovered) so they're easy to find. */}
      <div className="flex shrink-0 items-center text-faint transition-colors group-focus-within:text-muted group-hover:text-muted">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit "${task.title}"`}
          title="Edit"
          className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-active hover:text-ink"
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
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-sienna/10 hover:text-overdue"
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
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="h-4 w-4"
      aria-hidden
    >
      <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="h-4 w-4"
      aria-hidden
    >
      <path
        d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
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
      // Esc closes without saving.
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3.5 shadow-[0_1px_2px_rgb(52_69_76/0.04)]"
    >
      <input
        name="title"
        defaultValue={task.title}
        aria-label="Title"
        autoFocus
        className="py-1 text-[15px] outline-none"
      />
      <textarea
        name="notes"
        defaultValue={task.notes ?? ""}
        placeholder="Notes"
        aria-label="Notes"
        rows={2}
        className="resize-y text-sm outline-none placeholder:text-faint"
      />
      <TaskFields values={task} projects={projects} />
      {state.error && <p className={errorText}>{state.error}</p>}
      <div className="mt-1 flex items-center gap-2">
        <button type="submit" disabled={pending} className={primaryButton}>
          Save
        </button>
        <button type="button" onClick={onClose} className={ghostButton}>
          Cancel
        </button>
        <button
          type="submit"
          formAction={deleteTaskAction.bind(null, task.id)}
          formNoValidate
          onClick={(e) => {
            if (!confirm(`Delete "${task.title}"?`)) e.preventDefault();
          }}
          className={`ml-auto ${dangerButton}`}
        >
          Delete
        </button>
      </div>
    </form>
  );
}
