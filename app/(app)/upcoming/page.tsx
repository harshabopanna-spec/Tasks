import { Suspense } from "react";
import { Loading, PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { formatDueDate, todayIST, addDays, UPCOMING_DAYS } from "@/lib/dates";
import { listProjects, listTasks, type TaskRow } from "@/lib/tasks";

export const metadata = { title: "Upcoming · Tasks" };

export default function UpcomingPage() {
  return (
    <>
      <PageHeader title="Upcoming">
        <span className="text-sm text-stone-500">
          Next {UPCOMING_DAYS} days
        </span>
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <UpcomingTasks />
      </Suspense>
    </>
  );
}

async function UpcomingTasks() {
  const { db } = await requireUser();
  const today = todayIST();
  const [tasks, projects] = await Promise.all([
    listTasks(db, { kind: "upcoming" }),
    listProjects(db),
  ]);

  // Tasks arrive sorted by date; group consecutive ones.
  const groups = new Map<string, TaskRow[]>();
  for (const t of tasks) {
    const list = groups.get(t.due_date!) ?? [];
    list.push(t);
    groups.set(t.due_date!, list);
  }

  return (
    <>
      <QuickAdd
        defaults={{ due_date: addDays(today, 1) }}
        projects={projects}
      />
      {groups.size === 0 && (
        <p className="text-sm text-stone-400">
          Nothing scheduled in the next {UPCOMING_DAYS} days.
        </p>
      )}
      {[...groups].map(([date, list]) => (
        <section key={date} className="mb-6">
          <h2 className="mb-1 text-sm font-medium text-stone-600">
            {formatDueDate(date, today)}
          </h2>
          <TaskList tasks={list} projects={projects} today={today} />
        </section>
      ))}
    </>
  );
}
