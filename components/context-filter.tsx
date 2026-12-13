import Link from "next/link";
import { CONTEXTS, contextLabel, type Context } from "@/lib/tasks/types";
import { chip } from "./styles";

const activeChip =
  "rounded-full border border-accent bg-accent px-2.5 py-1 text-xs font-medium text-on-accent";

/** The link for a view with (or without) a context filter. */
export function withContext(path: string, context: Context | null): string {
  return context ? `${path}?context=${context}` : path;
}

/**
 * "All · Work · Personal · …" chips under a page title. The filter lives in
 * the URL (?context=work), so it survives reloads and can be bookmarked.
 */
export function ContextFilter({
  path,
  active,
}: {
  path: string;
  active: Context | null;
}) {
  const options: { value: Context | null; label: string }[] = [
    { value: null, label: "All" },
    ...CONTEXTS.map((c) => ({ value: c, label: contextLabel(c) })),
  ];
  return (
    <nav
      aria-label="Filter by context"
      className="-mt-3 mb-5 flex flex-wrap gap-1.5"
    >
      {options.map((o) => {
        const isActive = o.value === active;
        return (
          <Link
            key={o.label}
            href={withContext(path, o.value)}
            aria-current={isActive ? "true" : undefined}
            className={isActive ? activeChip : chip}
            scroll={false}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
