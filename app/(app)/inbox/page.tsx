import { Suspense } from "react";
import { Loading, PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import { listProjects, listTasks } from "@/lib/tasks";

export const metadata = { title: "Inbox · Tasks" };

export default function InboxPage() {
  return (
    <>
      <PageHeader title="Inbox" />
      <Suspense fallback={<Loading />}>
        <InboxTasks />
      </Suspense>
    </>
  );
}

async function InboxTasks() {
  const { db } = await requireUser();
  const [tasks, projects] = await Promise.all([
    listTasks(db, { kind: "inbox" }),
    listProjects(db),
  ]);
  return (
    <>
      <QuickAdd defaults={{}} projects={projects} />
      <TaskList
        tasks={tasks}
        projects={projects}
        today={todayIST()}
        empty="Inbox is empty. Tasks without a project or date land here."
      />
    </>
  );
}
