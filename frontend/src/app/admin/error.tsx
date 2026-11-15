"use client";

import { DashboardError } from "@/components/dashboard-error";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return <DashboardError error={error} retry={unstable_retry} homeHref="/admin" homeLabel="Admin dashboard" />;
}
