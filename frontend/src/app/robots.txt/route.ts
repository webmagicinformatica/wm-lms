import { apiFetch } from "@/lib/api-client";
import { SeoSettings } from "@/lib/types";

export async function GET() {
  const seo = await apiFetch<SeoSettings>("/api/public/seo-settings");

  return new Response(seo.robots_txt, {
    headers: { "Content-Type": "text/plain" },
  });
}
