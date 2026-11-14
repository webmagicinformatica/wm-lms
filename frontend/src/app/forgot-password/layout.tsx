import type { Metadata } from "next";

import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Reset Your Password",
    description: "Forgot your WebMagic Informatica password? Enter your email and we'll send you a reset link.",
    path: "/forgot-password",
  }),
  robots: { index: false, follow: true },
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
