"use client";

import { useActionState, useState } from "react";
import { createTaskAction, type FormState } from "@/app/(app)/actions";
import {
  TaskFields,
  type ProjectOption,
  type TaskFieldValues,
} from "./task-fields";

/**
 * Title + Enter creates a task. `defaults` come from the current view
 * (e.g. Today sets the due date, a project page sets the project).
 */
export function QuickAdd({
  defaults,
  projects,
}: {
  defaults: TaskFieldValues;
  projects: ProjectOption[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createTaskAction,
    {},
  );
  const [showOptions, setShowOptions] = useState(false);

  return (
    // Re-mounting on each save clears the form back to the view's defaults.
    <form
      key={state.savedAt ?? "new"}
      action={action}
      className="mb-6 rounded-lg border border-stone-200 bg-white p-3"
    >
      <div className="flex items-center gap-2">
        <input
          name="title"
          placeholder="Add a task…"
          aria-label="New task title"
          autoComplete="off"
          autoFocus={state.savedAt !== undefined}
          defaultValue={state.title ?? ""}
          className="flex-1 bg-transparent py-1 outline-none placeholder:text-stone-400"
        />
        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          className="rounded-md px-2 py-1 text-xs text-stone-500 hover:bg-stone-100"
          aria-expanded={showOptions}
        >
          {showOptions ? "Fewer options" : "Options"}
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-stone-800 px-3 py-1 text-sm text-white hover:bg-stone-700 disabled:opacity-60"
        >
          Add
        </button>
      </div>
      {/* Always rendered so the view's defaults are submitted even when hidden. */}
      <div className={showOptions ? "mt-3" : "hidden"}>
        <TaskFields values={defaults} projects={projects} />
      </div>
      {state.error && (
        <p className="mt-2 text-sm text-red-700">{state.error}</p>
      )}
    </form>
  );
}
