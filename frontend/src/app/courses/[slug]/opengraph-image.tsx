import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { apiFetch } from "@/lib/api-client";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";
import { CourseCatalogDetail } from "@/lib/types";

/**
 * The link-preview image for a course (WhatsApp, LinkedIn, X, Slack...),
 * generated per course: brand, category, title and course facts on the
 * left, the course's own picture shown whole in a frame on the right.
 * Covers may or may not carry their own title text, so the picture is never
 * used as a faded backdrop behind ours (its text would ghost through) and
 * never cropped (an edge icon or title would be cut off).
 *
 * The course page's generateMetadata points og:image and twitter:image here.
 */

export const alt = "Course on WebMagic Informatica";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#0b1020";
const ACCENT = "#fbbf24";

async function toDataUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    // satori renders png/jpeg only. Sniff the bytes rather than trusting the
    // content-type: blob storage often serves uploads as octet-stream.
    const type =
      buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
        ? "image/png"
        : buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
          ? "image/jpeg"
          : null;
    if (!type) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

function titleSize(title: string) {
  if (title.length > 60) return 44;
  if (title.length > 34) return 50;
  return 60;
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fontDir = join(process.cwd(), "public/fonts/og");
  const [bold, medium] = await Promise.all([
    readFile(join(fontDir, "Geist-Bold.ttf")),
    readFile(join(fontDir, "Geist-Medium.ttf")),
  ]);

  const [course, features] = await Promise.all([
    apiFetch<CourseCatalogDetail>(`/api/catalog/courses/${slug}`).catch(() => null),
    getSiteFeatures(),
  ]);
  const picture = await toDataUrl(course?.thumbnail_url ?? null);

  const title = course?.title ?? "WebMagic Informatica";
  const category = course?.category?.name ?? "Course";
  const free = course ? effectivePrice(course.price, features) === 0 : false;
  const label = course?.coming_soon ? `Coming soon · ${category}` : free ? `Free course · ${category}` : category;
  const lessons = course?.lesson_count ?? 0;
  const hours = Math.round((course?.total_duration_seconds ?? 0) / 3600);
  // Only say "video" when the course has video lessons (written-only courses
  // got "6 h of video" on their share image).
  const hasVideo = (course?.sections ?? []).some((s) => s.lessons.some((l) => l.type === "VIDEO"));
  const facts = [
    lessons > 0 ? `${lessons} ${lessons === 1 ? "lesson" : "lessons"}` : null,
    hours > 0 ? (hasVideo ? `${hours} h of video` : `${hours} h of reading`) : null,
    course && course.labs.length > 0 ? `${course.labs.length} hands-on lab${course.labs.length === 1 ? "" : "s"}` : null,
    "Certificate",
  ].filter(Boolean) as string[];

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BG, fontFamily: "Geist", position: "relative" }}>
        {/* Course picture, whole and framed, vertically centred on the right. */}
        {picture && (
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: 48,
              top: 166,
              width: 512,
              height: 288,
              borderRadius: 18,
              overflow: "hidden",
              border: "2px solid rgba(255,255,255,0.12)",
              boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
            }}
          >
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <img src={picture} width={512} height={288} style={{ objectFit: "contain", width: 512, height: 288, background: BG }} />
          </div>
        )}
        {!picture && (
          <div
            style={{
              display: "flex",
              position: "absolute",
              right: -120,
              top: -120,
              width: 700,
              height: 700,
              borderRadius: 700,
              backgroundImage: "radial-gradient(circle, rgba(251,191,36,0.25), rgba(11,16,32,0) 65%)",
            }}
          />
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: picture ? 610 : 1000,
            height: "100%",
            padding: "56px 40px 52px 64px",
          }}
        >
          {/* Brand */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2.2">
              <path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.1 8.02 4 4 0 0 0 7 18Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: "#ffffff", lineHeight: 1 }}>WebMagic</span>
              <span style={{ fontSize: 12, fontWeight: 500, color: "#94a3b8", letterSpacing: 4, marginTop: 4 }}>INFORMATICA</span>
            </div>
          </div>

          {/* Title block */}
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "flex" }}>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: "#0b1020",
                  background: ACCENT,
                  borderRadius: 999,
                  padding: "8px 18px",
                  textTransform: "uppercase",
                  letterSpacing: 1.5,
                }}
              >
                {label}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                fontSize: titleSize(title),
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.08,
                letterSpacing: -1.5,
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {facts.map((fact) => (
                <span
                  key={fact}
                  style={{
                    fontSize: 20,
                    fontWeight: 500,
                    color: "#cbd5e1",
                    border: "1.5px solid rgba(255,255,255,0.18)",
                    borderRadius: 999,
                    padding: "6px 16px",
                  }}
                >
                  {fact}
                </span>
              ))}
            </div>
          </div>

          <span style={{ fontSize: 20, fontWeight: 500, color: "#64748b" }}>webmagicinformatica.com</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: bold, weight: 700, style: "normal" },
        { name: "Geist", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
