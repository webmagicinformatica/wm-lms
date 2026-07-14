"use client";

import { useRouter } from "next/navigation";
import { ReactNode, useState } from "react";

const TABS = [
  { key: "profile", label: "Profile" },
  { key: "security", label: "Password & Security" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function ProfileTabs({
  profile,
  security,
  initialTab,
}: {
  profile: ReactNode;
  security: ReactNode;
  initialTab: TabKey;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>(initialTab);

  function selectTab(next: TabKey) {
    setTab(next);
    router.replace(next === "security" ? "/student/profile?tab=security" : "/student/profile");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-1 border-b border-border">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => selectTab(key)}
            className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              tab === key
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={tab === "profile" ? "" : "hidden"}>{profile}</div>
      <div className={tab === "security" ? "" : "hidden"}>{security}</div>
    </div>
  );
}
