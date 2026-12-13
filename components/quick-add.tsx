"use client";

import { useActionState, useState } from "react";
import { createTaskAction, type FormState } from "@/app/(app)/actions";
import { contextLabel, type Context } from "@/lib/tasks/types";
import { QUICK_ADD_INPUT_ID } from "./keyboard-shortcuts";
import { chip, errorText, primaryButton } from "./styles";
import {
  TaskFields,
  type ProjectOption,
  type TaskFieldValues,
} from "./task-fields";

/**
 * Title + Enter creates a task. `defaults` come from the current view
 * (e.g. Today sets the due date, a project page sets the project, the
 * context filter sets the context).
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
    // Re-mounting on each save (or filter change) resets the form to the
    // view's defaults.
    <QuickAddForm
      key={`${state.savedAt ?? "new"}-${defaults.context ?? ""}`}
      state={state}
      action={action}
      pending={pending}
      defaults={defaults}
      projects={projects}
      showOptions={showOptions}
      onToggleOptions={() => setShowOptions((v) => !v)}
    />
  );
}

function QuickAddForm({
  state,
  action,
  pending,
  defaults,
  projects,
  showOptions,
  onToggleOptions,
}: {
  state: FormState;
  action: (fd: FormData) => void;
  pending: boolean;
  defaults: TaskFieldValues;
  projects: ProjectOption[];
  showOptions: boolean;
  onToggleOptions: () => void;
}) {
  // Controlled here so the tag and the picker always agree.
  const [context, setContext] = useState(defaults.context ?? "");

  return (
    <div className="mb-8">
      <form
        action={action}
        // Esc leaves the box but keeps what was typed.
        onKeyDown={(e) => {
          if (e.key === "Escape" && e.target instanceof HTMLElement) {
            e.target.blur();
          }
        }}
        className="rounded-xl border border-line bg-surface px-3.5 py-3 shadow-[0_1px_2px_rgb(52_69_76/0.04)] transition-colors focus-within:border-faint"
      >
        <div className="flex items-center gap-2">
          <input
            id={QUICK_ADD_INPUT_ID}
            name="title"
            placeholder="Add a task…"
            aria-label="New task title"
            autoComplete="off"
            autoFocus={state.savedAt !== undefined}
            defaultValue={state.title ?? ""}
            className="min-w-0 flex-1 bg-transparent py-1 text-[15px] outline-none placeholder:text-faint"
          />
          {context && (
            <span className="flex shrink-0 items-center rounded-full bg-active py-0.5 pr-0.5 pl-2.5 text-xs text-ink">
              <span className="sr-only">Context: </span>@
              {contextLabel(context as Context)}
              <button
                type="button"
                onClick={() => setContext("")}
                aria-label={`Don't set context ${contextLabel(context as Context)}`}
                title="Remove context"
                className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink"
              >
                ×
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={onToggleOptions}
            className={`${chip} shrink-0`}
            aria-expanded={showOptions}
          >
            {showOptions ? (
              "Hide options"
            ) : (
              <>
                <span className="hidden sm:inline">
                  Date, priority, project…
                </span>
                <span className="sm:hidden">Options</span>
              </>
            )}
          </button>
          <button type="submit" disabled={pending} className={primaryButton}>
            Add
          </button>
        </div>
        {/* Always rendered so the view's defaults are submitted even when hidden. */}
        <div
          className={showOptions ? "mt-3 border-t border-line pt-3" : "hidden"}
        >
          <TaskFields
            values={defaults}
            projects={projects}
            context={context}
            onContextChange={setContext}
          />
        </div>
        {state.error && <p className={`mt-2 ${errorText}`}>{state.error}</p>}
      </form>
      <p className="mt-1.5 hidden px-1 text-xs text-muted md:block">
        Press{" "}
        <kbd className="rounded border border-line bg-surface px-1 font-sans">
          N
        </kbd>{" "}
        to add a task from anywhere
      </p>
    </div>
  );
}
