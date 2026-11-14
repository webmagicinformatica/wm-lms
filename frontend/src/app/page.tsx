import Image from "next/image";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { findStaticImage } from "@/lib/static-image";
import {
  ClassroomCatalogItem,
  CourseCatalogItem,
  CourseCatalogListResponse,
  Event,
  LearningPathCatalogItem,
  StudentEnrollment,
} from "@/lib/types";
import { ExploreTile } from "@/components/explore-tile";
import {
  BeakerIcon,
  BriefcaseIcon,
  BroadcastIcon,
  CloudIcon,
  InfinityIcon,
  LayersIcon,
  PlayCircleIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { ReviewStack } from "@/components/reviews/review-stack";
import { TalkToAdvisorButton } from "@/components/talk-to-advisor-card";
import { UpcomingEventsPanel } from "@/components/events/upcoming-events-panel";
import { ALUMNI_COMPANY_LOGOS, AlumniLogoSlot } from "@/components/ui/company-logos";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";
import { getOptionalSession } from "@/lib/dal";

const FEATURE_ROW = [
  { icon: <BroadcastIcon />, label: "Live Classes" },
  { icon: <UsersIcon />, label: "Small Batches" },
  { icon: <BeakerIcon />, label: "Hands-on Labs" },
  { icon: <TrophyIcon />, label: "Career Support" },
];

// Shown while live training is switched off (Admin > Site features).
const ONLINE_FEATURE_ROW = [
  { icon: <PlayCircleIcon />, label: "Self-paced Video" },
  { icon: <BeakerIcon />, label: "Hands-on Labs" },
  { icon: <InfinityIcon />, label: "Lifetime Access" },
  { icon: <TrophyIcon />, label: "Certificates" },
];

const ONLINE_WHY_US_FIRST = {
  icon: <PlayCircleIcon className="h-6 w-6" />,
  title: "Learn at Your Pace",
  description: "Watch, pause and revisit lessons anytime",
};

const HOW_IT_WORKS = [
  { title: "Sign up free", text: "Create your free account in under a minute." },
  { title: "Learn and practise", text: "Watch short video lessons and try everything in hands-on labs." },
  { title: "Earn your certificate", text: "Finish the course and quizzes to get a certificate of completion." },
];

const WHY_US = [
  { icon: <BroadcastIcon className="h-6 w-6" />, title: "Live & Interactive", description: "Learn from industry experts in real-time" },
  { icon: <BeakerIcon className="h-6 w-6" />, title: "Hands-on Labs", description: "Practice in real environments" },
  { icon: <LayersIcon className="h-6 w-6" />, title: "Real-world Projects", description: "Build portfolio-worthy skills" },
  { icon: <BriefcaseIcon className="h-6 w-6" />, title: "Career Guidance", description: "Resume, LinkedIn, interview prep" },
  { icon: <UsersIcon className="h-6 w-6" />, title: "Community Access", description: "Join a growing learner community" },
];

const HOME_TRACK_SLUGS: {
  slug: string;
  badge: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  tools: string[];
}[] = [
  {
    slug: "cloud",
    badge: "CLOUD",
    title: "Master Cloud Technologies",
    description: "AWS, Azure, GCP, architecture, security, databases and more.",
    icon: <CloudIcon className="h-14 w-14" />,
    tools: ["aws", "azure", "gcp"],
  },
  {
    slug: "devops",
    badge: "DEVOPS",
    title: "Automate Everything",
    description: "CI/CD, Docker, Kubernetes, Terraform, Ansible and more.",
    icon: <InfinityIcon className="h-14 w-14" />,
    tools: ["docker", "kubernetes", "terraform", "ansible", "git"],
  },
  {
    slug: "ai",
    badge: "AI",
    title: "Build Intelligent Solutions",
    description: "New courses launching soon.",
    icon: <SparkleIcon className="h-14 w-14" />,
    tools: ["openai", "anthropic", "langchain", "huggingface"],
  },
];

// Cycled per-card (classrooms/courses have no dedicated icon field),
// unrelated to HOME_TRACK_SLUGS' cloud/devops/ai icons above -- just visual
// variety, and distinct sets so the two sections don't look identical.
const CLASSROOM_TILE_ICONS = [BroadcastIcon, UsersIcon, TrophyIcon, LayersIcon];
const COURSE_TILE_ICONS = [BeakerIcon, SparkleIcon, LayersIcon, BroadcastIcon];

function cycledIcon(icons: typeof CLASSROOM_TILE_ICONS, index: number, className: string) {
  const Icon = icons[index % icons.length];
  return <Icon className={className} />;
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
        {icon}
      </span>
      <div className="flex flex-col leading-tight">
        <span className="text-lg font-bold text-foreground">{value}</span>
        <span className="text-xs text-muted">{label}</span>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const features = await getSiteFeatures();
  const live = features.live_training_enabled;
  const featureRow = live ? FEATURE_ROW : ONLINE_FEATURE_ROW;
  const whyUs = live ? WHY_US : [ONLINE_WHY_US_FIRST, ...WHY_US.slice(1)];
  const session = await getOptionalSession();
  const isStudent = session?.role === "STUDENT";
  const [learningPaths, events, curatedCourses, classrooms, latestCourses, enrollments] = await Promise.all([
    apiFetch<LearningPathCatalogItem[]>("/api/catalog/learning-paths"),
    live ? apiFetch<Event[]>("/api/events") : Promise.resolve([] as Event[]),
    apiFetch<CourseCatalogItem[]>("/api/catalog/featured-courses"),
    live
      ? apiFetch<ClassroomCatalogItem[]>("/api/catalog/classrooms")
      : Promise.resolve([] as ClassroomCatalogItem[]),
    apiFetch<CourseCatalogListResponse>("/api/catalog/courses?page=1&page_size=12").catch(
      () => ({ items: [] as CourseCatalogItem[] }) as CourseCatalogListResponse,
    ),
    isStudent
      ? apiFetch<StudentEnrollment[]>("/api/student/enrollments").catch(() => [] as StudentEnrollment[])
      : Promise.resolve([] as StudentEnrollment[]),
  ]);

  // Featured: the admin-curated picks first (Admin > Homepage), topped up to
  // six with the newest published courses so the section is never sparse.
  const featuredCourses = [
    ...curatedCourses,
    ...latestCourses.items.filter((c) => !c.coming_soon && !curatedCourses.some((f) => f.id === c.id)),
  ].slice(0, 6);
  const isFreeCourse = (c: CourseCatalogItem) => effectivePrice(c.price, features) === 0;

  // Logged-in students: the course they're furthest into but haven't finished.
  const resumeEnrollment = enrollments
    .filter((e) => e.status === "ACTIVE" && e.progress.percent < 100)
    .sort((a, b) => b.progress.percent - a.progress.percent)[0];

  const homeTracks = HOME_TRACK_SLUGS.flatMap((t) => {
    const path = learningPaths.find((p) => p.slug === t.slug);
    return path ? [{ ...t, path }] : [];
  });
  const heroImage = findStaticImage("hero");

  return (
    <main className="flex-1 bg-background">
      {/* Hero -- full-bleed image behind the text + stats, fading out at the
          left/right edges so it never looks like a hard-cropped rectangle on
          wide screens. Image starts flush with the header (no gap) and its
          fade-out lands around the vertical middle of the stats card. */}
      <div className="relative overflow-hidden">
        {heroImage && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden"
            style={{
              height: "clamp(420px, 38vw, 640px)",
              maskImage:
                "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
            }}
          >
            <Image
              src={heroImage}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
              style={{ objectPosition: "65% 35%" }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-transparent sm:via-background/75" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          </div>
        )}

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-14">
          <div className="flex max-w-xl flex-col gap-5">
            <span className="flex w-fit items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground">
              <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                {live ? "● LIVE" : features.all_courses_free ? "FREE" : "ONLINE"}
              </span>
              {live ? (
                <>Instructor-Led &middot; Interactive &middot; Hands-on</>
              ) : (
                <>Self-paced &middot; Online &middot; Hands-on</>
              )}
            </span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              Learn <span className="text-accent">Cloud</span>. Master <span className="text-accent">DevOps</span>.
              Build with <span className="text-accent">AI</span>.
            </h1>
            <p className="max-w-lg text-lg text-muted">
              {live
                ? "Live online training with real-world projects, industry experts, and career support to help you grow faster."
                : `Self-paced online courses with hands-on labs and real-world projects${
                    features.all_courses_free ? ", completely free" : ""
                  }. Learn anytime, from anywhere.`}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={session ? "/courses" : "/signup"}
                className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                {features.all_courses_free && !session ? "Start learning free" : "Explore Courses"} &rarr;
              </Link>
              {live ? (
                <TalkToAdvisorButton />
              ) : (
                <Link
                  href="/learning-paths"
                  className="rounded-md border border-border bg-surface/80 px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  Browse learning paths
                </Link>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-5 text-sm text-muted">
              {featureRow.map((f) => (
                <span key={f.label} className="flex items-center gap-2">
                  <span className="text-accent">{f.icon}</span>
                  {f.label}
                </span>
              ))}
            </div>
          </div>

          {!heroImage && (
            <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border pb-3 text-sm font-medium text-muted">
                <CloudIcon className="h-4 w-4 text-accent" />
                Modern Cloud Architecture
              </div>
              <div className="flex flex-col items-center gap-6 py-10">
                <div className="grid grid-cols-3 gap-3 text-xs font-semibold">
                  <div className="rounded-lg border border-border bg-background px-4 py-3 text-center text-foreground">
                    VPC
                  </div>
                  <div className="rounded-lg border border-accent bg-accent/10 px-4 py-3 text-center text-accent">
                    Kubernetes
                  </div>
                  <div className="rounded-lg border border-border bg-background px-4 py-3 text-center text-foreground">
                    RDS
                  </div>
                </div>
                <div className="flex gap-4 text-xs font-bold uppercase tracking-wide text-muted">
                  <span>AWS</span>
                  <span>Azure</span>
                  <span>GCP</span>
                </div>
              </div>
            </div>
          )}

          {/* Stats bar -- real WebMagic Informatica numbers (webmagicinformatica.com, Jul 2026) */}
          <div className="pb-12 pt-24">
            <div className="grid grid-cols-2 gap-6 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:grid-cols-4">
              <Stat icon={<UsersIcon className="h-7 w-7" />} value="5,000+" label="Students Enrolled" />
              <Stat icon={<TrophyIcon className="h-7 w-7" />} value="2,000+" label="Certified Students" />
              <Stat icon={<LayersIcon className="h-7 w-7" />} value="8+" label="Years Teaching" />
              <Stat icon={<StarIcon className="h-7 w-7" />} value="4.8/5" label="230+ Google Reviews" />
            </div>
          </div>
        </div>
      </div>

      {/* All classrooms */}
      {classrooms.length > 0 && (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Explore Our Classrooms</h2>
              <p className="mt-1 text-sm text-muted">
                Bundled training programs run as live, scheduled batches
              </p>
            </div>
            <Link href="/classrooms" className="text-sm font-medium text-accent">
              View all classrooms &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {classrooms.map((classroom, index) => (
              <ExploreTile
                key={classroom.id}
                href={`/classrooms/${classroom.slug}`}
                icon={cycledIcon(CLASSROOM_TILE_ICONS, index, "h-14 w-14")}
                badge={classroom.category?.name ?? "Classroom"}
                title={classroom.title}
                description={classroom.description}
                ctaLabel="View Classroom"
                tools={[...classroom.tools, ...classroom.certs]}
              />
            ))}
          </div>
        </div>
      )}

      {/* Logged-in students: jump straight back into their current course. */}
      {resumeEnrollment && (
        <div className="mx-auto w-full max-w-7xl px-6 pt-8">
          <Link
            href={`/courses/${resumeEnrollment.course.slug}`}
            className="group flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-5 transition-colors hover:border-accent sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent">Continue learning</p>
              <p className="truncate text-lg font-semibold text-foreground">{resumeEnrollment.course.title}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 w-40 overflow-hidden rounded-full bg-background">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${resumeEnrollment.progress.percent}%` }}
                  />
                </div>
                <span className="text-xs text-muted">{Math.round(resumeEnrollment.progress.percent)}% complete</span>
              </div>
            </div>
            <span className="shrink-0 rounded-md bg-accent px-5 py-2.5 text-center text-sm font-semibold text-accent-foreground transition-colors group-hover:bg-accent-hover">
              Continue &rarr;
            </span>
          </Link>
        </div>
      )}

      {/* Featured courses (admin-curated, /admin/homepage, topped up to 6) */}
      {featuredCourses.length > 0 && (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Featured Courses</h2>
              <p className="mt-1 text-sm text-muted">Hand-picked courses to get you started</p>
            </div>
            <Link href="/courses" className="text-sm font-medium text-accent">
              View all courses &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course, index) => (
              <ExploreTile
                key={course.id}
                href={`/courses/${course.slug}`}
                icon={cycledIcon(COURSE_TILE_ICONS, index, "h-14 w-14")}
                badge={isFreeCourse(course) ? `Free · ${course.category?.name ?? "Course"}` : (course.category?.name ?? "Course")}
                title={course.title}
                description={course.description}
                meta={
                  course.lesson_count > 0
                    ? `${course.lesson_count} ${course.lesson_count === 1 ? "lesson" : "lessons"}`
                    : "Coming soon"
                }
                ctaLabel="View Course"
                tools={[...course.tools, ...course.certs]}
              />
            ))}
          </div>
        </div>
      )}

      {/* Learning tracks (real learning paths: cloud, devops, ai) */}
      {homeTracks.length > 0 && (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Explore Our Learning Tracks</h2>
              <p className="mt-1 text-sm text-muted">Curated programs designed for real-world impact</p>
            </div>
            <Link href="/learning-paths" className="text-sm font-medium text-accent">
              View all learning paths &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {homeTracks.map(({ badge, title, description, icon, tools, path }) => (
              <Link
                key={path.id}
                href={`/learning-paths/${path.slug}`}
                className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-accent/10 via-surface to-surface p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                <span className="pointer-events-none absolute -right-6 -top-6 flex h-28 w-28 items-center justify-center rounded-full bg-accent/10 text-accent/50 transition-transform group-hover:scale-110">
                  {icon}
                </span>
                <span className="relative w-fit rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-accent">
                  {badge}
                </span>
                <div className="relative flex flex-col gap-1.5">
                  <h3 className="text-xl font-bold leading-snug text-foreground group-hover:text-accent">
                    {title}
                  </h3>
                  <p className="text-sm text-muted">{description}</p>
                  <span className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">
                    {path.course_count > 0
                      ? `${path.course_count} ${path.course_count === 1 ? "course" : "courses"}`
                      : "Coming soon"}
                  </span>
                </div>
                <div className="relative mt-auto flex items-end justify-between gap-3">
                  <span className="text-sm font-medium text-accent">View Courses &rarr;</span>
                  {tools.length > 0 && (
                    <div className="flex items-center gap-2.5">
                      {tools.map((tool) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={tool}
                          src={`/marketing/logos/tools/${tool}.png`}
                          alt={tool.replace(/[-_]/g, " ")}
                          className="h-8 w-8 object-contain"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Self-paced mode: a 3-step "How it works" instead of the generic
          why-us list. */}
      {!live && (
        <div className="mx-auto w-full max-w-7xl px-6 py-10">
          <h2 className="text-center text-2xl font-bold text-foreground">How it works</h2>
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {HOW_IT_WORKS.map((step, i) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {i === 0 && !features.all_courses_free ? "Create your account and pick a course." : step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Why learners choose us (live-training mode) */}
      {live && (
      <div className="mx-auto w-full max-w-7xl px-6 py-10">
        <h2 className="text-center text-2xl font-bold text-foreground">Why Learners Choose Us</h2>
        <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {whyUs.map((item) => (
            <div key={item.title} className="flex flex-col items-center gap-2 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                {item.icon}
              </span>
              <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
              <p className="text-xs text-muted">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Live Google reviews (auto-rotating carousel) + upcoming live sessions (real data) */}
      <div className="mx-auto w-full max-w-7xl px-6 py-10">
        <div className={`grid grid-cols-1 items-stretch gap-6 ${events.length > 0 ? "lg:grid-cols-2" : ""}`}>
          <ReviewStack limit={3} minRating={4} className="h-full" />
          <UpcomingEventsPanel events={events} className="h-full" />
        </div>
      </div>

      {/* Final CTA */}
      <div className="border-t border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-4 px-6 py-16 text-center">
          <h2 className="text-2xl font-bold text-foreground">
            {session ? "Keep learning" : features.all_courses_free ? "Create your free account" : "Ready to start learning?"}
          </h2>
          <p className="max-w-xl text-muted">
            {live
              ? "Create a free account and enroll in a self-paced course in minutes, or join an upcoming live cohort."
              : "Create a free account and enroll in a self-paced course in minutes."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!session && (
              <Link
                href="/signup"
                className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Sign up free
              </Link>
            )}
            <Link
              href="/courses"
              className={
                session
                  ? "rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                  : "rounded-md border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background"
              }
            >
              Browse courses
            </Link>
            {live && (
              <Link
                href="/events"
                className="rounded-md border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background"
              >
                See upcoming events
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Alumni placements */}
      <div className="mx-auto w-full max-w-7xl px-6 py-14">
        <h2 className="text-center text-2xl font-bold text-foreground">Our Alumni Work At</h2>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
          {ALUMNI_COMPANY_LOGOS.map(({ name, Logo }) => (
            <AlumniLogoSlot key={name}>
              <Logo className="h-10 shrink-0" />
            </AlumniLogoSlot>
          ))}
        </div>
      </div>
    </main>
  );
}
