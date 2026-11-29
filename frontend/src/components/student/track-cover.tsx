import Image from "next/image";

import { KIND_META, type StudentTrack, type TrackCourse, type TrackKind } from "@/lib/student-tracks";
import { BriefcaseIcon, CheckCircleIcon, RouteIcon, ShieldCheckIcon } from "@/components/ui/icons";

/**
 * Track imagery shared by the Paths & tracks page and the dashboard:
 * - `TrackCover`: the track's own image; else a collage of its courses'
 *   images; else a generated gradient with the track's initials and kind icon.
 * - `CourseThumb`: a small course image for a track step.
 * Every image sits in a box with a fixed aspect ratio (no layout shift) and
 * loads lazily.
 */

/** Uploads live on the Azure blob host that next.config allows for
 * next/image. Anything else (older or hand-pasted URLs) loads as a plain
 * lazy <img>, so an unknown host never breaks the page. */
const OPTIMIZED_PREFIX = "https://webmagicprodobject.blob.core.windows.net/lms-files/";

function Picture({ src, sizes, className = "" }: { src: string; sizes: string; className?: string }) {
  const cls = `object-cover ${className}`;
  if (src.startsWith(OPTIMIZED_PREFIX)) {
    return <Image src={src} alt="" fill sizes={sizes} className={cls} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full ${cls}`} />
  );
}

export const KIND_ICON: Record<TrackKind, typeof RouteIcon> = {
  career_track: BriefcaseIcon,
  learning_path: RouteIcon,
  certification: ShieldCheckIcon,
};

/** Rich, kind-coloured gradients; the seed picks one so neighbours differ. */
const KIND_GRADIENTS: Record<TrackKind, string[]> = {
  career_track: [
    "from-violet-600 via-purple-600 to-fuchsia-500",
    "from-indigo-600 via-violet-600 to-purple-500",
    "from-fuchsia-600 via-purple-600 to-indigo-600",
  ],
  learning_path: [
    "from-sky-500 via-blue-600 to-indigo-600",
    "from-cyan-500 via-sky-600 to-blue-700",
    "from-blue-600 via-sky-500 to-cyan-400",
  ],
  certification: [
    "from-emerald-500 via-teal-600 to-cyan-700",
    "from-teal-500 via-emerald-600 to-green-700",
    "from-green-500 via-emerald-600 to-teal-700",
  ],
};

const COURSE_GRADIENTS = [
  "from-indigo-500 to-violet-600",
  "from-sky-500 to-blue-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-blue-600",
  "from-fuchsia-500 to-purple-600",
  "from-lime-500 to-emerald-600",
];

function hash(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h;
}

export function initials(title: string) {
  const words = title
    .replace(/[^\p{L}\p{N}\s+#.-]/gu, " ")
    .split(/[\s-]+/)
    .filter((w) => w && !/^(and|of|the|to|for|with|&)$/i.test(w));
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** Distinct course images of a track, in step order. */
function courseImages(track: StudentTrack) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of track.courses) {
    if (c.thumbnail_url && !seen.has(c.thumbnail_url)) {
      seen.add(c.thumbnail_url);
      out.push(c.thumbnail_url);
    }
  }
  return out;
}

const ZOOM = "motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]";

/** The cover's `sizes` with every width halved, for collage tiles that are
 * half (or a third) of the cover wide, so each tile fetches a smaller file. */
export function halveSizes(sizes: string) {
  // Only the width at the end of each entry; media conditions stay as they are.
  return sizes
    .split(",")
    .map((part) => part.replace(/(\d+(?:\.\d+)?)(vw|px)\s*$/, (_, n: string, unit: string) => `${Math.ceil(Number(n) / 2)}${unit}`))
    .join(",");
}

function Collage({ images, sizes }: { images: string[]; sizes: string }) {
  const tile = "relative overflow-hidden bg-black/20";
  const tileSizes = halveSizes(sizes);
  if (images.length === 1) {
    return (
      <div className={`absolute inset-0 ${ZOOM}`}>
        <Picture src={images[0]} sizes={sizes} />
      </div>
    );
  }
  if (images.length === 2) {
    return (
      <div className={`absolute inset-0 grid grid-cols-2 gap-0.5 ${ZOOM}`}>
        {images.map((src) => (
          <div key={src} className={tile}>
            <Picture src={src} sizes={tileSizes} />
          </div>
        ))}
      </div>
    );
  }
  if (images.length === 3) {
    return (
      <div className={`absolute inset-0 grid grid-cols-3 grid-rows-2 gap-0.5 ${ZOOM}`}>
        <div className={`${tile} col-span-2 row-span-2`}>
          <Picture src={images[0]} sizes={sizes} />
        </div>
        {images.slice(1).map((src) => (
          <div key={src} className={tile}>
            <Picture src={src} sizes={tileSizes} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={`absolute inset-0 grid grid-cols-2 grid-rows-2 gap-0.5 ${ZOOM}`}>
      {images.slice(0, 4).map((src) => (
        <div key={src} className={tile}>
          <Picture src={src} sizes={tileSizes} />
        </div>
      ))}
    </div>
  );
}

function GeneratedCover({ track, compact, bare }: { track: StudentTrack; compact: boolean; bare: boolean }) {
  const palette = KIND_GRADIENTS[track.kind];
  const Icon = KIND_ICON[track.kind];
  return (
    <div className={`absolute inset-0 overflow-hidden bg-gradient-to-br ${palette[hash(track.slug) % palette.length]} ${ZOOM}`}>
      {/* soft light from the top left and a fine grid, for depth */}
      <div className="absolute -left-1/4 -top-1/2 h-[140%] w-3/4 rounded-full bg-white/20 blur-3xl" />
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.9) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage: "radial-gradient(ellipse at 70% 60%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 70% 60%, black 20%, transparent 75%)",
        }}
      />
      <Icon
        className={`absolute -bottom-6 -right-4 rotate-[-12deg] text-white/15 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:rotate-[-4deg] ${
          compact ? "h-28 w-28" : "h-40 w-40"
        }`}
      />
      {!bare && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span
          className={`flex items-center justify-center rounded-2xl border border-white/30 bg-white/15 font-bold tracking-tight text-white shadow-lg shadow-black/10 backdrop-blur-sm ${
            compact ? "h-14 w-14 text-xl" : "h-16 w-16 text-2xl sm:h-20 sm:w-20 sm:text-3xl"
          }`}
        >
            {initials(track.title)}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Cover for a track card. Fills its parent (give the parent `relative` and a
 * fixed aspect ratio). Shows the kind badge top left and an optional label
 * top right; `children` render over the bottom of the cover. `bare` drops
 * the initials tile and the badges, for purely decorative stacks of covers.
 */
export function TrackCover({
  track,
  sizes,
  corner,
  compact = false,
  bare = false,
  children,
}: {
  track: StudentTrack;
  sizes: string;
  corner?: React.ReactNode;
  compact?: boolean;
  bare?: boolean;
  children?: React.ReactNode;
}) {
  const meta = KIND_META[track.kind];
  const Icon = KIND_ICON[track.kind];
  const images = track.thumbnail_url ? [] : courseImages(track);
  const hasImage = Boolean(track.thumbnail_url) || images.length > 0;
  return (
    <div className="absolute inset-0 overflow-hidden bg-border">
      {track.thumbnail_url ? (
        <Picture src={track.thumbnail_url} sizes={sizes} className={ZOOM} />
      ) : images.length > 0 ? (
        <Collage images={images} sizes={sizes} />
      ) : (
        <GeneratedCover track={track} compact={compact} bare={bare} />
      )}
      {/* scrims keep the badges and overlays legible on any image */}
      {!bare && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent" />
      )}
      {(children || hasImage) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
      )}
      {!bare && (
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-md">
            <Icon className="h-3.5 w-3.5" />
            {meta.label}
          </span>
          {corner && (
            <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              {corner}
            </span>
          )}
        </div>
      )}
      {children && <div className="absolute inset-x-3 bottom-3">{children}</div>}
    </div>
  );
}

/** Small course image for a track step, with the step number or a tick. */
export function CourseThumb({
  course,
  index,
  className = "h-10 w-16",
}: {
  course: TrackCourse;
  index?: number;
  className?: string;
}) {
  const done = course.state === "done";
  const active = course.state === "in_progress" || course.state === "enrolled";
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-lg bg-border ring-1 ring-black/5 dark:ring-white/10 ${className}`}>
      {course.thumbnail_url ? (
        <Picture src={course.thumbnail_url} sizes="96px" />
      ) : (
        <span
          className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br text-xs font-bold text-white ${
            COURSE_GRADIENTS[hash(course.course_id) % COURSE_GRADIENTS.length]
          }`}
        >
          {initials(course.title)}
        </span>
      )}
      {done && <span className="absolute inset-0 bg-black/35" />}
      {index !== undefined && (
        <span
          className={`absolute bottom-0.5 left-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold shadow-sm ${
            done
              ? "bg-emerald-500 text-white"
              : active
                ? "bg-accent text-accent-foreground"
                : "bg-white/90 text-slate-900 dark:bg-slate-900/85 dark:text-white"
          }`}
        >
          {done ? <CheckCircleIcon className="h-3.5 w-3.5" /> : index + 1}
        </span>
      )}
    </span>
  );
}

/** A row of overlapping course images ("+N" when there are more). */
export function CourseStack({ courses, max = 4 }: { courses: TrackCourse[]; max?: number }) {
  const shown = courses.slice(0, max);
  const extra = courses.length - shown.length;
  return (
    <span className="flex items-center" aria-hidden="true">
      {shown.map((c, i) => (
        <CourseThumb
          key={c.course_id}
          course={c}
          className={`h-8 w-11 rounded-md border-2 border-surface ring-0 ${i > 0 ? "-ml-3" : ""}`}
        />
      ))}
      {extra > 0 && (
        <span className="-ml-3 flex h-8 min-w-11 items-center justify-center rounded-md border-2 border-surface bg-background px-1.5 text-[11px] font-semibold text-foreground">
          +{extra}
        </span>
      )}
    </span>
  );
}
