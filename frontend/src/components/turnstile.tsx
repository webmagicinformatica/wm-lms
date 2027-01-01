"use client";

import { useEffect, useRef, useState } from "react";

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
  const [failed, setFailed] = useState(false);
  const [dark, setDark] = useState<boolean | null>(null);

  // Follow the site's light/dark switch: the widget is drawn again in the new theme.
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.dataset.theme === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || dark === null) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile || widgetId.current) return;
        widgetId.current = window.turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          theme: dark ? "dark" : "light",
          // "flexible" needs at least 300px; very small phones get the square compact widget.
          size: box.current.clientWidth < 300 ? "compact" : "flexible",
          "response-field-name": "captcha_token",
          "error-callback": () => setFailed(true),
          callback: () => setFailed(false),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action, dark]);

  useEffect(() => {
    if (resetKey !== undefined && widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <div className="flex flex-col gap-2">
      <div ref={box} className="min-h-[65px] w-full max-w-sm" />
      {failed && (
        <p className="text-sm text-muted">
          The &quot;not a robot&quot; check couldn&apos;t load. Turn off ad or tracker blockers for this site and reload,
          or email us at{" "}
          <a href="mailto:info@webmagicinformatica.com" className="text-accent underline">
            info@webmagicinformatica.com
          </a>
          .
        </p>
      )}
    </div>
  );
}
