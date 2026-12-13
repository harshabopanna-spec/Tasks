export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  /** Small muted text beside the title, e.g. today's date. */
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4">
      <div className="flex min-w-0 items-baseline gap-3">
        <h1 className="truncate text-[28px] font-semibold tracking-tight">
          {title}
        </h1>
        {subtitle && <span className="text-sm text-muted">{subtitle}</span>}
      </div>
      {children}
    </div>
  );
}

export function Loading() {
  return <p className="text-sm text-muted">Loading…</p>;
}

/** A small heading above a group of tasks ("Overdue", "Today", a date). */
export function SectionHeading({
  children,
  tone = "muted",
}: {
  children: React.ReactNode;
  tone?: "muted" | "overdue";
}) {
  return (
    <h2
      className={`mb-1 px-2 text-[13px] font-semibold ${
        tone === "overdue" ? "text-overdue" : "text-muted"
      }`}
    >
      {children}
    </h2>
  );
}
