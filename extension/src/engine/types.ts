// Shared types. The engine folder never touches Chrome APIs, so it runs in plain Node tests.

export type Weight = "strong" | "medium" | "weak";
export type Layer = "L1" | "L2" | "L3";

export interface Flag {
  /** Number from docs/red-flags.md, for example "2" or "12b". */
  id: string;
  weight: Weight;
  layer: Layer;
  title: string;
  detail?: string;
  /** Words copied from the page. */
  quote?: string;
  /** Shown next to the reason, for example "Advisory provided by Google". */
  credit?: { text: string; url: string };
}

export type Verdict = "bahaya" | "hati-hati" | "aman" | "belum-dikenal";

/** What the content script reports. Never contains anything the user typed. */
export interface PageFeatures {
  title: string;
  headings: string[];
  hasPassword: boolean;
  hasOtp: boolean;
  hasPin: boolean;
  hasCard: boolean;
  hasNik: boolean;
  /** The page has a payment step (pay button, or transfer instructions next to a form). */
  hasPayment: boolean;
  /** Host names that forms with sensitive fields submit to. */
  sensitiveFormHosts: string[];
  apk?: string;
  personalTransfer?: string;
  urgency?: string;
  bigDiscount?: string;
  officialClaim?: string;
  hiddenIframes: number;
  whatsappOnly: boolean;
  isShop: boolean;
  /** The page itself takes loan applications. */
  loanForm: boolean;
  companyNames: string[];
  /** The page offers online gambling (not just writes about it). */
  gambling?: string;
  hasContactOrTerms: boolean;
}

export interface Brand {
  name: string;
  /** Words that identify the brand in an address or a title. */
  tokens: string[];
  domains: string[];
  /** Its other real addresses, such as google.com.my. Trusted, but not used to look for imitations. */
  also?: string[];
}

/** Why we recognise a site. Only "brand" was checked by hand, so the others still get the page checks. */
export type Trust = "brand" | "institution" | "lender" | "official";

/** Official sites confirmed by two public sources, made by tools/official.ts: domain to name. */
export type OfficialSites = Record<string, string>;

export interface LenderList {
  /** The list's own date. Null means no list has been loaded yet. */
  as_of: string | null;
  /** The day someone last looked for a newer list. */
  checked_on: string | null;
  entries: { name: string; brand?: string; domains: string[] }[];
}

/** One outside source. "off" = not set up or switched off, "error" = could not be reached. */
export type SourceState = "clean" | "listed" | "off" | "error" | "skipped";

export interface SourceResult {
  state: SourceState;
  detail?: string;
}

export type SourceId = "phishing" | "trustpositif" | "safebrowsing" | "webrisk" | "openphish";
