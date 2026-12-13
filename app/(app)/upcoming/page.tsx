import { Suspense } from "react";
import { ContextFilter } from "@/components/context-filter";
import { EmptyState } from "@/components/empty-state";
import { Loading, PageHeader, SectionHeading } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { addDays, formatDueDate, todayIST, UPCOMING_DAYS } from "@/lib/dates";
import {
  contextFromParam,
  listProjects,
  listTasks,
  type TaskRow,
} from "@/lib/tasks";

export const metadata = { title: "Upcoming · Tasks" };

type SearchParams = PageProps<"/upcoming">["searchParams"];

export default function UpcomingPage({ searchParams }: PageProps<"/upcoming">) {
  return (
    <>
      <PageHeader title="Upcoming" subtitle={`Next ${UPCOMING_DAYS} days`} />
      <Suspense fallback={<Loading />}>
        <UpcomingTasks searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function UpcomingTasks({ searchParams }: { searchParams: SearchParams }) {
  const filter = contextFromParam((await searchParams).context);
  const { db } = await requireUser();
  const today = todayIST();
  const [tasks, projects] = await Promise.all([
    listTasks(db, { kind: "upcoming" }, { context: filter }),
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
      <ContextFilter path="/upcoming" active={filter} />
      <QuickAdd
        defaults={{ due_date: addDays(today, 1), context: filter }}
        projects={projects}
      />
      {groups.size === 0 && (
        <EmptyState
          message={`Nothing scheduled in the next ${UPCOMING_DAYS} days.`}
          hint="Give a task a date and it shows up here."
          filter={filter}
          path="/upcoming"
        />
      )}
      {[...groups].map(([date, list]) => (
        <section key={date} className="mb-7">
          <SectionHeading>{formatDueDate(date, today)}</SectionHeading>
          <TaskList tasks={list} projects={projects} today={today} />
        </section>
      ))}
    </>
  );
}
