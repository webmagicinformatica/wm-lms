/**
 * Certification vendors, used to group certification tracks on
 * /certifications (anchored sections `#aws`, `#azure`...) and in the site
 * menu's "Certifications & mock tests" column. Tracks are matched by title
 * first (titles start with the vendor name), then by their linked cert names.
 */
export const CERT_VENDORS = [
  { id: "aws", name: "AWS", longName: "AWS", match: /\b(aws|amazon)\b/i },
  { id: "azure", name: "Azure", longName: "Microsoft Azure", match: /\b(azure|microsoft)\b/i },
  { id: "google-cloud", name: "Google Cloud", longName: "Google Cloud", match: /\b(google|gcp)\b/i },
  { id: "kubernetes", name: "Kubernetes", longName: "Kubernetes (CNCF)", match: /\b(kubernetes|cka|ckad|cks|kcna|cncf)\b/i },
  { id: "hashicorp", name: "HashiCorp", longName: "HashiCorp", match: /\b(hashicorp|terraform|vault|consul)\b/i },
] as const;

export const OTHER_VENDOR = { id: "other", name: "Other", longName: "Other certifications" } as const;

/** Vendor id of a certification track; anything unmatched is "other". */
export function certVendorOf(title: string, certNames: string[] = []): string {
  const text = `${title} ${certNames.join(" ")}`;
  return (
    CERT_VENDORS.find((v) => v.match.test(title))?.id ??
    CERT_VENDORS.find((v) => v.match.test(text))?.id ??
    OTHER_VENDOR.id
  );
}
