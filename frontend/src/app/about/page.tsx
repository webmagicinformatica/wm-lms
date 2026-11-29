import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { getHomepageSettings, hasRating, type HomepageSettings } from "@/lib/homepage-settings";
import { pageMetadata } from "@/lib/seo";
import { findStaticImage } from "@/lib/static-image";
import {
  BeakerIcon,
  ChatIcon,
  CloudIcon,
  LayersIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/icons";

type Stat = { icon: React.ReactNode; value: string; label: string };

/**
 * The learner count and rating come from Admin > Website & SEO > Homepage
 * (P5-01/P5-02), so this page always matches the homepage and footer; the
 * rating tile goes when the rating line is switched off. "Certified" and
 * "Years teaching" are about-page-only figures awaiting the owner's
 * confirmation.
 */
function aboutStats(trust: HomepageSettings): Stat[] {
  const stats: Stat[] = [
    { icon: <UsersIcon className="h-5 w-5" />, value: trust.learner_count, label: "Learners" },
    { icon: <TrophyIcon className="h-5 w-5" />, value: "2,000+", label: "Certified Students" },
    { icon: <LayersIcon className="h-5 w-5" />, value: "8+", label: "Years Teaching" },
  ];
  if (hasRating(trust)) {
    stats.push({
      icon: <StarIcon className="h-5 w-5" />,
      value: `${trust.rating_value}/5`,
      label: [trust.rating_count, trust.rating_source].filter(Boolean).join(" "),
    });
  }
  return stats;
}

const VALUES = [
  {
    icon: <ShieldCheckIcon className="h-5 w-5" />,
    title: "Quality First",
    description: "We ensure top-notch content and learning experience.",
  },
  {
    icon: <BeakerIcon className="h-5 w-5" />,
    title: "Practical Learning",
    description: "Real-world projects and hands-on labs.",
  },
  {
    icon: <UsersIcon className="h-5 w-5" />,
    title: "Learner Focused",
    description: "We succeed when you succeed.",
  },
  {
    icon: <SparkleIcon className="h-5 w-5" />,
    title: "Future Ready",
    description: "Stay ahead with skills that matter.",
  },
];

const CONTACT_CHANNELS: {
  icon: React.ReactNode;
  title: string;
  lines: [string, string];
  href?: string;
}[] = [
  {
    icon: <MailIcon className="h-5 w-5" />,
    title: "Email Us",
    lines: ["info@webmagicinformatica.com", "We reply within 24 hours"],
    href: "mailto:info@webmagicinformatica.com",
  },
  {
    icon: <PhoneIcon className="h-5 w-5" />,
    title: "Call Us",
    lines: ["+91 70214 79126", "Mon - Sat | 10:00 AM - 7:00 PM IST"],
    href: "tel:+917021479126",
  },
  {
    icon: <ChatIcon className="h-5 w-5" />,
    title: "Live Chat",
    lines: ["Chat with us on WhatsApp", "Usually replies within minutes"],
    href: "https://wa.me/917021479126",
  },
  {
    icon: <MapPinIcon className="h-5 w-5" />,
    title: "Our Office",
    lines: ["Thane, Mumbai, India", "Visit us by appointment"],
  },
];

function StatTile({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-sm">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">{icon}</span>
      <span className="text-xl font-bold text-foreground">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

function ContactCard({ icon, title, lines, href }: (typeof CONTACT_CHANNELS)[number]) {
  const content = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
        {icon}
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-foreground">{title}</span>
        <span className="text-xs text-muted">{lines[0]}</span>
        <span className="text-xs text-muted">{lines[1]}</span>
      </div>
    </>
  );

  const className = "flex items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm transition-colors hover:border-accent/40";

  if (href) {
    const external = href.startsWith("http");
    return (
      <Link
        href={href}
        className={className}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
      </Link>
    );
  }
  return <div className={className}>{content}</div>;
}

export const metadata: Metadata = pageMetadata({
  title: "About Us",
  description:
    "Meet the team behind WebMagic Informatica and our mission to deliver hands-on, expert-led training in Cloud, DevOps, and AI with real career outcomes.",
  path: "/about",
});

export default async function AboutPage() {
  const aboutImage = findStaticImage("about-team");
  const stats = aboutStats(await getHomepageSettings());

  return (
    <main className="flex-1 bg-background">
      {/* Hero */}
      <div className="mx-auto w-full max-w-7xl px-6 py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-5">
            <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
              About Us
            </span>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              Empowering Learners.
              <br className="hidden sm:block" />
              Building Cloud Careers.
            </h1>
            <p className="max-w-lg text-muted">
              At WebMagic Informatica, we believe the right skills can transform careers and
              businesses. Our mission is to make high-quality cloud and technology education
              accessible, practical, and impactful for everyone&mdash;from beginners to
              professionals.
            </p>
            <div className={`grid grid-cols-2 gap-4 pt-2 ${stats.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
              {stats.map((stat) => (
                <StatTile key={stat.label} {...stat} />
              ))}
            </div>
          </div>

          <div className="relative pb-6 sm:pb-8">
            {aboutImage ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border">
                <Image src={aboutImage} alt="" fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
              </div>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
                <CloudIcon className="h-10 w-10 text-accent" />
                <p className="text-sm font-medium text-foreground">Hands-on, expert-led training</p>
                <p className="max-w-xs text-xs text-muted">
                  Real projects and mentors who&apos;ve shipped in the cloud.
                </p>
              </div>
            )}
            <div className="absolute -bottom-2 right-4 max-w-[15rem] rounded-xl border border-border bg-surface p-4 shadow-lg sm:-bottom-4 sm:right-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                  <UsersIcon className="h-4 w-4" />
                </span>
                Our Mission
              </div>
              <p className="mt-2 text-xs text-muted">
                Deliver practical, hands-on learning that helps you build in-demand skills and
                grow your career.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Values */}
      <div className="border-y border-border bg-surface">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value) => (
            <div key={value.title} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                {value.icon}
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{value.title}</p>
                <p className="text-xs text-muted">{value.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Get in touch */}
      <div className="mx-auto w-full max-w-7xl px-6 py-14">
        <div className="mx-auto flex max-w-2xl flex-col gap-2 text-center">
          <span className="mx-auto w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
            Contact Us
          </span>
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">We&apos;re Here to Help</h2>
          <p className="text-sm text-muted">
            Have a question or need assistance? Reach out to us&mdash;our team will get back to
            you as soon as possible.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT_CHANNELS.map((channel) => (
            <ContactCard key={channel.title} {...channel} />
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href="/contact"
            className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Send Us a Message &rarr;
          </Link>
        </div>
      </div>

      {/* Stay connected */}
      <div className="border-t border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div>
            <p className="text-lg font-bold text-foreground">Stay Connected</p>
            <p className="text-sm text-muted">
              Join our community and never miss updates on new courses, events and offers.
            </p>
          </div>
          <Link
            href="/community"
            className="shrink-0 rounded-md border border-accent px-5 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
          >
            Join Our Community &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}
