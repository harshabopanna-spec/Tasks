import { Suspense } from "react";
import { ContextFilter } from "@/components/context-filter";
import { EmptyState } from "@/components/empty-state";
import { Loading, PageHeader, SectionHeading } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { formatDate, todayIST } from "@/lib/dates";
import { contextFromParam, listProjects, listTasks } from "@/lib/tasks";

export const metadata = { title: "Today · Tasks" };

type SearchParams = PageProps<"/today">["searchParams"];

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Today" />
          <Loading />
        </>
      }
    >
      <TodayTasks searchParams={searchParams} />
    </Suspense>
  );
}

async function TodayTasks({ searchParams }: { searchParams: SearchParams }) {
  const filter = contextFromParam((await searchParams).context);
  const { db } = await requireUser();
  const today = todayIST();
  const [tasks, projects] = await Promise.all([
    listTasks(db, { kind: "today" }, { context: filter }),
    listProjects(db),
  ]);
  const overdue = tasks.filter((t) => t.due_date! < today);
  const dueToday = tasks.filter((t) => t.due_date === today);

  return (
    <>
      <PageHeader title="Today" subtitle={formatDate(today)} />
      <ContextFilter path="/today" active={filter} />
      <QuickAdd
        defaults={{ due_date: today, context: filter }}
        projects={projects}
      />
      {overdue.length > 0 && (
        <section className="mb-7">
          <SectionHeading tone="overdue">
            Overdue <span className="font-normal">· {overdue.length}</span>
          </SectionHeading>
          <TaskList tasks={overdue} projects={projects} today={today} />
        </section>
      )}
      <section>
        {overdue.length > 0 && <SectionHeading>Today</SectionHeading>}
        <TaskList
          tasks={dueToday}
          projects={projects}
          today={today}
          empty={
            overdue.length > 0 ? (
              <p className="px-2 py-2 text-sm text-muted">
                Nothing else due today.
              </p>
            ) : (
              <EmptyState
                message="All clear for today."
                hint="Nothing due and nothing overdue."
                filter={filter}
                path="/today"
              />
            )
          }
        />
      </section>
    </>
  );
}
