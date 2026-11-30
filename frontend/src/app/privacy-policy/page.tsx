import type { Metadata } from "next";

import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: "Read WebMagic Informatica's privacy policy covering what information we collect and how it's used.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-4xl px-6 py-14">
        <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
          Legal
        </span>
        <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-muted">Last updated: November 30, 2026</p>

        <article className="prose prose-sm dark:prose-invert mt-8 max-w-none">
          <p>
            WebMagic Informatica (&ldquo;WebMagic&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or
            &ldquo;our&rdquo;) operates an online learning platform offering courses, live
            instructor-led classrooms, events, learning paths, career tracks, certifications, a
            blog, community features, and a jobs board (together, the &ldquo;Platform&rdquo;).
            This Privacy Policy explains what information we collect, how we use it, and the
            choices you have. By using the Platform, you agree to the practices described here.
          </p>

          <h2>1. Information We Collect</h2>
          <p>We collect the following categories of information:</p>
          <ul>
            <li>
              <strong>Account information</strong> &mdash; name, email address, and phone number.
              Phone number is mandatory for students before they can browse or enroll, and is used
              for enrollment confirmations, classroom scheduling updates, and support.
            </li>
            <li>
              <strong>Sign-in data</strong> &mdash; if you sign in with Google, we receive your
              name, email address, and profile photo from Google. We do not receive your Google
              password.
            </li>
            <li>
              <strong>Enrollment and usage data</strong> &mdash; courses and classrooms you enroll
              in, lesson and quiz progress, certificates earned, ratings/reviews you leave,
              bookmarks, achievements, and leaderboard activity.
            </li>
            <li>
              <strong>Payment information</strong> &mdash; course, classroom, and subscription
              payments are processed by our payment partner, Razorpay. We do not store your card,
              UPI, or bank account details on our servers &mdash; we retain only the transaction
              ID, amount, and status needed for order records and support.
            </li>
            <li>
              <strong>Job board and profile data</strong> &mdash; if you choose to build a
              candidate profile or apply to a job listing, we collect the details you voluntarily
              provide (resume, skills, experience).
            </li>
            <li>
              <strong>Communications</strong> &mdash; messages you send us via the contact form,
              email, or WhatsApp, and community posts you make.
            </li>
            <li>
              <strong>Technical data</strong> &mdash; IP address, browser/device type, and pages
              visited, collected automatically via cookies and similar technologies.
            </li>
          </ul>

          <h2>2. How We Use Your Information</h2>
          <ul>
            <li>To create and manage your account, and verify your identity.</li>
            <li>To process enrollments, subscriptions, and payments, and to send receipts.</li>
            <li>To deliver course content, track progress, and issue completion certificates.</li>
            <li>
              To communicate with you about classroom schedules, live session reminders, updates
              to courses you&apos;re enrolled in, and support requests.
            </li>
            <li>To operate community, leaderboard, and jobs board features you choose to use.</li>
            <li>To send newsletters or promotional updates, where you have opted in.</li>
            <li>To maintain the security of the Platform and prevent fraud or abuse.</li>
            <li>To improve our courses, content, and user experience.</li>
          </ul>

          <h2>3. How We Share Your Information</h2>
          <p>We do not sell your personal information. We share it only with:</p>
          <ul>
            <li>
              <strong>Razorpay</strong>, to process payments and recurring subscription billing.
            </li>
            <li>
              <strong>Google</strong>, to authenticate you if you choose Google sign-in, and to
              show advertising through Google AdSense (see &ldquo;Advertising&rdquo; below).
            </li>
            <li>
              <strong>Instructors</strong> of a classroom or course you&apos;re enrolled in, to the
              extent needed to run that classroom (e.g. your name and progress).
            </li>
            <li>
              <strong>Hiring or financing partners</strong>, only if you actively apply through
              our jobs board or a financing option and consent to sharing your details with that
              specific partner.
            </li>
            <li>Service providers who help us host and operate the Platform, under confidentiality obligations.</li>
            <li>Law enforcement or regulators, where required by law.</li>
          </ul>

          <h2>4. Cookies</h2>
          <p>
            We use cookies to keep you signed in, remember your preferences, and understand how
            the Platform is used. You can control cookies through your browser settings; disabling
            them may affect some Platform features (such as staying logged in).
          </p>
          <p>Two of our own cookies are worth naming:</p>
          <ul>
            <li>
              <strong>wm_aid</strong>: a random id, kept for 180 days, used only to count clicks on our
              Get Premium buttons so we can tell which ones help. We store it only in scrambled
              (hashed) form, never together with your IP address or browser details. Because it lasts
              across days, it lets us count the same visitor&apos;s clicks on different days as one
              person.
            </li>
            <li>
              <strong>wm_device</strong>: set only for staff (admins and instructors) when they sign in,
              so we can email them when their account is used from a new device.
            </li>
          </ul>

          <h3>Advertising</h3>
          <p>
            We show ads on the Platform through Google AdSense, which helps keep our courses free.
            Third-party vendors, including Google, use cookies to serve ads based on your prior
            visits to this website or other websites. Google&apos;s use of advertising cookies
            enables it and its partners to serve ads to you based on your visit to this site
            and/or other sites on the Internet.
          </p>
          <p>
            You may opt out of personalized advertising by visiting{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
              Google Ads Settings
            </a>
            , or opt out of some third-party vendors&apos; use of cookies for personalized
            advertising at{" "}
            <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer">
              www.aboutads.info
            </a>
            . To learn more, see{" "}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
            >
              how Google uses information from sites that use its services
            </a>
            . Where the law requires it (for example in the European Economic Area, the UK and
            Switzerland), we ask for your consent before personalized ads are shown.
          </p>

          <h2>5. Data Security</h2>
          <p>
            We use reasonable technical and organizational measures to protect your information.
            No method of transmission or storage is completely secure, and we cannot guarantee
            absolute security.
          </p>

          <h2>6. Data Retention</h2>
          <p>
            We retain your account and enrollment data for as long as your account is active, and
            for a reasonable period afterward to comply with legal, accounting, or dispute-resolution
            requirements. You may request deletion as described below.
          </p>

          <h2>7. Your Rights</h2>
          <p>
            You may request access to, correction of, or deletion of your personal information by
            emailing{" "}
            <a href="mailto:info@webmagicinformatica.com">info@webmagicinformatica.com</a>. Note
            that we may retain limited records (e.g. payment history) where required for legal or
            accounting purposes even after a deletion request.
          </p>

          <h2>8. Children&apos;s Privacy</h2>
          <p>
            The Platform is intended for learners aged 16 and above. We do not knowingly collect
            personal information from children under 16. If you believe a child has provided us
            information, contact us and we will remove it.
          </p>

          <h2>9. Third-Party Links</h2>
          <p>
            The Platform may link to third-party sites (e.g. tool/certification providers, hiring
            partners, community links). We are not responsible for the privacy practices of those
            sites.
          </p>

          <h2>10. Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. Material changes will be reflected
            by an updated &ldquo;Last updated&rdquo; date on this page.
          </p>

          <h2>11. Contact Us</h2>
          <p>
            Questions about this Privacy Policy can be sent to{" "}
            <a href="mailto:info@webmagicinformatica.com">info@webmagicinformatica.com</a> or{" "}
            <a href="tel:+917021479126">+91 70214 79126</a>. We are based in Thane, Mumbai, India.
          </p>
        </article>
      </div>
    </main>
  );
}
