import { Tool, ToolIconTone } from "@/lib/types";

// UI-03: logos that only read on one theme are flipped on the other. The
// backend measures every logo once (app/services/icon_tone.py), so this needs
// no list of brands. invert + hue-rotate(180deg) flips lightness and keeps the
// hue: a black mark becomes white (the brand's own light variant), a pale
// yellow one becomes a deep gold. Logos marked "ok" or not measured yet are
// left exactly as they are.
const FLIP_IN_DARK = "dark:invert dark:hue-rotate-180";
const FLIP_IN_LIGHT = "invert hue-rotate-180 dark:invert-0 dark:hue-rotate-0";
const FLIP_ALWAYS = "invert hue-rotate-180";

/** Classes for a tool logo `<img>`. `surface` is what the logo sits on:
 * `theme` (the card colour, white or navy by theme) or `white` (a tile that
 * stays white in both themes). */
export function toolIconToneClass(
  tone: ToolIconTone | null | undefined,
  surface: "theme" | "white" = "theme",
): string {
  if (surface === "white") return tone === "light" ? FLIP_ALWAYS : "";
  if (tone === "dark") return FLIP_IN_DARK;
  if (tone === "light") return FLIP_IN_LIGHT;
  return "";
}

/** Single icon avatar for a Tool/Cert -- falls back to an initial-letter
 * circle when icon_url hasn't been resolved yet (see admin Tools page). */
export function ToolAvatar({ tool, size = 24 }: { tool: Tool; size?: number }) {
  const initial = tool.name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      title={tool.name}
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface"
      style={{ width: size, height: size }}
    >
      {tool.icon_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tool.icon_url}
          alt={tool.name}
          data-icon-tone={tool.icon_tone ?? undefined}
          className={`h-full w-full object-contain p-0.5 ${toolIconToneClass(tool.icon_tone)}`}
        />
      ) : (
        <span className="text-[10px] font-semibold text-muted">{initial}</span>
      )}
    </span>
  );
}
