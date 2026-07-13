"use client";

import { useRouter } from "next/navigation";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export function PageSizeSelect({
  pageSize,
  basePath,
  searchParams,
}: {
  pageSize: number;
  basePath: string;
  searchParams: Record<string, string | undefined>;
}) {
  const router = useRouter();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value) params.set(key, value);
    }
    params.set("page_size", e.target.value);
    params.set("page", "1");
    router.push(`${basePath}?${params.toString()}`);
  }

  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      Rows per page
      <select
        defaultValue={String(pageSize)}
        onChange={handleChange}
        className="rounded-md border border-border bg-surface px-2 py-1.5 text-sm text-foreground"
      >
        {PAGE_SIZE_OPTIONS.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>
    </label>
  );
}
