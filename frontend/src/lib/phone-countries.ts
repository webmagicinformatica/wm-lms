import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js/min";

export type PhoneCountry = {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
};

// Static, not `Intl.DisplayNames(...).of(code)` computed at runtime: this
// list backs SSR'd <option> content that must byte-match the client's first
// render. Node's bundled ICU/CLDR data and a browser's can genuinely
// disagree on the current name for a region (observed: Node returned
// "Falkland Islands (Islas Malvinas)", Chromium returned "Falkland
// Islands") — React throws a hydration-mismatch error the moment SSR and
// client output differ by even one option's text. Baking the names in
// removes that runtime dependency entirely. Generated once via
// `Intl.DisplayNames(['en'], {type:'region'}).of(code)` for every code
// `libphonenumber-js` knows about — regenerate the same way if the country
// list ever needs to grow.
const COUNTRY_NAMES: Record<string, string> = {
  AC: "Ascension Island",
  AD: "Andorra",
  AE: "United Arab Emirates",
  AF: "Afghanistan",
  AG: "Antigua & Barbuda",
  AI: "Anguilla",
  AL: "Albania",
  AM: "Armenia",
  AO: "Angola",
  AR: "Argentina",
  AS: "American Samoa",
  AT: "Austria",
  AU: "Australia",
  AW: "Aruba",
  AX: "Åland Islands",
  AZ: "Azerbaijan",
  BA: "Bosnia & Herzegovina",
  BB: "Barbados",
  BD: "Bangladesh",
  BE: "Belgium",
  BF: "Burkina Faso",
  BG: "Bulgaria",
  BH: "Bahrain",
  BI: "Burundi",
  BJ: "Benin",
  BL: "St. Barthélemy",
  BM: "Bermuda",
  BN: "Brunei",
  BO: "Bolivia",
  BQ: "Caribbean Netherlands",
  BR: "Brazil",
  BS: "Bahamas",
  BT: "Bhutan",
  BW: "Botswana",
  BY: "Belarus",
  BZ: "Belize",
  CA: "Canada",
  CC: "Cocos (Keeling) Islands",
  CD: "Congo - Kinshasa",
  CF: "Central African Republic",
  CG: "Congo - Brazzaville",
  CH: "Switzerland",
  CI: "Côte d’Ivoire",
  CK: "Cook Islands",
  CL: "Chile",
  CM: "Cameroon",
  CN: "China",
  CO: "Colombia",
  CR: "Costa Rica",
  CU: "Cuba",
  CV: "Cape Verde",
  CW: "Curaçao",
  CX: "Christmas Island",
  CY: "Cyprus",
  CZ: "Czechia",
  DE: "Germany",
  DJ: "Djibouti",
  DK: "Denmark",
  DM: "Dominica",
  DO: "Dominican Republic",
  DZ: "Algeria",
  EC: "Ecuador",
  EE: "Estonia",
  EG: "Egypt",
  EH: "Western Sahara",
  ER: "Eritrea",
  ES: "Spain",
  ET: "Ethiopia",
  FI: "Finland",
  FJ: "Fiji",
  FK: "Falkland Islands",
  FM: "Micronesia",
  FO: "Faroe Islands",
  FR: "France",
  GA: "Gabon",
  GB: "United Kingdom",
  GD: "Grenada",
  GE: "Georgia",
  GF: "French Guiana",
  GG: "Guernsey",
  GH: "Ghana",
  GI: "Gibraltar",
  GL: "Greenland",
  GM: "Gambia",
  GN: "Guinea",
  GP: "Guadeloupe",
  GQ: "Equatorial Guinea",
  GR: "Greece",
  GT: "Guatemala",
  GU: "Guam",
  GW: "Guinea-Bissau",
  GY: "Guyana",
  HK: "Hong Kong SAR China",
  HN: "Honduras",
  HR: "Croatia",
  HT: "Haiti",
  HU: "Hungary",
  ID: "Indonesia",
  IE: "Ireland",
  IL: "Israel",
  IM: "Isle of Man",
  IN: "India",
  IO: "British Indian Ocean Territory",
  IQ: "Iraq",
  IR: "Iran",
  IS: "Iceland",
  IT: "Italy",
  JE: "Jersey",
  JM: "Jamaica",
  JO: "Jordan",
  JP: "Japan",
  KE: "Kenya",
  KG: "Kyrgyzstan",
  KH: "Cambodia",
  KI: "Kiribati",
  KM: "Comoros",
  KN: "St. Kitts & Nevis",
  KP: "North Korea",
  KR: "South Korea",
  KW: "Kuwait",
  KY: "Cayman Islands",
  KZ: "Kazakhstan",
  LA: "Laos",
  LB: "Lebanon",
  LC: "St. Lucia",
  LI: "Liechtenstein",
  LK: "Sri Lanka",
  LR: "Liberia",
  LS: "Lesotho",
  LT: "Lithuania",
  LU: "Luxembourg",
  LV: "Latvia",
  LY: "Libya",
  MA: "Morocco",
  MC: "Monaco",
  MD: "Moldova",
  ME: "Montenegro",
  MF: "St. Martin",
  MG: "Madagascar",
  MH: "Marshall Islands",
  MK: "North Macedonia",
  ML: "Mali",
  MM: "Myanmar (Burma)",
  MN: "Mongolia",
  MO: "Macao SAR China",
  MP: "Northern Mariana Islands",
  MQ: "Martinique",
  MR: "Mauritania",
  MS: "Montserrat",
  MT: "Malta",
  MU: "Mauritius",
  MV: "Maldives",
  MW: "Malawi",
  MX: "Mexico",
  MY: "Malaysia",
  MZ: "Mozambique",
  NA: "Namibia",
  NC: "New Caledonia",
  NE: "Niger",
  NF: "Norfolk Island",
  NG: "Nigeria",
  NI: "Nicaragua",
  NL: "Netherlands",
  NO: "Norway",
  NP: "Nepal",
  NR: "Nauru",
  NU: "Niue",
  NZ: "New Zealand",
  OM: "Oman",
  PA: "Panama",
  PE: "Peru",
  PF: "French Polynesia",
  PG: "Papua New Guinea",
  PH: "Philippines",
  PK: "Pakistan",
  PL: "Poland",
  PM: "St. Pierre & Miquelon",
  PR: "Puerto Rico",
  PS: "Palestinian Territories",
  PT: "Portugal",
  PW: "Palau",
  PY: "Paraguay",
  QA: "Qatar",
  RE: "Réunion",
  RO: "Romania",
  RS: "Serbia",
  RU: "Russia",
  RW: "Rwanda",
  SA: "Saudi Arabia",
  SB: "Solomon Islands",
  SC: "Seychelles",
  SD: "Sudan",
  SE: "Sweden",
  SG: "Singapore",
  SH: "St. Helena",
  SI: "Slovenia",
  SJ: "Svalbard & Jan Mayen",
  SK: "Slovakia",
  SL: "Sierra Leone",
  SM: "San Marino",
  SN: "Senegal",
  SO: "Somalia",
  SR: "Suriname",
  SS: "South Sudan",
  ST: "São Tomé & Príncipe",
  SV: "El Salvador",
  SX: "Sint Maarten",
  SY: "Syria",
  SZ: "Eswatini",
  TA: "Tristan da Cunha",
  TC: "Turks & Caicos Islands",
  TD: "Chad",
  TG: "Togo",
  TH: "Thailand",
  TJ: "Tajikistan",
  TK: "Tokelau",
  TL: "Timor-Leste",
  TM: "Turkmenistan",
  TN: "Tunisia",
  TO: "Tonga",
  TR: "Türkiye",
  TT: "Trinidad & Tobago",
  TV: "Tuvalu",
  TW: "Taiwan",
  TZ: "Tanzania",
  UA: "Ukraine",
  UG: "Uganda",
  US: "United States",
  UY: "Uruguay",
  UZ: "Uzbekistan",
  VA: "Vatican City",
  VC: "St. Vincent & Grenadines",
  VE: "Venezuela",
  VG: "British Virgin Islands",
  VI: "U.S. Virgin Islands",
  VN: "Vietnam",
  VU: "Vanuatu",
  WF: "Wallis & Futuna",
  WS: "Samoa",
  XK: "Kosovo",
  YE: "Yemen",
  YT: "Mayotte",
  ZA: "South Africa",
  ZM: "Zambia",
  ZW: "Zimbabwe",
};

