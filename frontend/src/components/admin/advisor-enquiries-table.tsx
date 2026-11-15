"use client";

import { useState, useTransition } from "react";

import { useToast } from "@/components/ui/toast";
import { updateAdvisorEnquiryStatusAction } from "@/app/admin/advisor/enquiries/actions";
import { AdvisorEnquiry, AdvisorEnquiryStatus } from "@/lib/types";

const STATUS_OPTIONS: AdvisorEnquiryStatus[] = ["PENDING", "CONTACTED", "CLOSED"];

// Pins timeZone explicitly to avoid a server/client hydration mismatch --
// see quiz-player.tsx's formatAttemptDate for the full explanation.
function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

export function AdvisorEnquiriesTable({ enquiries }: { enquiries: AdvisorEnquiry[] }) {
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState(enquiries);
  const toast = useToast();

  function handleStatusChange(id: string, status: AdvisorEnquiryStatus) {
    const previous = rows.find((r) => r.id === id)?.status;
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    startTransition(async () => {
      const result = await updateAdvisorEnquiryStatusAction(id, status);
      const label = status.charAt(0) + status.slice(1).toLowerCase();
      if (!toast.fromResult(result, `Enquiry marked ${label}.`) && previous) {
        // Roll back the optimistic update so the select shows the real status.
        setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: previous } : r)));
      }
    });
  }

  if (rows.length === 0) {
    return <p className="text-sm text-muted">No enquiries yet.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface text-xs uppercase text-muted">
          <tr>
            <th className="px-4 py-2.5">Name</th>
            <th className="px-4 py-2.5">Contact</th>
            <th className="px-4 py-2.5">Slot</th>
            <th className="px-4 py-2.5">Meet</th>
            <th className="px-4 py-2.5">Message</th>
            <th className="px-4 py-2.5">Booked</th>
            <th className="px-4 py-2.5">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((enquiry) => (
            <tr key={enquiry.id}>
              <td className="px-4 py-3 font-medium text-foreground">{enquiry.name}</td>
              <td className="px-4 py-3 text-muted">
                <div>{enquiry.email}</div>
                <div>{enquiry.phone}</div>
              </td>
              <td className="px-4 py-3 text-muted">
                {enquiry.slot_starts_at ? formatDate(enquiry.slot_starts_at) : "—"}
              </td>
              <td className="px-4 py-3">
                {enquiry.meet_link ? (
                  <a
                    href={enquiry.meet_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-accent hover:underline"
                  >
                    Join
                  </a>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="max-w-xs px-4 py-3 text-muted">{enquiry.message ?? "—"}</td>
              <td className="px-4 py-3 text-muted">{formatDate(enquiry.created_at)}</td>
              <td className="px-4 py-3">
                <select
                  value={enquiry.status}
                  disabled={isPending}
                  onChange={(e) => handleStatusChange(enquiry.id, e.target.value as AdvisorEnquiryStatus)}
                  className="rounded-md border border-border bg-surface px-2 py-1.5 text-sm disabled:opacity-50"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0) + status.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
