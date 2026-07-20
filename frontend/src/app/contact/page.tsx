import type { Metadata } from "next";
import Link from "next/link";

import { pageMetadata } from "@/lib/seo";
import { ContactForm } from "@/components/contact-form";
import {
  BuildingIcon,
  ChatIcon,
  ChevronDownIcon,
  GraduationCapIcon,
  MailIcon,
  PhoneIcon,
  QuizIcon,
  ShieldCheckIcon,
} from "@/components/ui/icons";

const CHANNELS: {
  icon: React.ReactNode;
  iconBox: string;
  title: string;
  lines: [string, string];
  href: string;
  external?: boolean;
}[] = [
  {
    icon: <MailIcon className="h-5 w-5" />,
    iconBox: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    title: "Email Us",
    lines: ["info@webmagicinformatica.com", "We typically reply within 24 hours"],
    href: "mailto:info@webmagicinformatica.com",
  },
  {
    icon: <PhoneIcon className="h-5 w-5" />,
    iconBox: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    title: "Call Us",
    lines: ["+91 70214 79126", "Mon - Sat, 10:00 AM - 7:00 PM IST"],
    href: "tel:+917021479126",
  },
  {
    icon: <ChatIcon className="h-5 w-5" />,
    iconBox: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    title: "Live Chat",
    lines: ["Chat with us on WhatsApp", "+91 70214 79126"],
    href: "https://wa.me/917021479126",
    external: true,
  },
  {
    icon: <BuildingIcon className="h-5 w-5" />,
    iconBox: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    title: "Corporate / Enterprise",
    lines: ["info@webmagicinformatica.com", "For bulk training and business inquiries"],
    href: "mailto:info@webmagicinformatica.com",
  },
];

const HIGHLIGHTS = [
  {
    icon: <QuizIcon className="h-6 w-6" />,
    title: "Quick Support",
    description: "We aim to respond to all inquiries within 24 hours.",
  },
  {
    icon: <ShieldCheckIcon className="h-6 w-6" />,
    title: "Trusted by Learners",
    description: "Helped 5,000+ learners achieve their goals.",
  },
  {
    icon: <GraduationCapIcon className="h-6 w-6" />,
    title: "Expert Guidance",
    description: "Get advice from industry experts and mentors.",
  },
];

const FAQS = [
  {
    question: "How do I enroll in a course?",
    answer:
      "Browse our course catalog, pick a course or classroom, and complete checkout online. You'll get instant access to your materials and upcoming session schedule.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept all major cards, UPI, and net banking via Razorpay, along with monthly subscription plans for full-catalog access.",
  },
  {
    question: "Do you offer corporate training?",
    answer:
      "Yes -- reach out through the Corporate/Enterprise channel below and our team will put together a custom training plan for your organization.",
  },
  {
    question: "Can I get a certificate after completing a course?",
    answer:
      "Yes, a completion certificate is issued automatically once you finish all sections of a course or classroom.",
  },
];

export const metadata: Metadata = pageMetadata({
  title: "Contact Us",
  description:
    "Get in touch with WebMagic Informatica for questions about courses, classrooms, enrollment, or partnerships.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main className="flex-1 bg-background">
      {/* Hero */}
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-4 px-6 py-14 text-center">
          <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
            We&apos;re Here to Help
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Contact Us</h1>
          <p className="max-w-2xl text-muted">
            Have questions about our courses, pricing, or enterprise solutions? Our team is ready
            to help you on your learning journey.
          </p>
        </div>
      </div>

      {/* Form + channels */}
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 py-14 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="text-lg font-semibold text-foreground">Send us a message</h2>
          <ContactForm />
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-foreground">Other ways to reach us</h2>
          <div className="flex flex-col divide-y divide-border rounded-xl border border-border bg-surface px-5 shadow-sm">
            {CHANNELS.map((channel) => (
              <Link
                key={channel.title}
                href={channel.href}
                target={channel.external ? "_blank" : undefined}
                rel={channel.external ? "noopener noreferrer" : undefined}
                className="flex items-start gap-3 py-5 transition-opacity hover:opacity-80"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${channel.iconBox}`}>
                  {channel.icon}
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-foreground">{channel.title}</span>
                  <span className="text-xs text-muted">{channel.lines[0]}</span>
                  <span className="text-xs text-muted">{channel.lines[1]}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Highlights */}
      <div className="mx-auto w-full max-w-7xl px-6 pb-14">
        <div className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-surface p-6 shadow-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {HIGHLIGHTS.map((item, i) => (
            <div
              key={item.title}
              className={`flex items-start gap-3 py-4 sm:py-0 ${i > 0 ? "sm:pl-6" : ""} ${
                i < HIGHLIGHTS.length - 1 ? "sm:pr-6" : ""
              }`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="text-xs text-muted">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ + help panel */}
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 pb-16 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="text-lg font-semibold text-foreground">Frequently Asked Questions</h2>
          <div className="flex flex-col gap-2.5">
            {FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-border bg-surface px-5 py-4 shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-foreground marker:content-none">
                  {faq.question}
                  <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-muted">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-center gap-3 rounded-xl border border-accent/30 bg-gradient-to-br from-accent/10 via-surface to-surface p-6 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/15 text-accent">
            <ChatIcon className="h-5 w-5" />
          </span>
          <h3 className="text-base font-bold text-foreground">Can&apos;t find what you&apos;re looking for?</h3>
          <p className="text-sm text-muted">
            Our support team is here to help you with any questions you may have.
          </p>
          <Link
            href="mailto:info@webmagicinformatica.com"
            className="mt-1 inline-flex w-fit items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Email Our Team
          </Link>
        </div>
      </div>
    </main>
  );
}