// Regional indicator symbols: each ISO 3166-1 alpha-2 letter maps to a
// Unicode codepoint that renders as a flag emoji when paired, e.g. "IN" ->
// 🇮🇳. Pure code-point arithmetic (no ICU involved), safe to compute at
// runtime — unlike the names above, it can't disagree between server and
// client.
function flagEmoji(countryCode: string): string {
  return countryCode
    .toUpperCase()
    .replace(/./g, (letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)));
}

export const PHONE_COUNTRIES: PhoneCountry[] = getCountries()
  .map((code) => ({
    code,
    name: COUNTRY_NAMES[code] ?? code,
    dialCode: getCountryCallingCode(code),
    flag: flagEmoji(code),
  }))
  // Plain code-unit comparison, not localeCompare: guarantees the exact
  // same order on every engine (V8-in-Node vs V8-in-Chromium included),
  // which matters because this ordering ends up in SSR'd <option> markup
  // that must hydration-match the client's own render of this same list.
  .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

const COUNTRIES_BY_CODE = new Map(PHONE_COUNTRIES.map((c) => [c.code, c]));

export function getPhoneCountry(code: string): PhoneCountry | undefined {
  return COUNTRIES_BY_CODE.get(code as CountryCode);
}

const DEFAULT_COUNTRY: CountryCode = "IN";

