import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Duplicate courses retired in favour of a main course (old slug -> main
 * slug). The old course is archived with `retire_course`; its page, lessons
 * and labs redirect permanently to the main course page.
 */
const RETIRED_COURSES: Record<string, string> = {
  "aws-cloud-practitioner-clf-c02-prep": "aws-certified-cloud-practitioner",
  "azure-fundamentals-az-900-prep": "microsoft-azure-fundamentals",
  "kubernetes-essentials-cka-ckad": "cka-exam-prep",
};

// Duplicate certification pages folded into the page with the mock-test pack
// (AUD-06, backend/app/scripts/merge_certification.py). Old slug -> main slug.
const RETIRED_CERTIFICATIONS: Record<string, string> = {
  "azure-security-engineer-sc-500": "cloud-and-ai-security-engineer-sc-500",
  "azure-devops-engineer-az-400": "azure-devops-engineer-az-401",
  "azure-solutions-architect-az-305": "azure-solutions-architect-expert-az-305",
  "azure-ai-apps-and-agents-developer": "azure-ai-apps-and-agents-developer-ai-103",
  "google-cloud-generative-ai-leader": "google-cloud-certified-generative-ai-leader",
  "aws-developer-associate": "aws-certified-developer-associate",
};

const BLOB_ORIGIN = "https://webmagicprodobject.blob.core.windows.net";

/**
 * Content-Security-Policy, shipped as Report-Only: violations are reported to
 * /api/csp-report (logged by the backend as `csp-violation`) but nothing is
 * blocked yet. Once the logs stay clean for a while, rename the header below
 * to `Content-Security-Policy` to enforce it.
 *
 * Every third-party origin is listed next to the code that needs it. When you
 * add a new embed, script or API call from the browser, add its origin here.
 *
 * 'unsafe-inline' on script-src is required for now: Next.js streams inline
 * hydration scripts, layout.tsx has an inline theme script, and admins can
 * paste analytics snippets into SEO settings (rendered in <head>). Nonces
 * would remove it but force every page to render dynamically, which
 * conflicts with caching public pages (#8).
 */
const csp = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []), // React dev tooling uses eval
    "https://checkout.razorpay.com", // components/checkout/*
    "https://accounts.google.com/gsi/client", // components/auth/google-sign-in-button.tsx
    // Admin SEO settings > head scripts (GA4 / GTM snippets)
    "https://www.googletagmanager.com",
    "https://www.google-analytics.com",
    // Google AdSense (app/layout.tsx, lib/adsense.ts) and the ads it loads
    "https://pagead2.googlesyndication.com",
    "https://*.googlesyndication.com",
    "https://partner.googleadservices.com",
    "https://www.googletagservices.com",
    "https://adservice.google.com",
    "https://*.adtrafficquality.google",
    "https://fundingchoicesmessages.google.com",
    "https://www.google.com",
  ],
  "style-src": ["'self'", "'unsafe-inline'", "https://accounts.google.com/gsi/style"],
  // Course/blog/job descriptions are admin-authored HTML that may reference
  // images on any HTTPS host, so images stay open to https:.
  "img-src": ["'self'", "data:", "blob:", "https:"],
  "font-src": ["'self'", "data:"], // next/font self-hosts Geist
  "media-src": ["'self'", BLOB_ORIGIN],
  "connect-src": [
    "'self'",
    ...(isDev ? ["ws:"] : []), // dev server HMR
    BLOB_ORIGIN, // direct PUT uploads (course-editor/file-upload-field.tsx)
    "https://get.geojs.io", // lib/phone-countries.ts country auto-detect
    "https://accounts.google.com/gsi/",
    "https://api.razorpay.com",
    "https://lumberjack.razorpay.com",
    "https://www.google-analytics.com",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://www.googletagmanager.com",
    // Google AdSense
    "https://pagead2.googlesyndication.com",
    "https://*.googlesyndication.com",
    "https://*.doubleclick.net",
    "https://*.adtrafficquality.google",
    "https://fundingchoicesmessages.google.com",
    "https://csi.gstatic.com",
    "https://www.google.com",
  ],
  "frame-src": [
    "https://www.youtube.com", // lesson-viewer/video-embed.tsx
    "https://www.youtube-nocookie.com",
    "https://api.razorpay.com", // Razorpay checkout modal
    "https://checkout.razorpay.com",
    "https://accounts.google.com/gsi/", // Google sign-in button iframe
    // Google AdSense ad frames and the consent message
    "https://googleads.g.doubleclick.net",
    "https://*.doubleclick.net",
    "https://*.googlesyndication.com",
    "https://*.adtrafficquality.google",
    "https://fundingchoicesmessages.google.com",
    "https://www.google.com",
  ],
  "worker-src": ["'self'", "blob:"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'self'"],
  "report-uri": ["/api/csp-report"],
  "report-to": ["csp"],
};

