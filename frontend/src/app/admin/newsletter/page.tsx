import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { NewsletterSubscriber } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";

export default async function AdminNewsletterPage() {
  await requireRole("ADMIN");
  const subscribers = await apiFetch<NewsletterSubscriber[]>("/api/admin/newsletter/subscribers");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">Newsletter Subscribers</h1>

      <StatTile label="Total subscribers" value={String(subscribers.length)} />

      {subscribers.length === 0 ? (
        <p className="text-sm text-muted">No subscribers yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2">Email</th>
              <th className="py-2">Subscribed</th>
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
    </main>
  );
}
