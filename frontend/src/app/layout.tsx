import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import parse from "html-react-parser";
import { isValidElement, type ReactElement } from "react";
import { connection } from "next/server";
import "./globals.css";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HideOnDashboardRoutes, HideOnStudyRoutes } from "@/components/site-chrome";
import { VisitBeacon } from "@/components/visit-beacon";
import { PremiumClickBeacon } from "@/components/premium-click-beacon";
import { PushOptIn } from "@/components/push-opt-in";
import { publicFetch } from "@/lib/public-fetch";
import { SeoSettings } from "@/lib/types";
import { getSiteUrl } from "@/lib/site-url";
import { DEFAULT_DESCRIPTION, HOME_TITLE, JsonLd, organizationJsonLd } from "@/lib/seo";
import { ADSENSE_CLIENT } from "@/lib/adsense";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: HOME_TITLE,
    template: "%s | WebMagic Informatica",
  },
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    siteName: "WebMagic Informatica",
    type: "website",
    images: [{ url: "/marketing/hero.png" }],
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: { index: true, follow: true },
  // Installable as an app (manifest.ts); on iPhone that's required for push.
  appleWebApp: { capable: true, title: "WebMagic", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t="dark";}document.documentElement.setAttribute("data-theme",t);}catch(e){}})()`;

async function getHeadScripts(): Promise<string> {
  try {
    const seo = await publicFetch<SeoSettings>("/api/public/seo-settings");
    return seo.head_scripts;
  } catch {
    return "";
  }
}

/**
 * Admin-pasted head snippets, parsed into real elements and split in two:
 * <meta>/<link>/<style>/... stay in <head> (verification crawlers need real
 * server-rendered tags there), while <script> tags open <body>. AdSense
 * inserts its own script before the first script in the document, so an
 * inline script of ours in <head> gets hydrated against the injected one;
 * whitespace and comments between pasted tags are dropped too, since React
 * can't hydrate text nodes inside <head>. GA/GTM work the same from <body>.
 */
function splitHeadSnippets(html: string): { head: ReactElement[]; body: ReactElement[] } {
  const parsed = html ? parse(html) : [];
  const nodes = (Array.isArray(parsed) ? parsed : [parsed]).filter(isValidElement) as ReactElement[];
  // html-react-parser already keys each element of an array result.
  return {
    head: nodes.filter((node) => node.type !== "script"),
    body: nodes.filter((node) => node.type === "script"),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Every page renders per request (as before P5-08): pages show per-visitor
  // chrome, and build containers have no API to prerender against. Public
  // data is still served from Next's data cache via publicFetch.
  await connection();
  const snippets = splitHeadSnippets(await getHeadScripts());

  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Google AdSense (lib/adsense.ts). Plain <script> so it is in the
            server-rendered <head>, where AdSense verification looks for it.
            It inserts its own (non-async) <script> before the first script
            in the document while the page loads, so no inline script of
            ours may sit in <head>: React would try to hydrate our script
            against the injected one (the dev "hydration mismatch" warning).
            The theme script and JSON-LD therefore open <body> instead. */}
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          crossOrigin="anonymous"
        />
        {/* Admin-pasted snippets (SEO settings) are parsed into real elements
            rather than dumped into one dangerouslySetInnerHTML <script> --
            a nested `</script>` in the pasted HTML would otherwise close our
            wrapper early and corrupt the page. Their <meta>/<link> tags stay
            here; their <script> tags open <body> (splitHeadSnippets). */}
        {snippets.head}
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {/* First in <body>, so it runs before anything paints (no theme flash). */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <JsonLd data={organizationJsonLd(getSiteUrl())} />
        {snippets.body}
        <HideOnStudyRoutes>
          <SiteHeader />
        </HideOnStudyRoutes>
        {children}
        <HideOnDashboardRoutes>
          <SiteFooter />
        </HideOnDashboardRoutes>
        <VisitBeacon />
        <PremiumClickBeacon />
        {/* Slides in a few seconds after landing to offer notifications. */}
        <HideOnStudyRoutes>
          <PushOptIn variant="popup" audience="popup" />
        </HideOnStudyRoutes>
      </body>
    </html>
  );
}