const cspHeader = Object.entries(csp)
  .map(([directive, sources]) => `${directive} ${sources.join(" ")}`)
  .join("; ");

/**
 * Every page and route handler under src/app, as URL patterns ("courses/[slug]",
 * "student/career/home"), worked out when the app is built (P6-09). The footer
 * uses it (lib/app-routes.ts) to hide admin-entered links to pages that don't
 * exist. Route groups "(x)" add no segment; "_private" folders and "@slot"
 * folders are not routes.
 */
function appRoutePatterns(dir = join(process.cwd(), "src/app"), prefix: string[] = []): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out: string[] = [];
  if (entries.some((e) => e.isFile() && /^(page|route)\.(tsx|ts|jsx|js|mdx)$/.test(e.name))) out.push(prefix.join("/"));
  // Metadata routes: sitemap.ts -> /sitemap.xml, manifest.ts -> /manifest.webmanifest.
  for (const e of entries) {
    const meta = { sitemap: "sitemap.xml", manifest: "manifest.webmanifest", robots: "robots.txt" }[e.name.split(".")[0]];
    if (e.isFile() && meta && /\.(ts|js|txt)$/.test(e.name)) out.push([...prefix, meta].join("/"));
  }
  for (const e of entries) {
    if (!e.isDirectory() || e.name.startsWith("_") || e.name.startsWith("@")) continue;
    const segment = /^\(.*\)$/.test(e.name) ? [] : [e.name];
    out.push(...appRoutePatterns(join(dir, e.name), [...prefix, ...segment]));
  }
  return out;
}

const nextConfig: NextConfig = {
  output: "standalone",
  // Read by lib/app-routes.ts (server code only); inlined at build time.
  env: { APP_ROUTE_PATTERNS: JSON.stringify(appRoutePatterns()) },
  devIndicators: false,
  // File uploads through Server Actions: CVs (up to 5 MB, app/student/cv)
  // and mock-test question banks (up to 10 MB, app/admin/mock-tests).
  experimental: { serverActions: { bodySizeLimit: "11mb" } },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "webmagicprodobject.blob.core.windows.net",
        pathname: "/lms-files/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy-Report-Only", value: cspHeader },
          { key: "Reporting-Endpoints", value: 'csp="/api/csp-report"' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      ...Object.entries(RETIRED_COURSES).flatMap(([oldSlug, mainSlug]) =>
        [`/courses/${oldSlug}`, `/courses/${oldSlug}/:path*`].map((source) => ({
          source,
          destination: `/courses/${mainSlug}`,
          permanent: true,
        })),
      ),
      ...Object.entries(RETIRED_CERTIFICATIONS).map(([oldSlug, mainSlug]) => ({
        source: `/certifications/${oldSlug}`,
        destination: `/certifications/${mainSlug}`,
        permanent: true,
      })),
      {
        source: "/programs/:path*",
        destination: "/classrooms/:path*",
        permanent: true,
      },
      {
        source: "/admin/programs/:path*",
        destination: "/admin/classrooms/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
