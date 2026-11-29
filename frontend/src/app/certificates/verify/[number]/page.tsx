import type { Metadata } from "next";
import Link from "next/link";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { pageMetadata } from "@/lib/seo";
import { CertificateVerification } from "@/lib/types";
import { ChevronRightIcon, CheckCircleIcon, DownloadIcon, XCircleIcon } from "@/components/ui/icons";

async function load(number: string) {
  return apiFetchOrNotFound<CertificateVerification>(
    `/api/certificates/verify/${encodeURIComponent(number)}`,
  );
}

function issuedOn(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// This is the page LinkedIn shares link to, so it carries a rich preview
// (opengraph-image.tsx draws the certificate). Still kept out of search
// results: thousands of near-identical pages would dilute site quality.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ number: string }>;
}): Promise<Metadata> {
  const { number } = await params;
  const cert = await load(number);
  const meta = pageMetadata({
    title: `${cert.recipient_name} earned a certificate in ${cert.title}`,
    description: `Verified certificate from WebMagic Informatica, issued ${issuedOn(cert.issued_at)}. Start this course free with hands-on labs and quizzes.`,
    path: `/certificates/verify/${encodeURIComponent(number)}`,
    image: `/certificates/verify/${encodeURIComponent(number)}/opengraph-image`,
  });
  return { ...meta, robots: { index: false, follow: true } };
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const result = await load(number);
  const courseHref =
    result.slug && result.kind === "COURSE" ? `/courses/${result.slug}` : "/courses";

  return (
    <main className="flex flex-1 flex-col items-center gap-8 bg-background px-4 py-10 sm:py-14">
      <div
        className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${
          result.valid ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-red-500/10 text-red-600"
        }`}
      >
        {result.valid ? <CheckCircleIcon className="h-4 w-4" /> : <XCircleIcon className="h-4 w-4" />}
        {result.valid ? "Verified certificate" : "This certificate has been revoked"}
      </div>

      {/* The certificate itself */}
      <section className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-amber-300/40 bg-gradient-to-br from-[#0f172a] via-[#111a33] to-[#1e1b4b] p-1.5 shadow-xl">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-amber-300/30 px-6 py-10 text-center text-white sm:px-12 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">
            Certificate of completion
          </p>
          <p className="mt-2 text-sm text-white/70">This certifies that</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{result.recipient_name}</h1>
          <p className="text-sm text-white/70">
            has successfully completed the {result.kind === "COURSE" ? "course" : "program"}
          </p>
          <p className="max-w-xl text-xl font-semibold text-amber-300 sm:text-2xl">{result.title}</p>
          <div className="mt-6 grid w-full max-w-md grid-cols-2 gap-4 border-t border-white/15 pt-5 text-left text-xs sm:text-sm">
            <div>
              <p className="text-white/55">Issued</p>
              <p className="font-medium">{issuedOn(result.issued_at)}</p>
            </div>
            <div>
              <p className="text-white/55">Credential ID</p>
              <p className="break-all font-mono font-medium">{result.certificate_number}</p>
            </div>
          </div>
          <p className="mt-4 text-sm font-semibold tracking-wide text-white/80">WebMagic Informatica</p>
        </div>
      </section>

      {result.valid && (
        <a
          href={result.download_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-4 text-sm font-medium text-foreground hover:bg-surface"
        >
          <DownloadIcon className="h-4 w-4" />
          Download PDF
        </a>
      )}

      {/* Every share should bring a new learner */}
      <section className="flex w-full max-w-3xl flex-col items-center gap-4 rounded-2xl border border-accent/30 bg-accent/5 px-6 py-8 text-center">
        <h2 className="text-xl font-bold text-foreground sm:text-2xl">Want to learn this too?</h2>
        <p className="max-w-lg text-sm text-muted">
          {result.title} is free on WebMagic Informatica: self-paced lessons, hands-on labs and quizzes,
          with a certificate when you finish.
        </p>
        <Link
          href={courseHref}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-6 text-base font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          Take this course free
          <ChevronRightIcon className="h-4 w-4" />
        </Link>
      </section>
    </main>
  );
}
