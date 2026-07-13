import "server-only";

import fs from "fs";
import path from "path";

const MARKETING_DIR = path.join(process.cwd(), "public", "marketing");
const EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

/**
 * Looks for a real image file under the mounted public/marketing volume
 * (see frontend/public/marketing/README.md) and returns its public URL path
 * if found, or null if it hasn't been supplied yet.
 *
 * Reusable for any image slot, not just the homepage hero -- e.g.
 * findStaticImage("about-team") checks for about-team.{jpg,png,webp} at the
 * root of the mounted folder; findStaticImage("hero", "sections") checks
 * public/marketing/sections/hero.{jpg,png,webp} for per-section organization
 * once there are enough images to need subfolders.
 */
export function findStaticImage(basename: string, subdir = ""): string | null {
  const dir = subdir ? path.join(MARKETING_DIR, subdir) : MARKETING_DIR;
  const urlDir = subdir ? `/marketing/${subdir}` : "/marketing";

  for (const ext of EXTENSIONS) {
    if (fs.existsSync(path.join(dir, `${basename}.${ext}`))) {
      return `${urlDir}/${basename}.${ext}`;
    }
  }
  return null;
}
