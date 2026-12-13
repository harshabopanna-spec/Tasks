import { Suspense } from "react";
import { Loading, PageHeader, SectionHeading } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { formatDate, todayIST } from "@/lib/dates";
import { listProjects, listTasks } from "@/lib/tasks";

export const metadata = { title: "Today · Tasks" };

export default function TodayPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Today" />
          <Loading />
        </>
      }
    >
      <TodayTasks />
    </Suspense>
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
      <PageHeader title="Today" subtitle={formatDate(today)} />
      <QuickAdd defaults={{ due_date: today }} projects={projects} />
      {overdue.length > 0 && (
        <section className="mb-7">
          <SectionHeading tone="overdue">Overdue</SectionHeading>
          <TaskList tasks={overdue} projects={projects} today={today} />
        </section>
      )}
      <section>
        {overdue.length > 0 && <SectionHeading>Today</SectionHeading>}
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
