import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { apiFetch } from "@/lib/api-client";
import { CertificateVerification } from "@/lib/types";

/** Link preview for a shared certificate (LinkedIn, WhatsApp, X...): the
 * certificate itself, so a share shows the achievement at a glance. */

export const alt = "Certificate of completion from WebMagic Informatica";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#fbbf24";

function fit(text: string, big: number, small: number, limit: number) {
  return text.length > limit ? small : big;
}

export default async function Image({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const fontDir = join(process.cwd(), "public/fonts/og");
  const [bold, medium] = await Promise.all([
    readFile(join(fontDir, "Geist-Bold.ttf")),
    readFile(join(fontDir, "Geist-Medium.ttf")),
  ]);
  const cert = await apiFetch<CertificateVerification>(
    `/api/certificates/verify/${encodeURIComponent(number)}`,
  ).catch(() => null);

  const name = cert?.recipient_name ?? "WebMagic Informatica";
  const title = cert?.title ?? "Certificate of completion";
  const issued = cert
    ? new Date(cert.issued_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "";

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          padding: 28,
          fontFamily: "Geist",
          backgroundImage: "linear-gradient(135deg, #0f172a 0%, #111a33 55%, #1e1b4b 100%)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            border: `3px solid rgba(251,191,36,0.55)`,
            borderRadius: 22,
            padding: "44px 60px 38px",
            color: "#ffffff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2.2">
              <path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.1 8.02 4 4 0 0 0 7 18Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 24, fontWeight: 700 }}>WebMagic Informatica</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: GOLD, letterSpacing: 6 }}>
              CERTIFICATE OF COMPLETION
            </span>
            <span style={{ fontSize: 22, fontWeight: 500, color: "rgba(255,255,255,0.7)" }}>
              This certifies that
            </span>
            <span style={{ fontSize: fit(name, 64, 50, 26), fontWeight: 700, letterSpacing: -1 }}>{name}</span>
            <span style={{ fontSize: 22, fontWeight: 500, color: "rgba(255,255,255,0.7)" }}>
              has successfully completed
            </span>
            <span
              style={{
                display: "flex",
                textAlign: "center",
                maxWidth: 980,
                fontSize: fit(title, 40, 32, 48),
                fontWeight: 700,
                color: GOLD,
                lineHeight: 1.15,
              }}
            >
              {title}
            </span>
          </div>

          <div style={{ display: "flex", width: "100%", justifyContent: "space-between", fontSize: 18, fontWeight: 500, color: "rgba(255,255,255,0.6)" }}>
            <span>{issued ? `Issued ${issued}` : ""}</span>
            <span>Verify: webmagicinformatica.com · ID {cert?.certificate_number ?? ""}</span>
          </div>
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
