export function getSiteUrl(): string {
  return (process.env.SITE_URL ?? "https://webmagicinformatica.com").replace(/\/$/, "");
}
