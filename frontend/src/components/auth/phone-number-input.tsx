"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { isValidPhoneNumber, type CountryCode } from "libphonenumber-js/min";

import { PHONE_COUNTRIES, detectCountryByIP, detectDefaultCountry, getPhoneCountry } from "@/lib/phone-countries";
import { ChevronDownIcon } from "@/components/ui/icons";

type PhoneNumberInputProps = {
  name: string;
  /** Pass `null` to omit the label entirely (e.g. when the surrounding form
   * already conveys the field's purpose via placeholder-only siblings, like
   * "Your name" / "Your email"). Omitting the prop keeps the default label. */
  label?: string | null;
  required?: boolean;
  /** Existing number in E.164 form (e.g. "+919876543210"), for pre-filling an edit form. */
  defaultValue?: string | null;
};

function splitE164(value: string | null | undefined): { country: CountryCode; national: string } | null {
  if (!value) return null;
  const match = PHONE_COUNTRIES
    // Longest dial code first so e.g. "+1242" (Bahamas) isn't mis-split as "+1" (US) + "242...".
    .slice()
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((c) => value.startsWith(`+${c.dialCode}`));
  if (!match) return null;
  return { country: match.code, national: value.slice(match.dialCode.length + 1) };
}

export function PhoneNumberInput({
  name,
  label = "Mobile Number",
  required,
  defaultValue,
}: PhoneNumberInputProps) {
  const id = useId();
  const parsedDefault = useMemo(() => splitE164(defaultValue), [defaultValue]);

  const [country, setCountry] = useState<CountryCode>(parsedDefault?.country ?? "IN");
  const [national, setNational] = useState(parsedDefault?.national ?? "");
  const [touched, setTouched] = useState(false);
  const userChangedCountry = useRef(false);

  // Auto-detect on mount rather than at initial useState so the server-
  // rendered and first client render match (avoids a hydration mismatch);
  // skipped entirely if we already have a number to edit. Leads with a real
  // IP-based lookup (locale/language settings aren't location — a browser
  // set to "English (US)" resolves to "US" regardless of where the person
  // actually is), falling back to the locale guess only if that network
  // call fails. Bails without touching state if the user has already
  // picked a country manually by the time the lookup resolves.
  useEffect(() => {
    if (parsedDefault) return;
    let cancelled = false;

    detectCountryByIP().then((geoCountry) => {
      if (cancelled || userChangedCountry.current) return;
      setCountry(geoCountry ?? detectDefaultCountry());
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCountry = getPhoneCountry(country);
  const dialCode = selectedCountry?.dialCode ?? "";
  const digits = national.replace(/\D/g, "");
  const combined = digits ? `+${dialCode}${digits}` : "";
  const isValid = digits.length === 0 || isValidPhoneNumber(combined, country);

  return (
    <div className="flex flex-col gap-1.5">
      {label !== null && (
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="flex items-stretch overflow-hidden rounded-md border border-border bg-surface focus-within:border-accent">
        <div className="relative shrink-0 border-r border-border">
          <select
            aria-label="Country code"
            value={country}
            onChange={(event) => {
              userChangedCountry.current = true;
              setCountry(event.target.value as CountryCode);
            }}
            // The dropdown popup is OS-chrome, not page DOM -- it follows the
            // OS's own light/dark setting, not this site's theme toggle.
            // Forcing color-scheme:light here decouples the popup's
            // background from that, so the fixed dark option text below is
            // always legible instead of occasionally landing as
            // light-on-light or dark-on-dark depending on what the OS is set
            // to independently of the site's own theme.
            style={{ colorScheme: "light" }}
            className="h-full w-20 appearance-none bg-transparent py-2 pl-2 pr-5 text-transparent focus:outline-none"
          >
            {PHONE_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code} className="text-slate-900">
                {c.flag} +{c.dialCode} {c.name}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-0.5 pl-2 pr-4 text-xs text-foreground sm:text-sm">
            {selectedCountry?.flag} +{dialCode}
          </span>
          <ChevronDownIcon className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
        </div>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          value={national}
          onChange={(event) => setNational(event.target.value)}
          onBlur={() => setTouched(true)}
          required={required}
          className="w-full min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-foreground placeholder:text-muted focus:outline-none"
        />
      </div>
      {touched && digits.length > 0 && !isValid && (
        <p className="text-xs text-red-600">That doesn&apos;t look like a valid number for +{dialCode}.</p>
      )}
      <input type="hidden" name={name} value={combined} />
    </div>
  );
}
