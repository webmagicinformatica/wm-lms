import { CheckCircleIcon, XCircleIcon } from "@/components/ui/icons";

const TONES = {
  error: {
    border: "border-l-danger",
    icon: "text-danger",
  },
  success: {
    border: "border-l-success",
    icon: "text-success",
  },
} as const;

/**
 * Inline flash message for ?error= / ?notice= redirects from admin Server
 * Actions. Same look as the toast cards (surface card, coloured left rule),
 * so inline and toast feedback read as one system in light and dark.
 * Errors are role="alert", notices role="status".
 */
export function AdminNotice({
  tone,
  children,
  className = "",
}: {
  tone: "error" | "success";
  children: React.ReactNode;
  className?: string;
}) {
  const styles = TONES[tone];
  const Icon = tone === "error" ? XCircleIcon : CheckCircleIcon;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-lg border border-l-4 border-border bg-surface p-3 text-sm text-foreground ${styles.border} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${styles.icon}`} />
      <p className="min-w-0 flex-1 break-words">{children}</p>
    </div>
  );
}
