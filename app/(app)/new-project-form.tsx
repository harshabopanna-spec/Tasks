"use client";

import { useActionState, useState } from "react";
import { createProjectAction, type FormState } from "./actions";
import { field } from "@/components/styles";

export function NewProjectForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(
    createProjectAction,
    {},
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 rounded-lg px-2.5 py-1.5 text-left text-sm text-muted hover:bg-active/60 hover:text-ink"
      >
        + New project
      </button>
    );
  }

  return (
    <form
      action={action}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="mt-2 flex flex-col gap-1.5 px-1"
    >
      <input
        name="name"
        placeholder="Project name"
        aria-label="Project name"
        autoFocus
        className={field}
      />
      <div className="flex gap-1 text-xs">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-accent px-2.5 py-1 font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60"
        >
          Create
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md px-2.5 py-1 text-muted hover:bg-active hover:text-ink"
        >
          Cancel
        </button>
      </div>
      {state.error && <p className="text-xs text-overdue">{state.error}</p>}
    </form>
  );
}
