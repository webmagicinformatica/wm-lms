import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Certificate } from "@/lib/types";
import { DownloadIcon, ExternalLinkIcon, TrophyIcon } from "@/components/ui/icons";

export default async function MyCertificatesPage() {
  await requireRole("ADMIN", "STUDENT");

  const certificates = await apiFetch<Certificate[]>("/api/student/certificates");
  const issued = certificates.filter((c) => c.status === "ISSUED");

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-xl font-semibold">My Certificates</h1>
        <p className="text-sm text-muted">
          Awarded automatically once you complete every lesson in a course, or every course in a program.
        </p>
      </div>

      {issued.length === 0 ? (
        <p className="text-sm text-muted">
          No certificates yet.{" "}
          <Link href="/student/my-courses" className="text-accent underline hover:text-accent-hover">
            Keep learning
          </Link>{" "}
          to earn your first one.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {issued.map((certificate) => (
            <li
              key={certificate.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="w-fit rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
                    {certificate.kind === "COURSE" ? "Course" : "Program"}
                  </span>
                  <h2 className="truncate text-base font-semibold">{certificate.title}</h2>
                  <p className="text-xs text-muted">
                    Issued {new Date(certificate.issued_at).toLocaleDateString()} · No. {certificate.certificate_number}
                  </p>
                </div>
                <TrophyIcon className="h-8 w-8 shrink-0 text-accent" />
              </div>

              <div className="mt-auto flex items-center gap-3 text-sm">
                <a
                  href={certificate.download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 font-medium text-accent-foreground hover:bg-accent-hover"
                >
                  <DownloadIcon className="h-4 w-4" />
                  Download PDF
                </a>
                <Link
                  href={`/certificates/verify/${certificate.certificate_number}`}
                  target="_blank"
                  className="flex items-center gap-1.5 text-muted hover:text-foreground"
                >
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                  Verify
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
