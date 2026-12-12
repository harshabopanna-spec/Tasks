"use client";

import { useActionState, useState } from "react";
import { createProjectAction, type FormState } from "./actions";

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
        className="mt-1 px-2 text-sm text-stone-500 hover:text-stone-800"
      >
        + New project
      </button>
    );
  }

  return (
    <form action={action} className="mt-2 flex flex-col gap-1 px-2">
      <input
        name="name"
        placeholder="Project name"
        aria-label="Project name"
        autoFocus
        className="rounded-md border border-stone-300 bg-white px-2 py-1 text-sm outline-none focus:border-stone-500"
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      />
      <div className="flex gap-2 text-xs">
        <button type="submit" disabled={pending} className="text-stone-800">
          Create
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-stone-500"
        >
          Cancel
        </button>
      </div>
      {state.error && <p className="text-xs text-red-700">{state.error}</p>}
    </form>
  );
}
