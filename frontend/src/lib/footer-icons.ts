import {
  CloudIcon,
  CodeIcon,
  GithubIcon,
  GlobeIcon,
  GraduationCapIcon,
  LinkedinIcon,
  ShieldCheckIcon,
  StarIcon,
  UsersIcon,
  XSocialIcon,
  YoutubeIcon,
} from "@/components/ui/icons";

// Split out from site-footer.tsx (a Server Component that imports the
// server-only apiFetch) so the admin editor Client Components can import
// just these icon maps without pulling that server-only chain into the
// client bundle.

export const HIGHLIGHT_STAT_ICON_MAP: Record<string, typeof CloudIcon> = {
  "graduation-cap": GraduationCapIcon,
  code: CodeIcon,
  users: UsersIcon,
  "shield-check": ShieldCheckIcon,
  star: StarIcon,
  globe: GlobeIcon,
};

export const FOOTER_ICON_KEYS = Object.keys(HIGHLIGHT_STAT_ICON_MAP);

export const SOCIAL_ICON_MAP: Record<string, typeof CloudIcon> = {
  linkedin: LinkedinIcon,
  youtube: YoutubeIcon,
  x: XSocialIcon,
  github: GithubIcon,
};

export const FOOTER_SOCIAL_PLATFORMS = Object.keys(SOCIAL_ICON_MAP);
