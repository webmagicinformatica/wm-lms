import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

/**
 * The link-preview card for learning paths and certification pages (WhatsApp,
 * LinkedIn, X, Slack...), in the same layout as the course card
 * (app/courses/[slug]/opengraph-image.tsx): brand, a label pill, the title
 * and a few facts on the left; the page's picture, whole and framed, on the right.
 */

export const OG_SIZE = { width: 1200, height: 630 };
const BG = "#0b1020";
const ACCENT = "#fbbf24";

async function toDataUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    // satori renders png/jpeg only; sniff the bytes (blob storage may say octet-stream).
    const type = buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
      ? "image/png"
      : buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
        ? "image/jpeg"
        : null;
    return type ? `data:${type};base64,${buf.toString("base64")}` : null;
  } catch {
    return null;
  }
}

function titleSize(title: string) {
  if (title.length > 60) return 44;
  if (title.length > 34) return 50;
  return 60;
}

export async function ogCard({
  label,
  title,
  facts,
  pictureUrl,
}: {
  label: string;
  title: string;
  facts: string[];
  pictureUrl?: string | null;
}) {
  const fontDir = join(process.cwd(), "public/fonts/og");
  const [bold, medium, picture] = await Promise.all([
    readFile(join(fontDir, "Geist-Bold.ttf")),
    readFile(join(fontDir, "Geist-Medium.ttf")),
    toDataUrl(pictureUrl),
  ]);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BG, fontFamily: "Geist", position: "relative" }}>
        {picture ? (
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
            {/* eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element */}
            <img src={picture} width={512} height={288} style={{ objectFit: "contain", width: 512, height: 288, background: BG }} />
          </div>
        ) : (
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
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2.2">
              <path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.1 8.02 4 4 0 0 0 7 18Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: "#ffffff", lineHeight: 1 }}>WebMagic</span>
              <span style={{ fontSize: 12, fontWeight: 500, color: "#94a3b8", letterSpacing: 4, marginTop: 4 }}>INFORMATICA</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "flex" }}>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: BG,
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
            <div style={{ display: "flex", fontSize: titleSize(title), fontWeight: 700, color: "#ffffff", lineHeight: 1.08, letterSpacing: -1.5 }}>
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
      ...OG_SIZE,
      fonts: [
        { name: "Geist", data: bold, weight: 700, style: "normal" },
        { name: "Geist", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
