import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Certificate } from "@/lib/types";
import { DownloadIcon, ExternalLinkIcon, TrophyIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedInButtons, SHARE_NUDGE } from "@/components/certificate/linkedin-buttons";
import { getSiteUrl } from "@/lib/site-url";
import { YouTubePrompt } from "@/components/youtube-prompt";
import { HubTabs, LEARNING_TABS } from "@/components/student/hub-tabs";

export default async function MyCertificatesPage() {
  await requireRole("ADMIN", "STUDENT");

  const certificates = await apiFetch<Certificate[]>("/api/student/certificates");
  const issued = certificates.filter((c) => c.status === "ISSUED");
  const origin = getSiteUrl();

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={LEARNING_TABS} label="My learning" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Certificates</h1>
        <p className="mt-1 text-sm text-muted">
          Awarded automatically once you complete every lesson in a course, or every course in a program.
          {issued.length > 0 && <> {SHARE_NUDGE}</>}
        </p>
        {issued.length > 0 && (
          <div className="mt-3">
            <YouTubePrompt from="certificate" text="Keep the momentum: free weekly videos on YouTube." />
          </div>
        )}
      </div>

      {issued.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon />}
          title="No certificates yet"
          action={{ href: "/student/my-courses", label: "Keep learning" }}
        >
          Complete every lesson in a course to earn your first certificate.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {issued.map((certificate) => (
            <li
              key={certificate.id}
              className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="w-fit rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-foreground">
                    {certificate.kind === "COURSE" ? "Course" : "Program"}
                  </span>
                  <h2 className="text-base font-semibold leading-snug">{certificate.title}</h2>
                  <p className="text-xs text-muted">
                    Issued {new Date(certificate.issued_at).toLocaleDateString()} · No. {certificate.certificate_number}
                  </p>
                </div>
                <TrophyIcon className="h-8 w-8 shrink-0 text-accent" />
              </div>

              <LinkedInButtons origin={origin} certificate={certificate} size="sm" />

              <div className="mt-auto flex flex-wrap items-center gap-2 text-sm">
                <a
                  href={certificate.download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent px-4 font-semibold text-accent-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                >
                  <DownloadIcon className="h-4 w-4" />
                  Download PDF
                  <span className="sr-only">: {certificate.title} (opens in a new tab)</span>
                </a>
                <Link
                  href={`/certificates/verify/${certificate.certificate_number}`}
                  target="_blank"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                >
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                  Verify
                  <span className="sr-only">: {certificate.title} (opens in a new tab)</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
