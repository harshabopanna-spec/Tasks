import { notFound } from "next/navigation";
import { Suspense } from "react";
import { archiveProjectAction } from "@/app/(app)/actions";
import { Loading, PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { requireUser } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import {
  getProject,
  listCompletedProjectTasks,
  listProjects,
  listTasks,
  ValidationError,
} from "@/lib/tasks";

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Project params={params} />
    </Suspense>
  );
}

async function Project({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
  const [open, done, projects] = await Promise.all([
    listTasks(db, { kind: "project", projectId: id }),
    listCompletedProjectTasks(db, id),
    listProjects(db),
  ]);

  return (
    <>
      <PageHeader title={project.name}>
        <form action={archiveProjectAction.bind(null, id)}>
          <button
            type="submit"
            className="rounded-lg px-2.5 py-1.5 text-xs text-muted hover:bg-active hover:text-ink"
          >
            Archive project
          </button>
        </form>
      </PageHeader>
      <QuickAdd
        defaults={{ project_id: id, context: project.context }}
        projects={projects}
      />
      <TaskList
        tasks={open}
        projects={projects}
        today={today}
        showProject={false}
        empty="No open tasks in this project."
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
