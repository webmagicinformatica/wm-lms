import type { CSSProperties, ReactNode } from "react";

import { accentFor, type CvData, type CvTheme } from "@/lib/cv";

/**
 * A CV rendered in one of the builder's templates. Plain markup with inline
 * styles so it previews on /student/cv and prints (A4, via window.print)
 * identically. Always light "paper", independent of the site's dark mode.
 *
 * Print pagination: the print stylesheet in cv-maker.tsx uses PRINT_MARGINS
 * (no top margin on page 1 so header bands reach the edge). Entries avoid
 * splitting across pages (break-inside: avoid) and headings stay with the
 * entry that follows them.
 */

/** @page margins in mm used when printing (see cv-maker.tsx). */
export const PRINT_MARGINS = { top: 12, bottom: 14 };

const INK = "#0f172a";
const BODY = "#1e293b";
const MUTED = "#475569";
const FAINT = "#64748b";
const RULE = "#e2e8f0";

const SANS = "var(--font-geist-sans), Inter, 'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', Times, serif";
const BOOK = "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";

type Look = {
  font: string;
  headFont: string;
  size: number; // body pt
  lead: number;
  padX: number; // mm
  padTop: number; // mm
  gap: number; // pt between sections
};

const LOOKS: Record<CvTheme, Look> = {
  modern: { font: SANS, headFont: SANS, size: 9.5, lead: 1.45, padX: 16, padTop: 13, gap: 12 },
  classic: { font: SERIF, headFont: SERIF, size: 10, lead: 1.42, padX: 18, padTop: 15, gap: 12 },
  executive: { font: SANS, headFont: BOOK, size: 9.5, lead: 1.45, padX: 17, padTop: 15, gap: 13 },
  minimal: { font: SANS, headFont: SANS, size: 9.5, lead: 1.5, padX: 17, padTop: 17, gap: 15 },
  "two-column": { font: SANS, headFont: SANS, size: 9.25, lead: 1.42, padX: 14, padTop: 14, gap: 12 },
  compact: { font: SANS, headFont: SANS, size: 8.75, lead: 1.34, padX: 12, padTop: 10, gap: 8 },
};

