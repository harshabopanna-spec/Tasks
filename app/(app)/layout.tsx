import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { requireUser } from "@/lib/auth";
import { listProjects } from "@/lib/tasks";
import { NavLink } from "./nav-link";
import { NewProjectForm } from "./new-project-form";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b border-stone-200 p-4 md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <nav className="flex flex-col gap-1 text-sm">
          <NavLink href="/inbox">Inbox</NavLink>
          <NavLink href="/today">Today</NavLink>
          <NavLink href="/upcoming">Upcoming</NavLink>
        </nav>

        <h2 className="mt-6 mb-1 px-2 text-xs font-medium uppercase tracking-wide text-stone-500">
          Projects
        </h2>
        <Suspense fallback={<p className="px-2 text-sm text-stone-400">…</p>}>
          <ProjectLinks />
        </Suspense>
        <NewProjectForm />

        <form action={signOut} className="mt-8">
          <button
            type="submit"
            className="px-2 text-xs text-stone-500 hover:text-stone-800"
          >
            Sign out
          </button>
        </form>
      </aside>

      <main className="flex-1 px-4 py-6 md:px-10">
        <div className="mx-auto max-w-2xl">{children}</div>
      </main>
    </div>
  );
}

async function ProjectLinks() {
  const { db } = await requireUser();
  const projects = await listProjects(db);
  return (
    <nav className="flex flex-col gap-1 text-sm">
      {projects.map((p) => (
        <NavLink key={p.id} href={`/projects/${p.id}`}>
          {p.name}
        </NavLink>
      ))}
    </nav>
  );
}
