import Link from "next/link";
import { contextLabel, type Context } from "@/lib/tasks/types";

/**
 * A calm message for an empty list. When a context filter is on, says so
 * and offers a way back to all tasks — an empty filtered view shouldn't
 * look like the tasks have vanished.
 */
export function EmptyState({
  message,
  hint,
  filter,
  path,
}: {
  message: string;
  hint?: string;
  filter: Context | null;
  /** The unfiltered view, for the "Show all" link. */
  path: string;
}) {
  return (
    <div className="px-2 py-6 text-sm">
      {filter ? (
        <p className="text-muted">
          No {contextLabel(filter)} tasks here.{" "}
          <Link
            href={path}
            scroll={false}
            className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
          >
            Show all contexts
          </Link>
        </p>
      ) : (
        <>
          <p className="font-medium text-ink">{message}</p>
          {hint && <p className="mt-1 text-muted">{hint}</p>}
        </>
      )}
    </div>
  );
}
