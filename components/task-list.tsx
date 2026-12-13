import type { TaskRow } from "@/lib/tasks/types";
import type { ProjectOption } from "./task-fields";
import { TaskItem } from "./task-item";

export function TaskList({
  tasks,
  projects,
  today,
  showProject = true,
  empty,
}: {
  tasks: TaskRow[];
  projects: ProjectOption[];
  /** Today's IST date, computed on the server. */
  today: string;
  showProject?: boolean;
  empty?: string;
}) {
  if (tasks.length === 0 && empty) {
    return <p className="px-2 py-3 text-sm text-muted">{empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {tasks.map((t) => (
        <TaskItem
          key={`${t.id}-${t.updated_at}`}
          task={t}
          projects={projects}
          today={today}
          showProject={showProject}
        />
      ))}
    </ul>
  );
}
