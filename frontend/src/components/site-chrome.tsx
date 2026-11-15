"use client";

import { usePathname } from "next/navigation";

/** Lesson, lab and quiz pages are a focused study screen with their own slim
 * StudyBar, so the site-wide header and footer are left out there. */
const STUDY_ROUTE = /^\/courses\/[^/]+\/(lessons|labs|quizzes)\//;

export function isStudyRoute(pathname: string | null) {
  return pathname !== null && STUDY_ROUTE.test(pathname);
}

/** Renders the (server-rendered) site header or footer everywhere except on
 * study routes. */
export function HideOnStudyRoutes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return isStudyRoute(pathname) ? null : <>{children}</>;
}