/**
 * Fallback default country using only signals available without a network
 * call: the browser's negotiated locale region subtag. This is NOT reliable
 * as the primary signal — it reflects OS/browser *language* settings, not
 * physical location (e.g. a browser set to "English (US)" resolves to "US"
 * regardless of where the person actually is, which is exactly the bug
 * report that led to adding detectCountryByIP below). Kept only as a
 * fallback for when the IP lookup fails/times out. Falls back further to
 * India (this business's home market) if the locale has no region or isn't
 * one we have a dial code for.
 */
export function detectDefaultCountry(): CountryCode {
  if (typeof navigator === "undefined") return DEFAULT_COUNTRY;

  const candidates = navigator.languages && navigator.languages.length > 0 ? navigator.languages : [navigator.language];

  for (const locale of candidates) {
    if (!locale) continue;
    try {
      const region = new Intl.Locale(locale).maximize().region;
      if (region && COUNTRIES_BY_CODE.has(region as CountryCode)) {
        return region as CountryCode;
      }
    } catch {
      // Intl.Locale can throw on malformed locale strings — ignore and try the next candidate.
    }
  }

  return DEFAULT_COUNTRY;
}

/**
 * Real auto-detect: looks up the country for the browser's actual public IP
 * via geojs.io (free, no API key, CORS-enabled, no meaningful rate limit —
 * unlike ipapi.co, which 429s almost immediately on shared/sandbox IPs).
 * Returns null on any failure (offline, blocked, timeout, unrecognized
 * country) so the caller can fall back to detectDefaultCountry().
 */
export async function detectCountryByIP(): Promise<CountryCode | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch("https://get.geojs.io/v1/ip/country.json", {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) return null;

    const data = (await response.json()) as { country?: string };
    const code = data.country?.toUpperCase();
    return code && COUNTRIES_BY_CODE.has(code as CountryCode) ? (code as CountryCode) : null;
  } catch {
    return null;
  }
}
