"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  window.localStorage.setItem("theme", theme);
}

// The theme lives on <html data-theme> (set before paint by the root
// layout's script), so read it from there and re-render when it changes.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function currentTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

export function ThemeToggle() {
  // null on the server and during hydration, so the placeholder matches.
  const theme = useSyncExternalStore<Theme | null>(subscribe, currentTheme, () => null);

  if (!theme) {
    return (
      <button
        aria-label="Toggle theme"
        className="h-8 w-8 rounded-md border border-border"
      />
    );
  }

  const next: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      aria-label={`Switch to ${next} mode`}
      onClick={() => {
        applyTheme(next);
      }}
      className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted transition-colors hover:text-foreground"
    >
      {theme === "dark" ? (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M20.742 13.045a8.088 8.088 0 0 1-2.077.273c-4.464 0-8.083-3.62-8.083-8.083 0-.72.096-1.417.273-2.077a.75.75 0 0 0-.926-.926 9.583 9.583 0 1 0 11.739 11.739.75.75 0 0 0-.926-.926Z" />
        </svg>
      )}
    </button>
  );
}
