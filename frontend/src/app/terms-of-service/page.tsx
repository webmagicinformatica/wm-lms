import type { Metadata } from "next";
import Link from "next/link";

import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Service",
  description: "Read the terms of service governing use of WebMagic Informatica's platform, courses, and subscriptions.",
  path: "/terms-of-service",
});

export default function TermsOfServicePage() {
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-4xl px-6 py-14">
        <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
          Legal
        </span>
        <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-muted">Last updated: July 13, 2026</p>

        <article className="prose prose-sm dark:prose-invert mt-8 max-w-none">
          <p>
            These Terms of Service (&ldquo;Terms&rdquo;) govern your use of the WebMagic
            Informatica platform (&ldquo;WebMagic&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;),
            including our courses, live instructor-led classrooms, events, learning paths, career
            tracks, certifications, subscriptions, blog, community, and jobs board (together, the
            &ldquo;Platform&rdquo;). By creating an account or using the Platform, you agree to
            these Terms.
          </p>

          <h2>1. Your Account</h2>
          <ul>
            <li>You must provide accurate name, email, and phone number to register.</li>
            <li>Your account is personal to you; you may not share your login credentials or resell access to your account.</li>
            <li>You are responsible for all activity that occurs under your account.</li>
          </ul>

          <h2>2. Enrollment &amp; Classroom Participation</h2>
          <p>
            Courses may be self-paced or delivered as live, cohort-based classrooms with a fixed
            schedule. When you enroll in a classroom, you commit to a specific start date and
            session schedule. <strong>Attending sessions and keeping up with coursework is your
            responsibility</strong> &mdash; enrolling does not guarantee you will complete the
            course, and we are not responsible for outcomes affected by your own availability or
            time management. See our <Link href="/refund-policy">Refund Policy</Link> for how this
            affects refund eligibility.
          </p>

          <h2>3. Subscriptions</h2>
          <p>
            Standard, Premium, and Trial subscription plans grant access to our course catalog and
            related perks as described on the <Link href="/pricing">pricing page</Link> at the
            time of purchase. Paid subscriptions renew automatically each billing period until
            cancelled. You can cancel at any time from your account; cancellation takes effect at
            the end of the current billing period. We may change subscription pricing or features
            going forward; changes will not retroactively alter a period you have already paid for.
          </p>

          <h2>4. Payments</h2>
          <p>
            All payments are processed in INR through our payment partner, Razorpay. Prices shown
            on the Platform are as displayed at checkout, inclusive of any taxes noted there. You
            are responsible for ensuring your payment method is valid and sufficiently funded.
          </p>

          <h2>5. Refunds</h2>
          <p>
            Refund eligibility is governed by our{" "}
            <Link href="/refund-policy">Refund Policy</Link>, which is incorporated into these
            Terms by reference. In short: once a course or classroom has started, purchases are
            non-refundable, including where you are unable to allocate time to complete it.
          </p>

          <h2>6. Certificates</h2>
          <p>
            Completion certificates are issued automatically when you meet a course&apos;s or
            classroom&apos;s stated completion requirements. Certificates reflect completion of
            Platform content only and do not constitute a guarantee of employment, licensure, or
            third-party accreditation unless explicitly stated for that course.
          </p>

          <h2>7. Acceptable Use</h2>
          <p>You agree not to:</p>
          <ul>
            <li>Share, record, redistribute, or resell course content without our written permission.</li>
            <li>Use the Platform for any unlawful purpose, or to harass or abuse other learners, instructors, or staff in community spaces.</li>
            <li>Attempt to circumvent payment, access controls, or security measures.</li>
            <li>Misrepresent your identity or impersonate another person.</li>
          </ul>
          <p>
            We may suspend or terminate accounts that violate these Terms, with or without notice,
            at our discretion.
          </p>

          <h2>8. Intellectual Property</h2>
          <p>
            All course content, videos, materials, and the Platform itself are owned by WebMagic
            Informatica or our instructors/licensors. Enrollment grants you a personal,
            non-transferable license to access the content for your own learning &mdash; not a
            license to copy, distribute, or use it commercially. Tool and certification logos
            displayed on the Platform belong to their respective trademark owners and are used
            for identification purposes only.
          </p>

          <h2>9. Jobs Board</h2>
          <p>
            The jobs board connects learners with third-party hiring and financing partners.
            WebMagic is not the employer for any listed role, does not guarantee interviews or
            placement, and is not responsible for the terms offered by any hiring or financing
            partner.
          </p>

          <h2>10. Disclaimers &amp; Limitation of Liability</h2>
          <p>
            The Platform is provided &ldquo;as is&rdquo;. We do not guarantee that course content
            will be uninterrupted or error-free, or that completing a course will lead to any
            particular outcome (e.g. a job or certification). To the maximum extent permitted by
            law, WebMagic is not liable for indirect, incidental, or consequential damages arising
            from your use of the Platform.
          </p>

          <h2>11. Changes to These Terms</h2>
          <p>
            We may update these Terms from time to time. Continued use of the Platform after a
            change constitutes acceptance of the updated Terms.
          </p>

          <h2>12. Governing Law</h2>
          <p>
            These Terms are governed by the laws of India. Any disputes will be subject to the
            exclusive jurisdiction of the courts in Thane, Maharashtra.
          </p>

          <h2>13. Contact Us</h2>
          <p>
            Questions about these Terms can be sent to{" "}
            <a href="mailto:info@webmagicinformatica.com">info@webmagicinformatica.com</a> or{" "}
            <a href="tel:+917021479126">+91 70214 79126</a>. We are based in Thane, Mumbai, India.
          </p>
        </article>
      </div>
    </main>
  );
}
