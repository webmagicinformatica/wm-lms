import { RegisterForm } from "@/components/events/register-form";
import { BrochureDownloadModal } from "@/components/classroom-detail/brochure-download-modal";
import { BroadcastIcon, CalendarIcon, DownloadIcon } from "@/components/ui/icons";
import { Event, LeadFormPublic } from "@/lib/types";

function formatDDMMYYYY(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

const downloadButtonClass =
  "group relative flex w-full items-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-accent via-amber-500 to-orange-500 px-4 py-3 text-left text-sm font-semibold text-accent-foreground shadow-lg shadow-accent/30 transition-all after:absolute after:inset-0 after:-translate-x-full after:bg-gradient-to-r after:from-transparent after:via-white/40 after:to-transparent after:transition-transform after:duration-700 after:content-[''] hover:-translate-y-0.5 hover:shadow-xl hover:shadow-accent/40 hover:after:translate-x-full active:translate-y-0";

const downloadIconBadgeClass =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/25 text-accent-foreground transition-transform group-hover:scale-110";

export function DemoRegistrationCard({
  classroomId,
  demoEvent,
  brochureFileUrl,
  brochureFileName,
  leadForm,
}: {
  classroomId: string;
  demoEvent: Event | null;
  brochureFileUrl: string | null;
  brochureFileName: string | null;
  leadForm: LeadFormPublic | null;
}) {
  if (!demoEvent && !brochureFileUrl) return null;

  return (
    <aside className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <BroadcastIcon className="h-5 w-5 text-accent" />
        Demo Registration
      </h2>

      {demoEvent && (
        <>
          <div className="flex items-center gap-2.5 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <CalendarIcon className="h-4 w-4" />
            </span>
            <div className="flex flex-col">
              <span className="text-xs text-muted">Next demo starts</span>
              <span className="text-base font-bold tracking-tight text-foreground">
                {formatDDMMYYYY(demoEvent.starts_at)}
              </span>
            </div>
          </div>

          <RegisterForm eventId={demoEvent.id} />
        </>
      )}

      {brochureFileUrl && (
        <div className="flex flex-col gap-2 border-t border-border pt-5">
          {leadForm ? (
            <BrochureDownloadModal
              classroomId={classroomId}
              leadForm={leadForm}
              fileUrl={brochureFileUrl}
              fileName={brochureFileName || "course-content.pdf"}
              buttonLabel="Download Course Content"
              buttonClassName={downloadButtonClass}
              buttonIcon={
                <span className={downloadIconBadgeClass}>
                  <DownloadIcon className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
                </span>
              }
            />
          ) : (
            <a
              href={brochureFileUrl}
              download={brochureFileName || "course-content.pdf"}
              target="_blank"
              rel="noopener noreferrer"
              className={downloadButtonClass}
            >
              <span className={downloadIconBadgeClass}>
                <DownloadIcon className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              </span>
              Download Course Content
            </a>
          )}
        </div>
      )}
    </aside>
  );
}
