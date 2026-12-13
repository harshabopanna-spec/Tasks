"use client";

import { useActionState, useState } from "react";
import { createTaskAction, type FormState } from "@/app/(app)/actions";
import { chip, errorText, primaryButton } from "./styles";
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
      className="mb-8 rounded-xl border border-line bg-surface px-3.5 py-3 shadow-[0_1px_2px_rgb(52_69_76/0.04)]"
    >
      <div className="flex items-center gap-2">
        <input
          name="title"
          placeholder="Add a task…"
          aria-label="New task title"
          autoComplete="off"
          autoFocus={state.savedAt !== undefined}
          defaultValue={state.title ?? ""}
          className="min-w-0 flex-1 bg-transparent py-1 text-[15px] outline-none placeholder:text-faint"
        />
        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          className={chip}
          aria-expanded={showOptions}
        >
          {showOptions ? "Hide options" : "Date, priority, project…"}
        </button>
        <button type="submit" disabled={pending} className={primaryButton}>
          Add
        </button>
      </div>
      {/* Always rendered so the view's defaults are submitted even when hidden. */}
      <div
        className={showOptions ? "mt-3 border-t border-line pt-3" : "hidden"}
      >
        <TaskFields values={defaults} projects={projects} />
      </div>
      {state.error && <p className={`mt-2 ${errorText}`}>{state.error}</p>}
    </form>
  );
}
