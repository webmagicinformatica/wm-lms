import type { AdminNavBadges } from "@/lib/types";

export type SettingsHubLink = {
  label: string;
  href: string;
  /** One line saying what the page controls. */
  text: string;
  /** Nav badge shown next to the link when it flags something. */
  badge?: keyof AdminNavBadges;
};

export type SettingsHubCard = {
  id: string;
  title: string;
  /** One line saying what the card covers. */
  note: string;
  links: SettingsHubLink[];
};

/**
 * The Settings hub (/admin/settings): every settings page has exactly one
 * home here. The sidebar's single "Settings" item lights up for all of these
 * routes and the command palette lists each link once, so adding a settings
 * page means adding it here.
 *
 * Plain module (no "use client") so the server-rendered hub page and the
 * client-side sidebar/palette read the same data.
 */
export const SETTINGS_HUB: SettingsHubCard[] = [
  {
    id: "site",
    title: "Site & features",
    note: "Turn whole areas of the site on or off and set how courses are listed.",
    links: [
      {
        label: "Site features",
        href: "/admin/site-features",
        text: "Premium, AI assistant, free courses, lesson discussions and the switched-off areas.",
      },
      { label: "Courses per page", href: "/admin/courses/settings", text: "How many courses each page of the public catalog shows." },
    ],
  },
  {
    id: "ai",
    title: "AI models",
    note: "The models behind the course assistant, CV builder, job reviews, career coach and the AI course studio.",
    links: [
      { label: "AI models", href: "/admin/ai-models", text: "Connect AI providers, test a key and pick the active model." },
      {
        label: "AI course studio",
        href: "/admin/course-studio/settings",
        text: "Models, spend limits, price table, house style and video rendering for courses written by AI.",
      },
    ],
  },
  {
    id: "website",
    title: "Website & SEO",
    note: "How the public site looks and how search engines find it.",
    links: [
      {
        label: "Homepage",
        href: "/admin/homepage",
        text: "Learner count, rating line, alumni logos, testimonials, instructor profile and featured courses.",
      },
      { label: "Site menu", href: "/admin/site-menu", text: "Header links (the Learn menu is built from the catalog)." },
      { label: "Footer", href: "/admin/site-footer", text: "Footer links, social links, legal links and stats." },
      { label: "SEO & marketing", href: "/admin/seo", text: "Page titles, descriptions, analytics and ad snippets." },
    ],
  },
  {
    id: "messaging",
    title: "Email & notifications",
    note: "How the site reaches learners by email and browser push.",
    links: [
      { label: "Email sending", href: "/admin/mail/smtp", text: "How every email is sent (Azure Communication Services), with a backup SMTP server." },
      { label: "Email triggers", href: "/admin/mail/triggers", text: "Which emails go out, when, and their wording." },
      { label: "Send logs", href: "/admin/mail/logs", text: "Every email send attempt, with its status." },
      { label: "Push notifications", href: "/admin/notifications", text: "Browser push, come-back reminders and the daily report email." },
    ],
  },
  {
    id: "integrations",
    title: "Integrations",
    note: "Connected Google services and the wm-content course library.",
    links: [
      { label: "Google Contacts", href: "/admin/google-contacts", text: "Sync learners to your contacts." },
      { label: "Google Calendar", href: "/admin/google-calendar", text: "Meet links and calendar invites for bookings." },
      { label: "Google Reviews", href: "/admin/google-reviews", text: "Show your Google reviews on the site." },
      { label: "Gmail", href: "/admin/gmail", text: "Optional Gmail sender (not used while Azure Communication Services is set up)." },
      {
        label: "Content import",
        href: "/admin/integrations",
        text: "The token the wm-content repository uses to load courses into the site.",
      },
    ],
  },
  {
    id: "system",
    title: "System",
    note: "Keep the site healthy.",
    links: [
      { label: "Backups", href: "/admin/backups", text: "Database backup schedule, retention and restores.", badge: "backup_failed" },
      { label: "Error log", href: "/admin/errors", text: "Recent server errors.", badge: "errors_24h" },
      { label: "Your security", href: "/admin/security", text: "Two-step sign-in for your account and the browsers signed in to it." },
    ],
  },
];

/** Every route the hub covers (plus the hub itself): lights up the sidebar's Settings item. */
export const SETTINGS_ROUTE_PREFIXES: string[] = [
  "/admin/settings",
  ...SETTINGS_HUB.flatMap((card) => card.links.map((link) => link.href)),
  // Pages that sit behind the hub links' own tab bars.
  "/admin/mail",
];
