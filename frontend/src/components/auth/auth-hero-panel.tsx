import { BeakerIcon, BriefcaseIcon, BroadcastIcon, TrophyIcon } from "@/components/ui/icons";
import { AuthIllustration } from "@/components/auth/auth-illustration";

const FEATURES = [
  { icon: <BroadcastIcon className="h-5 w-5" />, title: "Live & Interactive", description: "Learn from industry experts in real-time" },
  { icon: <BeakerIcon className="h-5 w-5" />, title: "Hands-on Labs", description: "Practice in real environments" },
  { icon: <BriefcaseIcon className="h-5 w-5" />, title: "Career Guidance", description: "Resume, LinkedIn, interview prep" },
  { icon: <TrophyIcon className="h-5 w-5" />, title: "Career Support", description: "Get guidance and support to grow faster" },
];

export function AuthHeroPanel({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="relative hidden p-10 lg:flex lg:flex-1 lg:flex-col lg:justify-between">
      <div className="relative">
        <div className="mb-1 h-1 w-10 rounded-full bg-accent" />
        <h1 className="max-w-sm text-3xl font-bold tracking-tight text-foreground">{title}</h1>
        <p className="mt-3 max-w-sm text-sm text-muted">{subtitle}</p>

        <ul className="mt-8 flex flex-col gap-4">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-accent">
                {feature.icon}
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">{feature.title}</span>
                <span className="block text-xs text-muted">{feature.description}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-10 flex justify-center">
        <AuthIllustration />
      </div>
    </div>
  );
}
