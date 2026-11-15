/**
 * Standard admin page frame: consistent padding (p-4 on phones, p-8 from
 * `sm`), an optional tab bar, a title row with description + actions slot,
 * and the page body.
 *
 * width="full" spans the content column (tables, dashboards);
 * width="form" caps the title and body at max-w-3xl so single-record edit
 * forms line up at the same comfortable reading width everywhere.
 */
export function AdminPage({
  title,
  description,
  actions,
  tabs,
  width = "full",
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Rendered above the title, full width (e.g. an <AdminPageTabs />). */
  tabs?: React.ReactNode;
  width?: "full" | "form";
  children: React.ReactNode;
}) {
  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
      {tabs}
      <div className={`flex w-full min-w-0 flex-col gap-6 ${width === "form" ? "max-w-3xl" : ""}`}>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
            {description && <div className="text-sm text-muted">{description}</div>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
        {children}
      </div>
    </main>
  );
}
