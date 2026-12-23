import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { publicFetch } from "@/lib/public-fetch";

/**
 * Link preview for /premium (WhatsApp, LinkedIn, X...): same frame as the
 * course share images (dark navy, brand top-left, yellow badge, big title,
 * chips) with Premium's tools drawn on the right and the live prices.
 * The page's metadata points og:image here.
 */

export const alt = "Premium on WebMagic Informatica";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#0b1020";
const ACCENT = "#fbbf24";
const CARD = "rgba(30,38,60,0.92)";
const LINE = "1.5px solid rgba(255,255,255,0.10)";

type PremiumPrices = { monthly_price: string; yearly_price: string; autopay_available?: boolean };

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        display: "flex",
        background: CARD,
        border: LINE,
        borderRadius: 20,
        boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
        padding: "18px 22px",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export default async function Image() {
  const fontDir = join(process.cwd(), "public/fonts/og");
  const [bold, medium, prices] = await Promise.all([
    readFile(join(fontDir, "Geist-Bold.ttf")),
    readFile(join(fontDir, "Geist-Medium.ttf")),
    publicFetch<PremiumPrices>("/api/premium").catch(() => null),
  ]);
  const inr = (v: string | undefined, fallback: string) =>
    v && Number(v) > 0 ? `₹${Math.round(Number(v)).toLocaleString("en-IN")}` : fallback;
  const monthly = inr(prices?.monthly_price, "₹499");
  const yearly = inr(prices?.yearly_price, "₹2,999");
  const chips = ["Job matches", "AI CV & cover letters", "Mock interviews", "Certification mock tests"];

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BG, fontFamily: "Geist", position: "relative" }}>
        {/* Glow behind the cards */}
        <div
          style={{
            display: "flex",
            position: "absolute",
            right: -80,
            top: -40,
            width: 720,
            height: 720,
            borderRadius: 720,
            backgroundImage: "radial-gradient(circle, rgba(251,191,36,0.22), rgba(11,16,32,0) 65%)",
          }}
        />

        {/* Product cards on the right */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, position: "absolute", right: 56, top: 96, width: 430 }}>
          <Card style={{ alignItems: "center", gap: 18 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 72,
                height: 72,
                borderRadius: 72,
                border: "7px solid #22c55e",
                fontSize: 24,
                fontWeight: 700,
                color: "#ffffff",
              }}
            >
              92%
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: "#ffffff" }}>DevOps Engineer</span>
              <span style={{ fontSize: 17, fontWeight: 500, color: "#94a3b8" }}>Bengaluru · matches your skills</span>
            </div>
          </Card>
          <div style={{ display: "flex", gap: 16 }}>
            <Card style={{ flexDirection: "column", gap: 6, width: 207 }}>
              <span style={{ fontSize: 16, fontWeight: 500, color: "#94a3b8" }}>CV ATS score</span>
              <span style={{ fontSize: 40, fontWeight: 700, color: ACCENT }}>86</span>
              <div style={{ display: "flex", height: 8, borderRadius: 8, background: "rgba(255,255,255,0.12)" }}>
                <div style={{ display: "flex", width: "86%", height: 8, borderRadius: 8, background: ACCENT }} />
              </div>
            </Card>
            <Card style={{ flexDirection: "column", gap: 6, width: 207 }}>
              <span style={{ fontSize: 16, fontWeight: 500, color: "#94a3b8" }}>Mock interview</span>
              <span style={{ fontSize: 40, fontWeight: 700, color: "#ffffff" }}>
                8<span style={{ fontSize: 24, color: "#94a3b8" }}>/10</span>
              </span>
              <span style={{ fontSize: 15, fontWeight: 500, color: "#22c55e" }}>Ready for the real one</span>
            </Card>
          </div>
          <Card style={{ alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 16, fontWeight: 500, color: "#94a3b8" }}>AWS · Azure · Kubernetes · Terraform</span>
              <span style={{ fontSize: 22, fontWeight: 700, color: "#ffffff" }}>Certification mock tests</span>
            </div>
            <span
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#0b1020",
                background: "#22c55e",
                borderRadius: 999,
                padding: "6px 14px",
              }}
            >
              Passed
            </span>
          </Card>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 660,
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
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex" }}>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: "#0b1020",
                  background: ACCENT,
                  borderRadius: 999,
                  padding: "8px 18px",
                  letterSpacing: 1.5,
                }}
              >
                PREMIUM CAREER
              </span>
            </div>
            <div style={{ display: "flex", fontSize: 54, fontWeight: 700, color: "#ffffff", lineHeight: 1.08, letterSpacing: -1.5 }}>
              Turn your learning into a job offer
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {chips.map((chip) => (
                <span
                  key={chip}
                  style={{
                    fontSize: 18,
                    fontWeight: 500,
                    color: "#cbd5e1",
                    border: "1.5px solid rgba(255,255,255,0.18)",
                    borderRadius: 999,
                    padding: "6px 14px",
                  }}
                >
                  {chip}
                </span>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4 }}>
              <span style={{ fontSize: 34, fontWeight: 700, color: ACCENT }}>{monthly}</span>
              <span style={{ fontSize: 20, fontWeight: 500, color: "#94a3b8" }}>
                {prices?.autopay_available === false ? "/ 30 days" : "/ month"}
              </span>
              <span style={{ fontSize: 20, fontWeight: 500, color: "#64748b", margin: "0 6px" }}>·</span>
              <span style={{ fontSize: 34, fontWeight: 700, color: "#ffffff" }}>{yearly}</span>
              <span style={{ fontSize: 20, fontWeight: 500, color: "#94a3b8" }}>/ year</span>
            </div>
          </div>

          <span style={{ fontSize: 20, fontWeight: 500, color: "#64748b" }}>webmagicinformatica.com/premium</span>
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
