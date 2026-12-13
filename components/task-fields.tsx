"use client";

import { useState } from "react";
import { resolveShortcut, type DueShortcut } from "@/lib/dates";
import { CONTEXTS, PRIORITIES, contextLabel } from "@/lib/tasks/types";
import { chip, field } from "./styles";

export type ProjectOption = { id: string; name: string };

export type TaskFieldValues = {
  due_date?: string | null;
  due_time?: string | null;
  priority?: number | null;
  project_id?: string | null;
  context?: string | null;
};

const SHORTCUTS: { key: DueShortcut; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "tomorrow", label: "Tomorrow" },
  { key: "next_week", label: "Next week" },
];

const input = field;

/** Optional task fields shared by quick add and the edit form. */
export function TaskFields({
  values = {},
  projects,
  context,
  onContextChange,
}: {
  values?: TaskFieldValues;
  projects: ProjectOption[];
  /** Pass both to control the context picker from outside (quick add's tag). */
  context?: string;
  onContextChange?: (context: string) => void;
}) {
  const [dueDate, setDueDate] = useState(values.due_date ?? "");

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="date"
        name="due_date"
        aria-label="Due date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        className={input}
      />
      {SHORTCUTS.map((s) => (
        <button
          key={s.key}
          type="button"
          onClick={() => setDueDate(resolveShortcut(s.key))}
          className={chip}
        >
          {s.label}
        </button>
      ))}
      {dueDate && (
        <button type="button" onClick={() => setDueDate("")} className={chip}>
          No date
        </button>
      )}

      <input
        type="time"
        name="due_time"
        aria-label="Due time"
        defaultValue={values.due_time?.slice(0, 5) ?? ""}
        disabled={!dueDate}
        className={`${input} disabled:opacity-40`}
      />

      <select
        name="priority"
        aria-label="Priority"
        defaultValue={String(values.priority ?? 4)}
        className={input}
      >
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>
            P{p}
          </option>
        ))}
      </select>

      <select
        name="project_id"
        aria-label="Project"
        defaultValue={values.project_id ?? ""}
        className={input}
      >
        <option value="">No project</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <select
        name="context"
        aria-label="Context"
        {...(onContextChange
          ? {
              value: context ?? "",
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
                onContextChange(e.target.value),
            }
          : { defaultValue: values.context ?? "" })}
        className={input}
      >
        <option value="">No context</option>
        {CONTEXTS.map((c) => (
          <option key={c} value={c}>
            {contextLabel(c)}
          </option>
        ))}
      </select>
    </div>
  );
}
