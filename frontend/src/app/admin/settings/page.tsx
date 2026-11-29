import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "Settings" };

/** One place to find every setting in admin, grouped by what it controls. */
const SECTIONS: { title: string; note: string; links: { label: string; href: string; text: string }[] }[] = [
  {
    title: "What the site offers",
    note: "Turn whole areas of the site on or off.",
    links: [
      { label: "Site Features", href: "/admin/site-features", text: "Live training, subscriptions, free courses, lesson discussions, AI assistant, Premium Career and its prices." },
      { label: "Catalog settings", href: "/admin/courses/settings", text: "How courses are listed and sold." },
    ],
  },
  {
    title: "AI",
    note: "The model behind the course assistant, CV builder, job assessments and career coach.",
    links: [{ label: "AI Models", href: "/admin/ai-models", text: "Connect Anthropic, OpenAI, Gemini, Groq and others; pick the active model." }],
  },
  {
    title: "Prices and plans",
    note: "What learners pay.",
    links: [
      { label: "Premium prices", href: "/admin/site-features", text: "Monthly and yearly Premium Career passes." },
      { label: "Mock test prices", href: "/admin/mock-tests", text: "Price and visibility of each certification's mock-test pack." },
      { label: "Subscription plans", href: "/admin/subscriptions?tab=plans", text: "Plans on the Pricing page (when subscriptions are on)." },
    ],
  },
  {
    title: "Website",
    note: "How the public site looks and is found.",
    links: [
      { label: "Homepage", href: "/admin/homepage", text: "Hero, sections and highlights." },
      { label: "Site menu", href: "/admin/site-menu", text: "Top navigation links." },
      { label: "Site footer", href: "/admin/site-footer", text: "Footer links, social links (YouTube) and stats." },
      { label: "SEO & Marketing", href: "/admin/seo", text: "Titles, descriptions, analytics and AdSense snippets." },
    ],
  },
  {
    title: "Email and notifications",
    note: "How we reach learners.",
    links: [
      { label: "Email (SMTP)", href: "/admin/mail/smtp", text: "Sending account for all emails." },
      { label: "Email triggers", href: "/admin/mail/triggers", text: "Which emails go out and when." },
      { label: "Push notifications", href: "/admin/notifications", text: "Browser notifications and broadcasts." },
    ],
  },
  {
    title: "Integrations",
    note: "Connected Google services.",
    links: [
      { label: "Google Contacts", href: "/admin/google-contacts", text: "Sync learners to contacts." },
      { label: "Google Calendar", href: "/admin/google-calendar", text: "Events and bookings." },
      { label: "Google Reviews", href: "/admin/google-reviews", text: "Show reviews on the site." },
      { label: "Gmail", href: "/admin/gmail", text: "Send through Gmail." },
    ],
  },
  {
    title: "Data and system",
    note: "Keep the site healthy.",
    links: [
      { label: "Backups", href: "/admin/backups", text: "Database backups and restores." },
      { label: "Error log", href: "/admin/errors", text: "Recent server errors." },
    ],
  },
];

export default async function AdminSettingsPage() {
  await requireRole("ADMIN");
  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-muted">Every setting in one place. Tip: press Ctrl K (⌘K on Mac) to jump to any admin page by name.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {SECTIONS.map((section) => (
          <section key={section.title} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
            <div>
              <h2 className="font-semibold">{section.title}</h2>
              <p className="text-xs text-muted">{section.note}</p>
            </div>
            <ul className="flex flex-col divide-y divide-border">
              {section.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="group flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-foreground group-hover:text-accent">{link.label}</span>
                      <span className="block text-xs text-muted">{link.text}</span>
                    </span>
                    <span aria-hidden="true" className="text-muted group-hover:text-accent">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
