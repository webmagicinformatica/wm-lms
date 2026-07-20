import { CategoryBadge } from "@/components/ui/category-badge";
import { TagChips } from "@/components/ui/tag-chips";
import { ToolAvatar } from "@/components/ui/tool-icon";
import { DemoRegistrationCard } from "@/components/classroom-detail/demo-registration-card";
import { TalkToAdvisorButton } from "@/components/talk-to-advisor-card";
import {
  StarIcon,
  ClockIcon,
  CalendarIcon,
  LayersIcon,
  BroadcastIcon,
  ShieldCheckIcon,
} from "@/components/ui/icons";
import { ClassroomCatalogDetail, Event } from "@/lib/types";

function MetaChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white/90 ring-1 ring-white/15">
      <span className="text-white/70">{icon}</span>
      {children}
    </span>
  );
}

function KeyDetail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-1 items-center gap-3 px-4 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
        {icon}
      </span>
      <div className="flex flex-col">
        <span className="text-xs text-white/70">{label}</span>
        <span className="text-sm font-semibold">{value}</span>
      </div>
    </div>
  );
}

export function ClassroomHero({
  classroom,
  demoEvent,
}: {
  classroom: ClassroomCatalogDetail;
  demoEvent: Event | null;
}) {
  const scheduledBatches = classroom.batches.filter((b) => b.status === "SCHEDULED");
  const nextBatch = scheduledBatches[0];
  const format = nextBatch ? `Live, ${nextBatch.delivery_mode === "ONLINE" ? "Online" : "In-person"}, Interactive` : null;

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-cyan-600 via-teal-600 to-emerald-600">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 right-1/4 h-72 w-72 rounded-full bg-black/10 blur-3xl"
      />
      <div className="relative mx-auto grid w-full max-w-7xl gap-8 px-6 py-10 text-white sm:py-12 lg:grid-cols-[1fr_400px] lg:items-center lg:gap-10">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              <LayersIcon className="h-3.5 w-3.5" />
              Classroom
            </span>
            <CategoryBadge category={classroom.category} variant="on-color" />
          </div>

          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{classroom.title}</h1>

          {classroom.description && (
            <div
              className="prose prose-invert line-clamp-2 max-w-3xl text-base text-white/85 sm:text-lg"
              dangerouslySetInnerHTML={{ __html: classroom.description }}
            />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {classroom.rating != null && (
              <MetaChip icon={<StarIcon className="h-4 w-4" />}>
                {classroom.rating}
                {classroom.rating_count != null && ` (${classroom.rating_count.toLocaleString()})`}
              </MetaChip>
            )}
            {classroom.certificate_enabled && (
              <MetaChip icon={<ShieldCheckIcon className="h-4 w-4" />}>Certificate of completion</MetaChip>
            )}
          </div>

          {(nextBatch || classroom.duration_text) && (
            <div className="flex flex-col divide-y divide-white/15 overflow-hidden rounded-xl border border-white/15 bg-white/5 sm:flex-row sm:divide-x sm:divide-y-0">
              {nextBatch && (
                <KeyDetail
                  icon={<CalendarIcon className="h-4 w-4" />}
                  label="Next batch starts"
                  value={new Date(nextBatch.start_date).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                />
              )}
              {classroom.duration_text && (
                <KeyDetail icon={<ClockIcon className="h-4 w-4" />} label="Duration" value={classroom.duration_text} />
              )}
              {format && <KeyDetail icon={<BroadcastIcon className="h-4 w-4" />} label="Format" value={format} />}
            </div>
          )}

          {(classroom.hero_stats.length > 0 || classroom.tools.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/15 pt-5">
              {classroom.hero_stats.map((stat, i) => (
                <div key={i} className="flex flex-col">
                  <span className="text-3xl font-bold tracking-tight">{stat.value}</span>
                  <span className="text-sm text-white/70">{stat.label}</span>
                </div>
              ))}
              {classroom.tools.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl font-bold tracking-tight">{classroom.tools.length}+</span>
                    <div className="flex -space-x-2">
                      {classroom.tools.slice(0, 6).map((tool) => (
                        <div key={tool.id} className="rounded-full ring-2 ring-teal-600">
                          <ToolAvatar tool={tool} size={22} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <span className="text-sm text-white/70">Tools &amp; Services taught</span>
                </div>
              )}
            </div>
          )}

          <TalkToAdvisorButton variant="onGradient" />

          <TagChips tags={classroom.tags} variant="on-color" />
        </div>

        <DemoRegistrationCard
          classroomId={classroom.id}
          demoEvent={demoEvent}
          brochureFileUrl={classroom.brochure_file_url}
          brochureFileName={classroom.brochure_file_name}
          leadForm={classroom.lead_form}
        />
      </div>
    </div>
  );
}
