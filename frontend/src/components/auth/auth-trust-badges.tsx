import { DevicesIcon, ShieldCheckIcon, TrophyIcon } from "@/components/ui/icons";

const BADGES = [
  { icon: <ShieldCheckIcon className="h-5 w-5" />, title: "Secure & Private", description: "Your data is safe with us" },
  { icon: <TrophyIcon className="h-5 w-5" />, title: "Quality Content", description: "Curated by industry professionals" },
  { icon: <DevicesIcon className="h-5 w-5" />, title: "Learn Anywhere", description: "Access on mobile, tablet & desktop" },
];

export function AuthTrustBadges() {
  return (
    <div className="grid grid-cols-3 gap-4 rounded-xl border border-border bg-surface p-4 text-center">
      {BADGES.map((badge) => (
        <div key={badge.title} className="flex flex-col items-center gap-1.5">
          <span className="text-accent">{badge.icon}</span>
          <span className="text-xs font-semibold text-foreground">{badge.title}</span>
          <span className="hidden text-[11px] leading-tight text-muted sm:block">{badge.description}</span>
        </div>
      ))}
    </div>
  );
}
