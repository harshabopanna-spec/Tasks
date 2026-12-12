import { Suspense } from "react";
import { Loading, PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import { listProjects, listTasks } from "@/lib/tasks";

export const metadata = { title: "Today · Tasks" };

export default function TodayPage() {
  return (
    <>
      <PageHeader title="Today" />
      <Suspense fallback={<Loading />}>
        <TodayTasks />
      </Suspense>
    </>
  );
}

async function TodayTasks() {
  const { db } = await requireUser();
  const today = todayIST();
  const [tasks, projects] = await Promise.all([
    listTasks(db, { kind: "today" }),
    listProjects(db),
  ]);
  const overdue = tasks.filter((t) => t.due_date! < today);
  const dueToday = tasks.filter((t) => t.due_date === today);

  return (
    <>
      <QuickAdd defaults={{ due_date: today }} projects={projects} />
      {overdue.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-1 text-sm font-medium text-red-700">Overdue</h2>
          <TaskList tasks={overdue} projects={projects} today={today} />
        </section>
      )}
      <section>
        {overdue.length > 0 && (
          <h2 className="mb-1 text-sm font-medium text-stone-600">Today</h2>
        )}
        <TaskList
          tasks={dueToday}
          projects={projects}
          today={today}
          empty="Nothing due today."
        />
      </section>
    </>
  );
}
