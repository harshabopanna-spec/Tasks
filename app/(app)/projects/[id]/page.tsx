import { notFound } from "next/navigation";
import { Suspense } from "react";
import { archiveProjectAction } from "@/app/(app)/actions";
import { ContextFilter } from "@/components/context-filter";
import { EmptyState } from "@/components/empty-state";
import { Loading, PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import {
  contextFromParam,
  getProject,
  listCompletedProjectTasks,
  listProjects,
  listTasks,
  ValidationError,
} from "@/lib/tasks";

type Props = PageProps<"/projects/[id]">;

export default function ProjectPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Project params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Project({ params, searchParams }: Props) {
  const { id } = await params;
  const filter = contextFromParam((await searchParams).context);
  const path = `/projects/${id}`;
  const { db } = await requireUser();

  let project;
  try {
    project = await getProject(db, id);
  } catch (e) {
    if (e instanceof ValidationError) notFound(); // malformed id in the URL
    throw e;
  }
  if (!project || project.archived) notFound();

  const today = todayIST();
  const [open, allDone, projects] = await Promise.all([
    listTasks(db, { kind: "project", projectId: id }, { context: filter }),
    listCompletedProjectTasks(db, id),
    listProjects(db),
  ]);
  const done = filter ? allDone.filter((t) => t.context === filter) : allDone;

  return (
    <>
      <PageHeader title={project.name}>
        <form action={archiveProjectAction.bind(null, id)}>
          <button
            type="submit"
            className="rounded-lg px-2.5 py-1.5 text-xs text-muted transition-colors hover:bg-active hover:text-ink"
          >
            Archive project
          </button>
        </form>
      </PageHeader>
      <ContextFilter path={path} active={filter} />
      <QuickAdd
        defaults={{ project_id: id, context: filter ?? project.context }}
        projects={projects}
      />
      <TaskList
        tasks={open}
        projects={projects}
        today={today}
        showProject={false}
        empty={
          <EmptyState
            message="No open tasks in this project."
            hint={
              done.length > 0
                ? "Everything here is done."
                : "Add the first one above."
            }
            filter={filter}
            path={path}
          />
        }
      />
      {done.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer px-2 text-[13px] font-semibold text-muted hover:text-ink">
            Completed ({done.length})
          </summary>
          <TaskList
            tasks={done}
            projects={projects}
            today={today}
            showProject={false}
          />
        </details>
      )}
    </>
  );
}
