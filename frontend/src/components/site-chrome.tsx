"use client";

import { usePathname } from "next/navigation";

/** Lesson, lab and quiz pages are a focused study screen with their own slim
 * StudyBar, so the site-wide header and footer are left out there. */
const STUDY_ROUTE = /^\/(courses\/[^/]+\/(lessons|labs|quizzes)|mock-tests\/(attempt|check))\//;

export function isStudyRoute(pathname: string | null) {
  return pathname !== null && STUDY_ROUTE.test(pathname);
}

/** Renders the (server-rendered) site header or footer everywhere except on
 * study routes. */
export function HideOnStudyRoutes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return isStudyRoute(pathname) ? null : <>{children}</>;
}

/** Student, instructor and admin areas use DashboardShell, which fills the
 * viewport with independently scrolling panes -- no site footer there. */
const DASHBOARD_ROUTE = /^\/(student|instructor|admin)(\/|$)/;

export function HideOnDashboardRoutes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname !== null && (DASHBOARD_ROUTE.test(pathname) || isStudyRoute(pathname)) ? null : <>{children}</>;
}
