import Link from "next/link";

/**
 * Direct link to a published item's public page, shown next to it in admin
 * list views. Kept as a sibling of the row's edit-link (not nested inside
 * it) since anchors can't nest.
 */
export function LiveLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      target="_blank"
      className="shrink-0 rounded-md border border-border px-2 py-1 text-xs text-accent hover:bg-background"
    >
      View live ↗
    </Link>
  );
}
