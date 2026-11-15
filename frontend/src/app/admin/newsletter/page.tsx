import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { NewsletterSubscriber, Paginated } from "@/lib/types";
import { buildQuery, parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { DownloadIcon } from "@/components/ui/icons";
import { StatTile } from "@/components/admin/stat-tile";

export default async function AdminNewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const q = params.q?.trim() || undefined;
  const { page, pageSize } = parsePageParams(params);
  const { items: subscribers, total } = await apiFetch<Paginated<NewsletterSubscriber>>(
    `/api/admin/newsletter/subscribers${buildQuery({ q, page, page_size: pageSize })}`,
  );
  const urlState = { q, page_size: pageSize === 25 ? undefined : String(pageSize) };

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-semibold">Newsletter Subscribers</h1>
        <a
          href={`/admin/newsletter/export${buildQuery({ q })}`}
          download
          className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:bg-surface"
        >
          <DownloadIcon className="h-4 w-4" />
          Download CSV
        </a>
      </div>

      <StatTile label={q ? "Matching subscribers" : "Total subscribers"} value={String(total)} />

      <form className="flex flex-wrap gap-3" method="get">
        {urlState.page_size && <input type="hidden" name="page_size" value={urlState.page_size} />}
        <input
          name="q"
          type="search"
          defaultValue={q ?? ""}
          aria-label="Search subscribers by email"
          placeholder="Search by email"
          className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm sm:max-w-sm"
        />
        <button type="submit" className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface">
          Search
        </button>
      </form>

      {subscribers.length === 0 ? (
        <p className="text-sm text-muted">{q ? "No subscribers match that search." : "No subscribers yet."}</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="py-2">Email</th>
              <th scope="col" className="py-2">Subscribed</th>
            </tr>
          </thead>
          <tbody>
            {subscribers.map((subscriber) => (
              <tr key={subscriber.id} className="border-b border-border">
                <td className="py-2">{subscriber.email}</td>
                <td className="py-2 text-muted">
                  {new Date(subscriber.subscribed_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/newsletter" searchParams={urlState} />
    </main>
  );
}
