import { BeakerIcon, BriefcaseIcon, BroadcastIcon, TrophyIcon } from "@/components/ui/icons";
import { AuthIllustration } from "@/components/auth/auth-illustration";

const FEATURES = [
  { icon: <BroadcastIcon className="h-5 w-5" />, title: "Self-paced Courses", description: "Learn anytime, at your own speed" },
  { icon: <BeakerIcon className="h-5 w-5" />, title: "Hands-on Labs", description: "Practice in real cloud environments" },
  { icon: <BriefcaseIcon className="h-5 w-5" />, title: "Exam Prep", description: "Certification tracks for AWS, Azure, GCP and more" },
  { icon: <TrophyIcon className="h-5 w-5" />, title: "Certificates", description: "Share your achievements on LinkedIn" },
];

export function AuthHeroPanel({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="relative hidden p-10 lg:flex lg:flex-1 lg:flex-col lg:justify-between">
      <div className="relative">
        <div className="mb-1 h-1 w-10 rounded-full bg-accent" />
        <p className="max-w-sm text-3xl font-bold tracking-tight text-foreground">{title}</p>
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
