import { apiFetch } from "@/lib/api-client";
import { robotsWithSitemap } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { SeoSettings } from "@/lib/types";

export async function GET() {
  const seo = await apiFetch<SeoSettings>("/api/public/seo-settings");

  return new Response(robotsWithSitemap(seo.robots_txt ?? "", getSiteUrl()), {
    headers: { "Content-Type": "text/plain" },
  });
}
