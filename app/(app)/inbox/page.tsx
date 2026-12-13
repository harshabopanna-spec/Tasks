import { Suspense } from "react";
import { ContextFilter } from "@/components/context-filter";
import { EmptyState } from "@/components/empty-state";
import { Loading, PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import { contextFromParam, listProjects, listTasks } from "@/lib/tasks";

export const metadata = { title: "Inbox · Tasks" };

type SearchParams = PageProps<"/inbox">["searchParams"];

export default function InboxPage({ searchParams }: PageProps<"/inbox">) {
  return (
    <>
      <PageHeader title="Inbox" />
      <Suspense fallback={<Loading />}>
        <InboxTasks searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function InboxTasks({ searchParams }: { searchParams: SearchParams }) {
  const filter = contextFromParam((await searchParams).context);
  const { db } = await requireUser();
  const [tasks, projects] = await Promise.all([
    listTasks(db, { kind: "inbox" }, { context: filter }),
    listProjects(db),
  ]);
  return (
    <>
      <ContextFilter path="/inbox" active={filter} />
      <QuickAdd defaults={{ context: filter }} projects={projects} />
      <TaskList
        tasks={tasks}
        projects={projects}
        today={todayIST()}
        empty={
          <EmptyState
            message="Inbox is empty."
            hint="Tasks with no project and no date land here — a place to jot things down and sort them later."
            filter={filter}
            path="/inbox"
          />
        }
      />
    </>
  );
}
