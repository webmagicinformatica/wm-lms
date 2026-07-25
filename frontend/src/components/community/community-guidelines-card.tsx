import { CheckCircleIcon } from "@/components/ui/icons";

const GUIDELINES = [
  "Be respectful and inclusive",
  "Search before you post",
  "No spam or self-promotion",
  "Help others and share knowledge",
];

export function CommunityGuidelinesCard() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <h3 className="font-semibold text-foreground">Community Guidelines</h3>
      <ul className="flex flex-col gap-2 text-sm text-muted">
        {GUIDELINES.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
