"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { setBlogBookmarkAction } from "@/app/blog/actions";
import { BookmarkIcon } from "@/components/ui/icons";

export function SaveButton({
  slug,
  initialSaved,
  isLoggedIn,
}: {
  slug: string;
  initialSaved: boolean;
  isLoggedIn: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function toggle() {
    if (!isLoggedIn) {
      router.push(`/login?next=/blog/${slug}`);
      return;
    }
    const next = !saved;
    setPending(true);
    setSaved(next);
    try {
      await setBlogBookmarkAction(slug, next);
    } catch {
      setSaved(!next);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={saved ? "Remove from saved articles" : "Save this article"}
      className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
        saved
          ? "border-accent/30 bg-accent/10 text-accent"
          : "border-border text-foreground hover:bg-surface"
      }`}
    >
      <BookmarkIcon className="h-4 w-4" filled={saved} />
      {saved ? "Saved" : "Save"}
    </button>
  );
}
