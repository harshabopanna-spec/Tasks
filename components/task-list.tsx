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
    return <p className="py-2 text-sm text-stone-400">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-stone-200">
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
