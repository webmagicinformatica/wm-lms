"use client";

import { useSearchParams } from "next/navigation";
import { KeyboardEvent, ReactNode, useRef } from "react";

const TABS = [
  { key: "profile", label: "Profile" },
  { key: "career", label: "Career profile" },
  { key: "security", label: "Account & security" },
  { key: "notifications", label: "Notifications" },
] as const;

export type ProfileTabKey = (typeof TABS)[number]["key"];

function parseTab(value: string | null): ProfileTabKey {
  return TABS.some((t) => t.key === value) ? (value as ProfileTabKey) : "profile";
}

/** WAI-ARIA tabs for My Profile: arrow keys / Home / End move between tabs
 * (automatic activation), and the selected tab lives in ?tab= so it is
 * linkable and survives the redirect after a form submit. All panels stay
 * mounted, so unsaved edits in one tab survive switching to another. */
export function ProfileTabs({ panels }: { panels: Record<ProfileTabKey, ReactNode> }) {
  const searchParams = useSearchParams();
  const tab = parseTab(searchParams.get("tab"));
  const tabRefs = useRef<Partial<Record<ProfileTabKey, HTMLButtonElement | null>>>({});

  function selectTab(next: ProfileTabKey) {
    // history.replaceState integrates with the Next router (updates
    // useSearchParams) without a server round-trip. Dropping the other
    // params also clears a stale success/error banner's query string.
    window.history.replaceState(null, "", next === "profile" ? "/student/profile" : `/student/profile?tab=${next}`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    if (next === null) return;
    event.preventDefault();
    const key = TABS[next].key;
    selectTab(key);
    tabRefs.current[key]?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label="Profile sections"
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {TABS.map(({ key, label }, index) => {
          const selected = tab === key;
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[key] = el;
              }}
              id={`profile-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`profile-panel-${key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(key)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`-mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground ${
                selected ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      {TABS.map(({ key }) => (
        <div
          key={key}
          id={`profile-panel-${key}`}
          role="tabpanel"
          aria-labelledby={`profile-tab-${key}`}
          hidden={tab !== key}
        >
          {panels[key]}
        </div>
      ))}
    </div>
  );
}
