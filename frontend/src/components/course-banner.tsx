import Image from "next/image";

const GRADIENTS = [
  "from-indigo-500 to-violet-600",
  "from-sky-500 to-blue-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-blue-600",
  "from-fuchsia-500 to-purple-600",
  "from-lime-500 to-emerald-600",
];

function pickGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
}

/** `seed` (title/id) picks a gradient from a fixed palette so a grid of
 * fallback banners doesn't render as one flat, identical block of color --
 * same seed always gets the same gradient. The dot-grid texture gives the
 * placeholder some visual texture without needing a real thumbnail. */
export function CourseBanner({
  thumbnailUrl,
  className,
  seed = "",
  sizes = "(min-width: 1024px) 25vw, 50vw",
  alt = "",
}: {
  thumbnailUrl: string | null;
  className: string;
  seed?: string;
  sizes?: string;
  /** Describe the cover (usually the course/path title) for screen readers and search. */
  alt?: string;
}) {
  // The outer div keeps the caller's className completely untouched (it may
  // already set `position` -- e.g. `absolute inset-0` -- and adding our own
  // `relative` to that same element would silently win the cascade and
  // break the caller's positioning). Our own styling lives on a nested
  // wrapper instead, so it never fights the caller for `position`.
  if (thumbnailUrl) {
    return (
      <div className={className}>
        <div className="relative h-full w-full overflow-hidden">
          <Image src={thumbnailUrl} alt={alt} fill sizes={sizes} className="object-cover" />
        </div>
      </div>
    );
  }
  return (
    <div className={className}>
      <div className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${pickGradient(seed)}`}>
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />
      </div>
    </div>
  );
}
