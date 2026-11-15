"use client";

import { usePathname, useSearchParams } from "next/navigation";

/**
 * Hidden `return_to` field holding the page's current URL (minus any stale
 * `?error=`). Client-side because the course editor switches tabs with
 * history.replaceState, so the server-rendered URL can be out of date by the
 * time the form is submitted.
 */
export function CurrentUrlInput({ name = "return_to" }: { name?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  params.delete("error");
  const query = params.toString();
  return <input type="hidden" name={name} value={query ? `${pathname}?${query}` : pathname} />;
}
