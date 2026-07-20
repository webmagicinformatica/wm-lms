import type { Metadata } from "next";

import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Sign Up",
  description:
    "Create a free WebMagic Informatica account to start learning Cloud, DevOps, and AI with live instructor-led courses.",
  path: "/signup",
});

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
