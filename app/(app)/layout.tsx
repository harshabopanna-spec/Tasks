import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { requireUser } from "@/lib/auth";
import { listProjects } from "@/lib/tasks";
import { KeyboardShortcuts } from "@/components/keyboard-shortcuts";
import { ToastProvider } from "@/components/toast";
import { NavLink } from "./nav-link";
import { NewProjectForm } from "./new-project-form";
import { SidebarFilter } from "./sidebar-filter";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <KeyboardShortcuts />
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="flex flex-col border-b border-line bg-sidebar px-4 py-5 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-b-0 md:border-r md:py-7">
          <p className="px-2.5 pb-4 text-[15px] font-semibold tracking-tight">
            Tasks
          </p>
          <nav className="flex flex-col gap-0.5 text-sm">
            <NavLink href="/inbox">Inbox</NavLink>
            <NavLink href="/today">Today</NavLink>
            <NavLink href="/upcoming">Upcoming</NavLink>
          </nav>
          <Suspense>
            <SidebarFilter />
          </Suspense>

          <h2 className="mt-7 mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
            Projects
          </h2>
          <Suspense fallback={<p className="px-2.5 text-sm text-muted">…</p>}>
            <ProjectLinks />
          </Suspense>
          <NewProjectForm />

          <form action={signOut} className="mt-8 md:mt-auto md:pt-8">
            <button
              type="submit"
              className="px-2.5 py-1.5 text-xs text-muted transition-colors hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-8 md:px-10 md:py-12">
          <div className="mx-auto max-w-2xl">{children}</div>
        </main>
      </div>
    </ToastProvider>
  );
}

// Project dots cycle through the palette's three strong colours.
const DOT_COLORS = ["bg-sienna", "bg-accent", "bg-ink"];

async function ProjectLinks() {
  const { db } = await requireUser();
  const projects = await listProjects(db);
  return (
    <nav className="flex flex-col gap-0.5 text-sm">
      {projects.map((p, i) => (
        <NavLink key={p.id} href={`/projects/${p.id}`}>
          <span
            aria-hidden
            className={`h-2 w-2 shrink-0 rounded-full ${DOT_COLORS[i % DOT_COLORS.length]}`}
          />
          <span className="truncate">{p.name}</span>
        </NavLink>
      ))}
    </nav>
  );
}
