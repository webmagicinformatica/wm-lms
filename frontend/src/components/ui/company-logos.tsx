type LogoProps = { className?: string };

/** Real logo files (supplied by the business owner) live in
 * public/marketing/logos/. No per-logo chip/box -- instead every logo shares
 * a fixed-size bounding box (see AlumniLogoSlot) so they all read at the same
 * scale despite each PNG having a different native aspect ratio. Several of
 * these are solid black/dark-navy PNGs that would disappear against a dark
 * page background, so the whole strip (not each logo individually) sits on
 * one shared light band -- see the alumni section in app/page.tsx. */

function ImageLogo({ src, alt, className = "h-10" }: LogoProps & { src: string; alt: string }) {
  return (
    // Dark theme: force every logo (whatever its original brand colors) to a
    // clean white silhouette via brightness(0) invert(1) -- several of these
    // are solid black wordmarks that would otherwise vanish against a dark
    // page background, and there's no per-pixel way to recolor just the
    // "ink" of a flattened PNG, so the whole mark goes monochrome in dark
    // mode. Standard treatment for logo strips sitting directly on the page
    // background instead of their own light card.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={`w-auto object-contain dark:brightness-0 dark:invert ${className}`} />
  );
}

export function AwsLogo({ className = "h-10" }: LogoProps) {
  return <ImageLogo src="/marketing/logos/aws.png" alt="AWS" className={className} />;
}

export function MicrosoftLogo({ className = "h-10" }: LogoProps) {
  return <ImageLogo src="/marketing/logos/microsoft.png" alt="Microsoft" className={className} />;
}

export function IbmLogo({ className = "h-10" }: LogoProps) {
  return <ImageLogo src="/marketing/logos/ibm.png" alt="IBM" className={className} />;
}

export function AccentureLogo({ className = "h-10" }: LogoProps) {
  return <ImageLogo src="/marketing/logos/accenture.png" alt="Accenture" className={className} />;
}

export function JpMorganLogo({ className = "h-10" }: LogoProps) {
  return <ImageLogo src="/marketing/logos/jpmorgan.png" alt="J.P. Morgan" className={className} />;
}

/** Fixed-size bounding box every logo renders inside, so mismatched native
 * aspect ratios (a wide wordmark vs. a squarer mark) all end up the same
 * visual size instead of the tallest/widest logo dominating the row. */
export function AlumniLogoSlot({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-14 w-36 items-center justify-center">
      {children}
    </div>
  );
}

/** Every logo file we have, by key. Which ones show, and in what order, is
 * chosen in Admin > Website & SEO > Homepage (homepage_settings.alumni_logos;
 * keys must match backend models/homepage_settings.py ALUMNI_LOGO_KEYS). */
export const ALUMNI_COMPANY_LOGOS = [
  { key: "aws", name: "AWS", Logo: AwsLogo },
  { key: "microsoft", name: "Microsoft", Logo: MicrosoftLogo },
  { key: "ibm", name: "IBM", Logo: IbmLogo },
  { key: "accenture", name: "Accenture", Logo: AccentureLogo },
  { key: "jpmorgan", name: "JP Morgan", Logo: JpMorganLogo },
];

/** The chosen logos, in the admin's order (unknown keys skipped). */
export function alumniLogos(keys: string[]) {
  return keys.flatMap((key) => ALUMNI_COMPANY_LOGOS.filter((l) => l.key === key));
}
