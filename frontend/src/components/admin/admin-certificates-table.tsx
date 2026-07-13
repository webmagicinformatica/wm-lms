"use client";

import { useMemo, useState, useTransition } from "react";

import { deleteCertificateAction, setCertificateStatusAction } from "@/app/admin/certificates/actions";
import { CertificateAdmin, CertificateKind } from "@/lib/types";
import { DownloadIcon, ExternalLinkIcon, SearchIcon, TrashIcon } from "@/components/ui/icons";

const KIND_OPTIONS: CertificateKind[] = ["COURSE", "PROGRAM"];

export function AdminCertificatesTable({ certificates }: { certificates: CertificateAdmin[] }) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"" | CertificateKind>("");
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter((c) => {
      if (kind && c.kind !== kind) return false;
      if (q) {
        const haystack = [c.user_name, c.user_email, c.title, c.certificate_number].join(" ").toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [certificates, search, kind]);

  function toggleStatus(certificate: CertificateAdmin) {
    setPendingId(certificate.id);
    setError(null);
    startTransition(async () => {
      const result = await setCertificateStatusAction(
        certificate.id,
        certificate.status === "ISSUED" ? "REVOKED" : "ISSUED",
      );
      if (!result.ok) setError(result.error);
      setPendingId(null);
    });
  }

  function handleDelete(certificate: CertificateAdmin) {
    if (
      !window.confirm(
        `Permanently delete this certificate (${certificate.certificate_number})? Unlike revoking, this removes the record entirely — if the student still qualifies, a new certificate may be auto-issued the next time completion is checked. This cannot be undone.`,
      )
    )
      return;
    setPendingId(certificate.id);
    setError(null);
    startTransition(async () => {
      const result = await deleteCertificateAction(certificate.id);
      if (!result.ok) setError(result.error);
      setPendingId(null);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, title, certificate no…"
            className="w-full rounded-md border border-border bg-surface py-2 pl-8 pr-3 text-sm"
          />
        </div>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as CertificateKind | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          {KIND_OPTIONS.map((k) => (
            <option key={k} value={k}>
              {k === "COURSE" ? "Course" : "Program"}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">
          {filtered.length} of {certificates.length}
        </span>
      </div>

      {error && (
        <div className="rounded-md border border-red-300 bg-red-500/10 px-3 py-2 text-sm text-red-600">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-sm text-muted">No certificates match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="py-2 pl-3 pr-3">Student</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 pr-3">Certificate No.</th>
                <th className="py-2 pr-3">Issued</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((certificate) => (
                <tr key={certificate.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2 pl-3 pr-3">
                    <span className="block font-medium text-foreground">{certificate.user_name}</span>
                    <span className="block text-xs text-muted">{certificate.user_email}</span>
                  </td>
                  <td className="py-2 pr-3 text-muted">{certificate.kind === "COURSE" ? "Course" : "Program"}</td>
                  <td className="py-2 pr-3">{certificate.title}</td>
                  <td className="py-2 pr-3 font-mono text-xs">{certificate.certificate_number}</td>
                  <td className="py-2 pr-3 text-muted">
                    {new Date(certificate.issued_at).toLocaleDateString()}
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        certificate.status === "ISSUED"
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-red-500/10 text-red-700 dark:text-red-400"
                      }`}
                    >
                      {certificate.status}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex items-center gap-2">
                      <a
                        href={certificate.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Download PDF"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
                      >
                        <DownloadIcon className="h-4 w-4" />
                      </a>
                      <a
                        href={`/certificates/verify/${certificate.certificate_number}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Verify"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
                      >
                        <ExternalLinkIcon className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        disabled={isPending && pendingId === certificate.id}
                        onClick={() => toggleStatus(certificate)}
                        className="rounded-md border border-border px-2.5 py-1 text-xs hover:bg-background disabled:opacity-50"
                      >
                        {certificate.status === "ISSUED" ? "Revoke" : "Reinstate"}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete certificate"
                        disabled={isPending && pendingId === certificate.id}
                        onClick={() => handleDelete(certificate)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
