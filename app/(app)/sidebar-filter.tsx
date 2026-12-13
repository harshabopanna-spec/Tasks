"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { contextFromParam } from "@/lib/tasks/validate";
import { contextLabel } from "@/lib/tasks/types";

/**
 * Shown in the sidebar while a context filter is on, so it's obvious why
 * some tasks are hidden. × turns the filter off for the current view.
 */
export function SidebarFilter() {
  const pathname = usePathname();
  const filter = contextFromParam(useSearchParams().get("context"));
  if (!filter) return null;

  return (
    <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-accent/40 bg-active py-1 pr-1 pl-2.5 text-sm">
      <span className="truncate">
        <span className="text-muted">Showing </span>
        <span className="font-medium">@{contextLabel(filter)}</span>
        <span className="text-muted"> only</span>
      </span>
      <Link
        href={pathname}
        scroll={false}
        aria-label={`Stop filtering by ${contextLabel(filter)}`}
        title="Show all contexts"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-paper hover:text-ink"
      >
        ×
      </Link>
    </div>
  );
}
