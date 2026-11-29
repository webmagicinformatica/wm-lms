import type { CvData, CvTheme } from "@/lib/cv";

/** A CV rendered in one of the themes. Pure markup + inline-scoped CSS so it
 * prints identically (A4) from /cv/print and previews on /student/cv.
 * Always light (paper), independent of the site's dark mode. */

const ACCENT: Record<CvTheme, string> = {
  modern: "#1d4ed8",
  classic: "#111827",
  minimal: "#111827",
  "two-column": "#0f766e",
};

function period(start: string, end: string) {
  return [start, end].filter(Boolean).join(" – ");
}

function Section({ title, theme, children }: { title: string; theme: CvTheme; children: React.ReactNode }) {
  const accent = ACCENT[theme];
  return (
    <section className="cv-section" style={{ marginTop: theme === "minimal" ? 18 : 14 }}>
      <h2
        style={{
          fontSize: theme === "classic" ? 13 : 12,
          letterSpacing: theme === "classic" ? "0.08em" : "0.12em",
          textTransform: "uppercase",
          color: accent,
          fontWeight: 700,
          margin: "0 0 6px",
          paddingBottom: theme === "minimal" ? 0 : 3,
          borderBottom: theme === "minimal" ? "none" : `1px solid ${theme === "classic" ? "#111827" : accent + "55"}`,
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function Main({ cv, theme, skipSidebarParts }: { cv: CvData; theme: CvTheme; skipSidebarParts?: boolean }) {
  return (
    <>
      {cv.summary && (
        <Section title="Summary" theme={theme}>
          <p style={{ margin: 0 }}>{cv.summary}</p>
        </Section>
      )}
      {cv.experience.length > 0 && (
        <Section title="Experience" theme={theme}>
          {cv.experience.map((e, i) => (
            <div key={i} style={{ marginBottom: 8, breakInside: "avoid" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <strong>
                  {e.title}
                  {e.company && <span style={{ fontWeight: 400 }}>, {e.company}</span>}
                </strong>
                <span style={{ color: "#4b5563", whiteSpace: "nowrap" }}>{period(e.start, e.end)}</span>
              </div>
              {e.location && <div style={{ color: "#6b7280", fontSize: "0.92em" }}>{e.location}</div>}
              {e.bullets.length > 0 && (
                <ul style={{ margin: "3px 0 0", paddingLeft: 16 }}>
                  {e.bullets.map((b, j) => (
                    <li key={j} style={{ marginBottom: 1 }}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </Section>
      )}
      {cv.projects.length > 0 && (
        <Section title="Projects" theme={theme}>
          {cv.projects.map((p, i) => (
            <div key={i} style={{ marginBottom: 5, breakInside: "avoid" }}>
              <strong>{p.name}</strong>
              {p.url && <span style={{ color: "#4b5563" }}> · {p.url}</span>}
              {p.description && <div>{p.description}</div>}
            </div>
          ))}
        </Section>
      )}
      {cv.education.length > 0 && (
        <Section title="Education" theme={theme}>
          {cv.education.map((e, i) => (
            <div key={i} style={{ marginBottom: 5, display: "flex", justifyContent: "space-between", gap: 8, breakInside: "avoid" }}>
              <div>
                <strong>{e.degree}</strong>
                {e.school && <span>, {e.school}</span>}
                {e.details && <div style={{ color: "#4b5563" }}>{e.details}</div>}
              </div>
              <span style={{ color: "#4b5563", whiteSpace: "nowrap" }}>{period(e.start, e.end)}</span>
            </div>
          ))}
        </Section>
      )}
      {!skipSidebarParts && cv.certifications.length > 0 && (
        <Section title="Certifications" theme={theme}>
          <ul style={{ margin: 0, paddingLeft: 16 }}>
            {cv.certifications.map((c, i) => (
              <li key={i}>
                <strong>{c.name}</strong>
                {c.issuer && ` · ${c.issuer}`}
                {c.date && ` · ${c.date}`}
                {c.url && (
                  <span style={{ color: "#4b5563" }}>
                    {" "}(<a href={c.url} style={{ color: "inherit" }}>verify</a>)
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {!skipSidebarParts && cv.skills.length > 0 && (
        <Section title="Skills" theme={theme}>
          <p style={{ margin: 0 }}>{cv.skills.join(" · ")}</p>
        </Section>
      )}
    </>
  );
}

function Contact({ cv, sep = " · " }: { cv: CvData; sep?: string }) {
  const parts = [cv.email, cv.phone, cv.location, ...cv.links.map((l) => l.url)].filter(Boolean);
  return <>{parts.join(sep)}</>;
}

export function CvDocument({ cv, theme }: { cv: CvData; theme: CvTheme }) {
  const accent = ACCENT[theme];
  const base: React.CSSProperties = {
    background: "#fff",
    color: "#111827",
    width: "210mm",
    minHeight: "297mm",
    boxSizing: "border-box",
    fontSize: 10.5,
    lineHeight: 1.45,
    fontFamily: theme === "classic" ? "Georgia, 'Times New Roman', serif" : "Inter, 'Helvetica Neue', Arial, sans-serif",
  };

  if (theme === "two-column") {
    return (
      <div className="cv-paper" style={{ ...base, display: "grid", gridTemplateColumns: "68mm 1fr" }}>
        <aside style={{ background: "#f0fdfa", padding: "14mm 8mm", borderRight: `3px solid ${accent}` }}>
          <h1 style={{ fontSize: 21, margin: 0, color: accent, lineHeight: 1.15 }}>{cv.full_name || "Your name"}</h1>
          {cv.headline && <p style={{ margin: "4px 0 10px", fontWeight: 600 }}>{cv.headline}</p>}
          <div style={{ fontSize: 9.5, color: "#374151", display: "flex", flexDirection: "column", gap: 2, wordBreak: "break-word" }}>
            {[cv.email, cv.phone, cv.location].filter(Boolean).map((x) => <span key={x}>{x}</span>)}
            {cv.links.map((l) => <span key={l.url}>{l.label ? `${l.label}: ` : ""}{l.url}</span>)}
          </div>
          {cv.skills.length > 0 && (
            <Section title="Skills" theme={theme}>
              <ul style={{ margin: 0, paddingLeft: 14 }}>{cv.skills.map((s) => <li key={s}>{s}</li>)}</ul>
            </Section>
          )}
          {cv.certifications.length > 0 && (
            <Section title="Certifications" theme={theme}>
              {cv.certifications.map((c, i) => (
                <p key={i} style={{ margin: "0 0 5px", fontSize: 9.5 }}>
                  <strong>{c.name}</strong>
                  <br />
                  {[c.issuer, c.date].filter(Boolean).join(" · ")}
                </p>
              ))}
            </Section>
          )}
        </aside>
        <main style={{ padding: "14mm 10mm" }}>
          <Main cv={cv} theme={theme} skipSidebarParts />
        </main>
      </div>
    );
  }

  const header =
    theme === "modern" ? (
      <header style={{ background: accent, color: "#fff", padding: "11mm 14mm 8mm" }}>
        <h1 style={{ fontSize: 25, margin: 0, letterSpacing: "-0.01em" }}>{cv.full_name || "Your name"}</h1>
        {cv.headline && <p style={{ margin: "2px 0 6px", fontSize: 13, opacity: 0.95 }}>{cv.headline}</p>}
        <p style={{ margin: 0, fontSize: 9.5, opacity: 0.9 }}><Contact cv={cv} /></p>
      </header>
    ) : (
      <header style={{ padding: "13mm 14mm 0", textAlign: theme === "classic" ? "center" : "left" }}>
        <h1 style={{ fontSize: theme === "classic" ? 24 : 26, margin: 0, fontWeight: theme === "minimal" ? 600 : 700, letterSpacing: theme === "classic" ? "0.04em" : "-0.01em" }}>
          {cv.full_name || "Your name"}
        </h1>
        {cv.headline && <p style={{ margin: "2px 0 4px", fontSize: 12.5, color: "#374151" }}>{cv.headline}</p>}
        <p style={{ margin: 0, fontSize: 9.5, color: "#4b5563" }}><Contact cv={cv} sep={theme === "classic" ? "  |  " : " · "} /></p>
        {theme === "classic" && <hr style={{ border: 0, borderTop: "2px solid #111827", margin: "8px 0 0" }} />}
      </header>
    );

  return (
    <div className="cv-paper" style={base}>
      {header}
      <div style={{ padding: theme === "modern" ? "4mm 14mm 12mm" : "2mm 14mm 12mm" }}>
        <Main cv={cv} theme={theme} />
      </div>
    </div>
  );
}
