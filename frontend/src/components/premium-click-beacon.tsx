"use client";

import { useEffect } from "react";

/**
 * Get Premium click beacon (P6-03). One document-level listener, so every
 * Get Premium / Upgrade link on the site is covered without wiring each one:
 *
 * - any link to `/premium` (its `?from=` tag is the source; no tag = "other"),
 * - any element with `data-premium-click="<source>"` (the /premium page's own
 *   buttons, which don't navigate).
 *
 * Sends `{from, path}` to our own `/api/premium-click` (no third parties).
 * Never blocks or delays the click.
 */
export function PremiumClickBeacon() {
  useEffect(() => {
    function send(from: string) {
      const payload = JSON.stringify({ from, path: window.location.pathname });
      try {
        if (!navigator.sendBeacon?.("/api/premium-click", new Blob([payload], { type: "application/json" }))) {
          void fetch("/api/premium-click", {
            method: "POST",
            body: payload,
            keepalive: true,
            headers: { "Content-Type": "application/json" },
          });
        }
      } catch {
        /* ignore */
      }
    }

    function onClick(event: MouseEvent) {
      // Left click (or keyboard "click"), plus middle/ctrl-click opening a tab.
      if (event.button > 1) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const tagged = target.closest<HTMLElement>("[data-premium-click]");
      if (tagged) {
        if (tagged instanceof HTMLButtonElement && tagged.disabled) return;
        send(tagged.dataset.premiumClick || "other");
        return;
      }

      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      let url: URL;
      try {
        url = new URL(link.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin || url.pathname !== "/premium") return;
      send(url.searchParams.get("from") || "other");
    }

    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("auxclick", onClick, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("auxclick", onClick, { capture: true });
    };
  }, []);

  return null;
}
