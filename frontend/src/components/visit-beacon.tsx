"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const SKIP = /^\/(admin|instructor)(\/|$)/;

/** Counts a page view for the daily report on every navigation (no cookies;
 * see app/api/visit/route.ts). Staff pages aren't counted. */
export function VisitBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || SKIP.test(pathname)) return;
    const payload = JSON.stringify({ path: pathname, referrer: document.referrer });
    try {
      if (!navigator.sendBeacon?.("/api/visit", new Blob([payload], { type: "application/json" }))) {
        void fetch("/api/visit", { method: "POST", body: payload, keepalive: true, headers: { "Content-Type": "application/json" } });
      }
    } catch {
      /* ignore */
    }
  }, [pathname]);
  return null;
}
