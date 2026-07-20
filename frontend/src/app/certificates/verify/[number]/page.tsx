import type { Metadata } from "next";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { CertificateVerification } from "@/lib/types";
import { CheckCircleIcon, DownloadIcon, TrophyIcon, XCircleIcon } from "@/components/ui/icons";

// Thin, per-certificate lookup pages -- no search intent for a random
// certificate number, and indexing thousands of near-identical pages would
// dilute overall site quality signals.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const result = await apiFetchOrNotFound<CertificateVerification>(
    `/api/certificates/verify/${encodeURIComponent(number)}`,
  );

  return (
    <main className="flex flex-1 items-center justify-center bg-background p-8">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-surface p-8 text-center">
        {result.valid ? (
          <CheckCircleIcon className="h-10 w-10 text-emerald-500" />
        ) : (
          <XCircleIcon className="h-10 w-10 text-red-500" />
        )}

        <h1 className="text-lg font-semibold">
          {result.valid ? "Certificate verified" : "Certificate revoked"}
        </h1>

        <div className="flex flex-col items-center gap-1 border-t border-border pt-4">
          <TrophyIcon className="h-6 w-6 text-accent" />
          <p className="text-sm text-muted">
            {result.kind === "COURSE" ? "Course" : "Program"} certificate awarded to
          </p>
          <p className="text-xl font-bold text-foreground">{result.recipient_name}</p>
          <p className="text-base text-foreground">for completing</p>
          <p className="text-lg font-semibold text-accent">{result.title}</p>
        </div>

        <p className="text-xs text-muted">
          Issued {new Date(result.issued_at).toLocaleDateString()} · Certificate No. {result.certificate_number}
        </p>

        {result.valid && (
          <a
            href={result.download_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
          >
            <DownloadIcon className="h-4 w-4" />
            Download PDF
          </a>
        )}
      </div>
    </main>
  );
}
