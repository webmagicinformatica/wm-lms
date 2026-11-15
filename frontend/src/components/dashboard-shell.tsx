import { ResponsiveSidebar } from "@/components/responsive-sidebar";

/**
 * Two-pane shell for the student, instructor and admin areas. On desktop the
 * shell fills the viewport below the sticky site header (h-16 + 1px border)
 * and each pane scrolls on its own: the sidebar keeps its place while the
 * page content scrolls, and a long sidebar gets its own scrollbar. Below `lg`
 * it falls back to normal page scrolling with the collapsible menu bar.
 */
export function DashboardShell({
  label,
  sidebar,
  children,
}: {
  label: string;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-4rem-1px)] lg:flex-none lg:flex-row lg:overflow-hidden">
      <ResponsiveSidebar label={label}>{sidebar}</ResponsiveSidebar>
      <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">{children}</div>
    </div>
  );
}
