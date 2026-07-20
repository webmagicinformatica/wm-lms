import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/app/reset-password/reset-password-form";

// Single-use token flow -- no SEO value.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
