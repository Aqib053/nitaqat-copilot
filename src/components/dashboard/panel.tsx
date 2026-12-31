/** A titled form section: ruled header over the content. */
export function Panel({
  title,
  hint,
  action,
  flush,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  /** No padding, for tables that run to the edges. */
  flush?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-sm border bg-card">
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b bg-muted/60 px-4 py-2">
        <div>
          <h2 className="font-semibold text-primary">{title}</h2>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </header>
      <div className={flush ? "" : "p-4"}>{children}</div>
    </section>
  );
}
