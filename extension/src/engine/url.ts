// Address checks: real domain, verified list, lookalikes. Rules only, no AI.
import { parse } from "tldts";
import punycode from "punycode/punycode.js";
import type { Brand } from "./types.ts";

export interface Site {
  url: string;
  /** As in the address, punycode form. */
  host: string;
  /** Host with punycode decoded, for display and comparison. */
  unicodeHost: string;
  /** Registrable domain. For hosting platforms this is the user's own part (toko.blogspot.com). */
  domain: string;
  /** Registrable name without its suffix, decoded: "bankmandiri" for bankmandiri.co.id. */
  label: string;
  /** True on platforms where anyone can publish, such as blogspot.com. */
  hosted: boolean;
}

export function parseSite(url: string): Site | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  const p = parse(host, { allowPrivateDomains: true });
  if (p.isIp || !p.domain || !(p.isIcann || p.isPrivate)) return null;
  return {
    url,
    host,
    unicodeHost: punycode.toUnicode(host),
    domain: p.domain,
    label: punycode.toUnicode(p.domainWithoutSuffix ?? ""),
    hosted: Boolean(p.isPrivate),
  };
}

export function isUnder(host: string, domain: string): boolean {
  return host === domain || host.endsWith("." + domain);
}

export function findVerified(site: Site, brands: Brand[]): Brand | undefined {
  // Every domain we list is exact, so toko.blogspot.com can't inherit trust from anything.
  return brands.find((b) => b.domains.some((d) => isUnder(site.host, d)));
}

// Letters from other scripts that look like Latin ones (small part of Unicode UTS #39).
const CONFUSABLE: Record<string, string> = {
  а: "a", ӓ: "a", в: "b", с: "c", ԁ: "d", е: "e", ё: "e", ҽ: "e", һ: "h", і: "i", ї: "i", ј: "j", к: "k", ӏ: "l",
  м: "m", н: "h", п: "n", о: "o", ӧ: "o", р: "p", ԛ: "q", г: "r", ѕ: "s", т: "t", у: "y", ү: "y", ѵ: "v", ԝ: "w",
  х: "x", α: "a", β: "b", ε: "e", η: "n", ι: "i", κ: "k", ν: "v", ο: "o", ρ: "p", τ: "t", υ: "u", χ: "x", γ: "y",
  ı: "i", ɩ: "i", ł: "l", ø: "o", đ: "d", ħ: "h", ŋ: "n", ß: "b", ɡ: "g", ɑ: "a", ʏ: "y", ᴀ: "a",
};

/** Two addresses that look the same get the same skeleton. */
export function skeleton(text: string): string {
  let out = "";
  for (const ch of text.toLowerCase().normalize("NFKD")) {
    if (/\p{M}/u.test(ch)) continue;
    out += CONFUSABLE[ch] ?? ch;
  }
  return out
    .replace(/-/g, "")
    .replace(/0/g, "o")
    .replace(/[1l|]/g, "i")
    .replace(/5/g, "s")
    .replace(/3/g, "e")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w");
}

/** Edit distance where swapping two neighbouring letters counts as one step. */
export function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

export type LookalikeKind = "characters" | "subdomain" | "typo" | "suffix" | "brand-word";

export interface Lookalike {
  kind: LookalikeKind;
  brand: Brand;
  official: string;
  /** The match rests on a short, common word (dana, bri), so the page itself must also claim the brand. */
  needsPage?: boolean;
}

// Only real institutions can register these endings.
const RESTRICTED = /\.(go|mil|ac|sch|desa)\.id$/;

const SHORT = 5;

export function findLookalike(site: Site, brands: Brand[]): Lookalike | null {
  if (findVerified(site, brands) || RESTRICTED.test(site.domain)) return null;
  const bare = skeleton(site.label);
  const nonAscii = /[^\x00-\x7f]/.test(site.label);
  const words = site.label.split("-");
  let weaker: Lookalike | null = null;

  for (const brand of brands) {
    for (const official of brand.domains) {
      // bca.co.id.verifikasi-akun.xyz: the official address used as decoration in front of another domain.
      if ((site.host + ".").includes(official + ".") && !isUnder(site.host, official)) {
        const at = site.host.indexOf(official);
        if (at === 0 || site.host[at - 1] === ".") return { kind: "subdomain", brand, official };
      }
      const name = parse(official).domainWithoutSuffix ?? "";
      if (!name) continue;
      if (site.label !== name && bare === skeleton(name) && (nonAscii || name.length >= SHORT)) {
        // Only a missing or extra hyphen is a typo, not a disguised letter.
        const onlyHyphen = site.label.replace(/-/g, "") === name.replace(/-/g, "");
        return { kind: onlyHyphen ? "typo" : "characters", brand, official };
      }
      if (weaker) continue;
      if (site.label === name && name.length >= SHORT) weaker = { kind: "suffix", brand, official };
      else if (
        name.length >= 6 &&
        Math.abs(site.label.length - name.length) <= 2 &&
        distance(site.label, name) <= (name.length >= 9 ? 2 : 1)
      )
        weaker = { kind: "typo", brand, official };
    }
    if (weaker) continue;
    const long = brand.tokens.some((t) => t.length >= 6 && site.label.includes(t));
    const short = brand.tokens.some((t) => t.length < 6 && words.length > 1 && words.includes(t));
    if (long || short) weaker = { kind: "brand-word", brand, official: brand.domains[0]!, needsPage: !long };
  }
  return weaker;
}

/** Positions in the shown address that differ from the official one, so the popup can highlight them. */
export function oddCharacters(shown: string, official: string): number[] {
  const out: number[] = [];
  [...shown].forEach((ch, i) => {
    if (/[^\x00-\x7f]/.test(ch) || (shown.length === official.length && ch !== official[i])) out.push(i);
  });
  return out;
}