/** "#rrggbb" + alpha (0-1) as "#rrggbbaa". */
function tint(hex: string, alpha: number) {
  return `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
}

function period(start: string, end: string) {
  return [start, end].filter((s) => s.trim()).join(" – ");
}

function shortUrl(url: string) {
  return url.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
}

const has = (s: string) => Boolean(s && s.trim());

type Ctx = { theme: CvTheme; accent: string; look: Look };

/* ---------- building blocks ---------- */

function Heading({ ctx, children }: { ctx: Ctx; children: ReactNode }) {
  const { theme, accent, look } = ctx;
  const keep: CSSProperties = { breakAfter: "avoid", pageBreakAfter: "avoid", marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 };
  switch (theme) {
    case "classic":
      return (
        <h2 style={{ ...keep, fontFamily: SERIF, fontSize: "10pt", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: accent, borderBottom: `0.75pt solid ${accent}`, paddingBottom: "2pt", marginBottom: "6pt" }}>
          {children}
        </h2>
      );
    case "executive":
      return (
        <h2 style={{ ...keep, display: "flex", alignItems: "center", gap: "8pt", fontFamily: look.headFont, fontSize: "12.5pt", fontWeight: 600, color: accent, marginBottom: "5pt" }}>
          <span>{children}</span>
          <span aria-hidden style={{ flex: 1, height: 0, borderTop: `0.75pt solid ${tint(accent, 0.35)}` }} />
        </h2>
      );
    case "minimal":
      return (
        <h2 style={{ ...keep, fontSize: "7.75pt", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: accent, paddingTop: "1.5pt" }}>
          {children}
        </h2>
      );
    case "two-column":
      return (
        <h2 style={{ ...keep, fontSize: "8.25pt", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: INK, marginBottom: "6pt" }}>
          <span style={{ borderBottom: `2pt solid ${accent}`, paddingBottom: "2pt", display: "inline-block" }}>{children}</span>
        </h2>
      );
    case "compact":
      return (
        <h2 style={{ ...keep, fontSize: "8.25pt", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: accent, background: tint(accent, 0.08), borderLeft: `2.5pt solid ${accent}`, padding: "1.5pt 6pt", marginBottom: "4pt" }}>
          {children}
        </h2>
      );
    default:
      return (
        <h2 style={{ ...keep, display: "flex", alignItems: "center", gap: "8pt", fontSize: "8.5pt", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: accent, marginBottom: "6pt" }}>
          <span>{children}</span>
          <span aria-hidden style={{ flex: 1, height: 0, borderTop: `0.75pt solid ${RULE}` }} />
        </h2>
      );
  }
}

function Section({ ctx, title, children }: { ctx: Ctx; title: string; children: ReactNode }) {
  if (ctx.theme === "minimal") {
    return (
      <section style={{ display: "grid", gridTemplateColumns: "31mm 1fr", columnGap: "6mm", marginTop: `${ctx.look.gap}pt` }}>
        <Heading ctx={ctx}>{title}</Heading>
        <div style={{ minWidth: 0 }}>{children}</div>
      </section>
    );
  }
  return (
    <section style={{ marginTop: `${ctx.look.gap}pt` }}>
      <Heading ctx={ctx}>{title}</Heading>
      {children}
    </section>
  );
}

function Bullets({ ctx, items }: { ctx: Ctx; items: string[] }) {
  const list = items.filter(has);
  if (!list.length) return null;
  const serif = ctx.theme === "classic" || ctx.theme === "executive";
  return (
    <ul style={{ listStyle: "none", margin: ctx.theme === "compact" ? "1.5pt 0 0" : "3pt 0 0", padding: 0 }}>
      {list.map((b, j) => (
        <li key={j} style={{ display: "flex", gap: "5pt", marginTop: ctx.theme === "compact" ? "0.5pt" : "1.5pt", breakInside: "avoid" }}>
          <span aria-hidden style={{ color: serif ? MUTED : ctx.accent, flexShrink: 0, lineHeight: "inherit" }}>
            {ctx.theme === "minimal" ? "–" : "•"}
          </span>
          <span style={{ minWidth: 0 }}>{b}</span>
        </li>
      ))}
    </ul>
  );
}

/** Title line: main text left, dates right. */
function Row({ left, right }: { left: ReactNode; right?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "10pt" }}>
      <div style={{ minWidth: 0 }}>{left}</div>
      {right && <div style={{ color: MUTED, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontSize: "0.92em" }}>{right}</div>}
    </div>
  );
}

function subStyle(ctx: Ctx): CSSProperties {
  switch (ctx.theme) {
    case "classic":
    case "executive":
      return { fontStyle: "italic", color: BODY };
    case "minimal":
      return { color: MUTED };
    default:
      return { color: ctx.accent, fontWeight: 600 };
  }
}

function Experience({ ctx, cv }: { ctx: Ctx; cv: CvData }) {
  const rows = cv.experience.filter((e) => has(e.title) || has(e.company));
  if (!rows.length) return null;
  const compact = ctx.theme === "compact";
  return (
    <Section ctx={ctx} title="Experience">
      {rows.map((e, i) => {
        const bullets = e.bullets.filter(has);
        // Short entries never split; long ones keep the header with their first bullets.
        const whole = bullets.length <= 5;
        const head = (
          <>
            {compact ? (
              <Row
                left={
                  <>
                    <strong style={{ color: INK }}>{e.title}</strong>
                    {has(e.company) && <span style={subStyle(ctx)}>{has(e.title) ? ", " : ""}{e.company}</span>}
                    {has(e.location) && <span style={{ color: FAINT }}> · {e.location}</span>}
                  </>
                }
                right={period(e.start, e.end)}
              />
            ) : (
              <>
                <Row left={<strong style={{ color: INK, fontSize: "1.04em" }}>{e.title || e.company}</strong>} right={period(e.start, e.end)} />
                {(has(e.company) && has(e.title)) || has(e.location) ? (
                  <div>
                    {has(e.title) && has(e.company) && <span style={subStyle(ctx)}>{e.company}</span>}
                    {has(e.location) && (
                      <span style={{ color: FAINT }}>
                        {has(e.title) && has(e.company) ? " · " : ""}
                        {e.location}
                      </span>
                    )}
                  </div>
                ) : null}
              </>
            )}
          </>
        );
        return (
          <div key={i} style={{ marginTop: i ? (compact ? "5pt" : "8pt") : 0, breakInside: whole ? "avoid" : "auto" }}>
            {whole ? (
              <>
                {head}
                <Bullets ctx={ctx} items={bullets} />
              </>
            ) : (
              <>
                <div style={{ breakInside: "avoid" }}>
                  {head}
                  <Bullets ctx={ctx} items={bullets.slice(0, 2)} />
                </div>
                <Bullets ctx={ctx} items={bullets.slice(2)} />
              </>
            )}
          </div>
        );
      })}
    </Section>
  );
}

function Projects({ ctx, cv }: { ctx: Ctx; cv: CvData }) {
  const rows = cv.projects.filter((p) => has(p.name) || has(p.description));
  if (!rows.length) return null;
  return (
    <Section ctx={ctx} title="Projects">
      {rows.map((p, i) => (
        <div key={i} style={{ marginTop: i ? "6pt" : 0, breakInside: "avoid" }}>
          <div>
            <strong style={{ color: INK }}>{p.name}</strong>
            {has(p.url) && <span style={{ color: FAINT, fontSize: "0.92em" }}>{has(p.name) ? "  ·  " : ""}{shortUrl(p.url)}</span>}
          </div>
          {has(p.description) && <div style={{ color: BODY, marginTop: "1pt" }}>{p.description}</div>}
        </div>
      ))}
    </Section>
  );
}

function Education({ ctx, cv, narrow = false }: { ctx: Ctx; cv: CvData; narrow?: boolean }) {
  const rows = cv.education.filter((e) => has(e.degree) || has(e.school));
  if (!rows.length) return null;
  return (
    <Section ctx={ctx} title="Education">
      {rows.map((e, i) => (
        <div key={i} style={{ marginTop: i ? "6pt" : 0, breakInside: "avoid" }}>
          {narrow ? (
            <>
              <strong style={{ color: INK, display: "block" }}>{e.degree || e.school}</strong>
              {has(e.degree) && has(e.school) && <div style={{ color: BODY }}>{e.school}</div>}
              {has(period(e.start, e.end)) && <div style={{ color: FAINT, fontSize: "0.92em" }}>{period(e.start, e.end)}</div>}
            </>
          ) : (
            <>
              <Row left={<strong style={{ color: INK }}>{e.degree || e.school}</strong>} right={period(e.start, e.end)} />
              {has(e.degree) && has(e.school) && <div style={subStyle(ctx)}>{e.school}</div>}
            </>
          )}
          {has(e.details) && <div style={{ color: MUTED, fontSize: "0.95em" }}>{e.details}</div>}
        </div>
      ))}
    </Section>
  );
}

function Certifications({ ctx, cv, narrow = false }: { ctx: Ctx; cv: CvData; narrow?: boolean }) {
  const rows = cv.certifications.filter((c) => has(c.name));
  if (!rows.length) return null;
  return (
    <Section ctx={ctx} title="Certifications">
      {rows.map((c, i) => {
        const meta = [c.issuer, c.date].filter(has).join(" · ");
        return (
          <div key={i} style={{ marginTop: i ? (narrow ? "5pt" : "3pt") : 0, breakInside: "avoid" }}>
            {narrow ? (
              <>
                <strong style={{ color: INK, display: "block" }}>{c.name}</strong>
                {meta && <div style={{ color: FAINT, fontSize: "0.92em" }}>{meta}</div>}
              </>
            ) : (
              <Row
                left={
                  <>
                    <strong style={{ color: INK }}>{c.name}</strong>
                    {has(c.issuer) && <span style={{ color: MUTED }}> · {c.issuer}</span>}
                    {has(c.url) && (
                      <a href={c.url} style={{ color: ctx.accent, textDecoration: "none", fontSize: "0.9em" }}>  Verify ↗</a>
                    )}
                  </>
                }
                right={c.date}
              />
            )}
          </div>
        );
      })}
    </Section>
  );
}

function Skills({ ctx, cv, pills = false }: { ctx: Ctx; cv: CvData; pills?: boolean }) {
  const skills = cv.skills.filter(has);
  if (!skills.length) return null;
  return (
    <Section ctx={ctx} title="Skills">
      {pills ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "3pt 4pt" }}>
          {skills.map((s) => (
            <span key={s} style={{ background: tint(ctx.accent, 0.09), color: INK, borderRadius: "3pt", padding: "1pt 5pt", fontSize: "0.92em", lineHeight: 1.45 }}>
              {s}
            </span>
          ))}
        </div>
      ) : (
        <p style={{ margin: 0, color: BODY }}>{skills.join("  ·  ")}</p>
      )}
    </Section>
  );
}

function Summary({ ctx, cv }: { ctx: Ctx; cv: CvData }) {
  if (!has(cv.summary)) return null;
  return (
    <Section ctx={ctx} title={ctx.theme === "executive" ? "Profile" : "Summary"}>
      <p style={{ margin: 0, color: BODY }}>{cv.summary}</p>
    </Section>
  );
}

function contactParts(cv: CvData): string[] {
  return [cv.email, cv.phone, cv.location, ...cv.links.map((l) => shortUrl(l.url))].filter(has);
}

function ContactLine({ cv, sep, color = MUTED, center = false }: { cv: CvData; sep: string; color?: string; center?: boolean }) {
  const parts = contactParts(cv);
  if (!parts.length) return null;
  return (
    <p style={{ margin: "5pt 0 0", fontSize: "8.5pt", color, display: "flex", flexWrap: "wrap", justifyContent: center ? "center" : "flex-start", columnGap: "6pt", rowGap: "1pt" }}>
      {parts.map((p, i) => (
        <span key={i} style={{ whiteSpace: "nowrap" }}>
          {i > 0 && <span aria-hidden style={{ color: "#94a3b8", marginRight: "6pt" }}>{sep}</span>}
          {p}
        </span>
      ))}
    </p>
  );
}

/* ---------- headers ---------- */

function Header({ ctx, cv }: { ctx: Ctx; cv: CvData }) {
  const { theme, accent } = ctx;
  const name = cv.full_name.trim() || "Your name";
  switch (theme) {
    case "classic":
      return (
        <header style={{ textAlign: "center", borderBottom: `3pt double ${accent}`, paddingBottom: "8pt" }}>
          <h1 style={{ margin: 0, fontFamily: SERIF, fontSize: "21pt", fontWeight: 400, letterSpacing: "0.14em", textTransform: "uppercase", color: INK, lineHeight: 1.15 }}>{name}</h1>
          {has(cv.headline) && <p style={{ margin: "3pt 0 0", fontStyle: "italic", fontSize: "11pt", color: BODY }}>{cv.headline}</p>}
          <ContactLine cv={cv} sep="◆" center />
        </header>
      );
    case "executive": {
      const parts = contactParts(cv);
      return (
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "12pt", borderBottom: `2pt solid ${accent}`, paddingBottom: "9pt" }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontFamily: BOOK, fontSize: "25pt", fontWeight: 600, color: INK, lineHeight: 1.08, letterSpacing: "-0.01em" }}>{name}</h1>
            {has(cv.headline) && (
              <p style={{ margin: "5pt 0 0", fontSize: "9pt", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: accent }}>{cv.headline}</p>
            )}
          </div>
          {parts.length > 0 && (
            <div style={{ textAlign: "right", fontSize: "8.5pt", color: MUTED, lineHeight: 1.5, flexShrink: 0, maxWidth: "70mm", overflowWrap: "anywhere" }}>
              {parts.map((p, i) => <div key={i}>{p}</div>)}
            </div>
          )}
        </header>
      );
    }
    case "minimal":
      return (
        <header>
          <h1 style={{ margin: 0, fontSize: "24pt", fontWeight: 300, color: INK, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{name}</h1>
          {has(cv.headline) && <p style={{ margin: "4pt 0 0", fontSize: "11pt", color: accent, fontWeight: 500 }}>{cv.headline}</p>}
          <ContactLine cv={cv} sep="/" />
        </header>
      );
    case "compact":
      return (
        <header style={{ borderBottom: `1pt solid ${accent}`, paddingBottom: "5pt" }}>
          <h1 style={{ margin: 0, fontSize: "17pt", fontWeight: 700, color: INK, lineHeight: 1.15, letterSpacing: "-0.01em" }}>
            {name}
            {has(cv.headline) && (
              <span style={{ fontSize: "10.5pt", fontWeight: 500, color: accent, letterSpacing: 0 }}>
                <span aria-hidden style={{ color: "#94a3b8", margin: "0 7pt" }}>|</span>
                {cv.headline}
              </span>
            )}
          </h1>
          <ContactLine cv={cv} sep="·" />
        </header>
      );
    default:
      return (
        <header>
          <h1 style={{ margin: 0, fontSize: "25pt", fontWeight: 700, color: INK, letterSpacing: "-0.025em", lineHeight: 1.1 }}>{name}</h1>
          {has(cv.headline) && <p style={{ margin: "3pt 0 0", fontSize: "11.5pt", fontWeight: 600, color: accent }}>{cv.headline}</p>}
          <ContactLine cv={cv} sep="·" />
        </header>
      );
  }
}

/* ---------- document ---------- */

export function CvDocument({ cv, theme }: { cv: CvData; theme: CvTheme }) {
  const accent = accentFor(cv, theme);
  const look = LOOKS[theme] ?? LOOKS.modern;
  const ctx: Ctx = { theme, accent, look };
  const root: CSSProperties = {
    background: "#fff",
    color: BODY,
    width: "210mm",
    boxSizing: "border-box",
    fontFamily: look.font,
    fontSize: `${look.size}pt`,
    lineHeight: look.lead,
    // No bottom padding: the print page margin provides it, and extra space could spill onto a blank page.
    padding: `${look.padTop}mm ${look.padX}mm 0`,
    position: "relative",
    WebkitPrintColorAdjust: "exact",
    printColorAdjust: "exact",
    textRendering: "optimizeLegibility",
    overflowWrap: "break-word",
  };

  if (theme === "two-column") {
    const contact = [cv.email, cv.phone, cv.location].filter(has);
    const links = cv.links.filter((l) => has(l.url));
    return (
      <div className="cv-paper" style={root}>
        <header style={{ paddingBottom: "8pt", borderBottom: `0.75pt solid ${RULE}` }}>
          <h1 style={{ margin: 0, fontSize: "24pt", fontWeight: 700, color: INK, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{cv.full_name.trim() || "Your name"}</h1>
          {has(cv.headline) && <p style={{ margin: "3pt 0 0", fontSize: "11pt", fontWeight: 600, color: accent }}>{cv.headline}</p>}
        </header>
        <div style={{ display: "grid", gridTemplateColumns: "56mm 1fr", columnGap: "7mm" }}>
          <aside style={{ borderRight: `0.75pt solid ${RULE}`, paddingRight: "6mm", minWidth: 0, fontSize: "0.95em" }}>
            {(contact.length > 0 || links.length > 0) && (
              <Section ctx={ctx} title="Contact">
                <div style={{ display: "flex", flexDirection: "column", gap: "2pt", overflowWrap: "anywhere" }}>
                  {contact.map((x) => <span key={x}>{x}</span>)}
                  {links.map((l, i) => (
                    <span key={i}>
                      {has(l.label) && <span style={{ color: FAINT }}>{l.label}: </span>}
                      {shortUrl(l.url)}
                    </span>
                  ))}
                </div>
              </Section>
            )}
            <Skills ctx={ctx} cv={cv} pills />
            <Education ctx={ctx} cv={cv} narrow />
            <Certifications ctx={ctx} cv={cv} narrow />
          </aside>
          <main style={{ minWidth: 0 }}>
            <Summary ctx={ctx} cv={cv} />
            <Experience ctx={ctx} cv={cv} />
            <Projects ctx={ctx} cv={cv} />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="cv-paper" style={root}>
      {theme === "modern" && (
        <div aria-hidden style={{ position: "absolute", top: 0, left: 0, right: 0, height: "4.5pt", background: accent }} />
      )}
      <Header ctx={ctx} cv={cv} />
      <Summary ctx={ctx} cv={cv} />
      {/* Skills near the top: recruiters and ATS filters look for them first in tech CVs. */}
      <Skills ctx={ctx} cv={cv} pills={theme === "modern"} />
      <Experience ctx={ctx} cv={cv} />
      <Projects ctx={ctx} cv={cv} />
      <Education ctx={ctx} cv={cv} />
      <Certifications ctx={ctx} cv={cv} />
    </div>
  );
}
