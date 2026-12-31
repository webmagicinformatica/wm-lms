"use client";

import { useEffect, useRef } from "react";

/** Cloudflare Turnstile ("I'm not a robot") widget for public forms (CF-01).
 *
 * Renders nothing when NEXT_PUBLIC_TURNSTILE_SITE_KEY isn't set, so the form
 * still works (the backend only checks tokens once its secret is set too).
 * The widget puts its token in a hidden `captcha_token` field inside the form.
 * Tokens work once: change `resetKey` (e.g. after a failed submit) to get a new one.
 */

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptPromise: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export function Turnstile({ resetKey, action }: { resetKey?: unknown; action?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile || widgetId.current) return;
        const dark = document.documentElement.dataset.theme === "dark";
        widgetId.current = window.turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          theme: dark ? "dark" : "light",
          // "flexible" needs at least 300px; very small phones get the square compact widget.
          size: box.current.clientWidth < 300 ? "compact" : "flexible",
          "response-field-name": "captcha_token",
        });
      })
      .catch(() => {
        /* blocked or offline: the server's message explains what to do */
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action]);

  useEffect(() => {
    if (resetKey !== undefined && widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="min-h-[65px] w-full max-w-sm" />;
}
