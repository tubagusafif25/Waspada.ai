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

// Places where anyone can publish a page or a form. The platform is real, but that says nothing about who made the page.
const OPEN_PLATFORMS = (
  "docs.google.com sites.google.com script.google.com drive.google.com forms.gle forms.office.com onedrive.live.com 1drv.ms sharepoint.com " +
  "blogger.com wordpress.com medium.com tumblr.com livejournal.com wattpad.com kompasiana.com wix.com weebly.com webflow.com squarespace.com strikingly.com jimdo.com " +
  "carrd.co about.me notion.so notion.site canva.com telegra.ph linktr.ee lynk.id linkbio.co bio.link beacons.ai taplink.cc heylink.me msha.ke mez.ink " +
  "bit.ly tinyurl.com s.id cutt.ly t.co goo.gl t.ly rebrand.ly is.gd ow.ly shorturl.at rb.gy t.me " +
  "jotform.com typeform.com surveymonkey.com tally.so formstack.com cognitoforms.com 123formbuilder.com zoho.com airtable.com " +
  "github.com gitlab.com bitbucket.org sourceforge.net codepen.io replit.com glitch.com codesandbox.io " +
  "mediafire.com mega.nz mega.io 4shared.com dropbox.com box.com wetransfer.com gofile.io sendspace.com zippyshare.com archive.org pastebin.com justpaste.it scribd.com issuu.com " +
  "padlet.com prezi.com trello.com figma.com miro.com evernote.com substack.com gumroad.com hubspot.com mailchimp.com formsite.com qualtrics.com smartsheet.com clickup.com slideshare.net " +
  "filehippo.com itch.io apkpure.com apkmirror.com uptodown.com softonic.com"
).split(" ");

export function isOpenPlatform(host: string): boolean {
  return OPEN_PLATFORMS.some((d) => isUnder(host, d));
}

const owns = (b: Brand, site: Site) => b.domains.some((d) => isUnder(site.host, d)) || Boolean(b.also?.includes(site.domain));

export function findVerified(site: Site, brands: Brand[]): Brand | undefined {
  if (isOpenPlatform(site.host)) return undefined;
  // Every domain we list is exact, so toko.blogspot.com can't inherit trust from anything.
  return brands.find((b) => owns(b, site));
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

// PANDI gives these endings only to government, military, universities, schools and villages
// (registration policy 9.0, sections 8.3 to 8.11): https://pandi.id/regulasi
export const RESTRICTED = /\.(go|mil|ac|sch|desa)\.id$/;

/** "danaaa" and "klaiim" are written to slip past filters, so repeated letters count once. */
const squeeze = (s: string) => s.replace(/(.)\1+/g, "$1");

// Next to a brand name these words belong to phishing far more often than to a partner's own site.
const LURE = /(resmi|oficial|klaim|claim|hadiah|hadia|gratis|event|kaget|login|verif|konfirmasi|aktif|aktiv|akun|acount|blokir|paylater|undian|nasabah|tarif|saldo|recovery|pemulihan|diamond|giveaway)/;

// Bait that needs no brand name. Taken from Indonesian addresses on the public Phishing.Database list.
const BAIT = [
  /dana-?x?kaget/,
  /(layanan|cs|customer|service|center|care|oficial|pusat)-?(cs-?|customer-?|service-?)?dana(?![a-z]*-?(desa|bos|hibah|pensiun|pend|haji|sosial|abadi|umat|kur|darurat))/,
  /(klaim|claim|ambil)-?(hadiah|hadia|saldo|diamond|bansos|event|bonus|skin)/,
  /(hadiah|saldo|diamond|kuota|pulsa|skin|bansos)-?(gratis|resmi|terbaru)/,
  /(codashop|free-?fire|garena|mlbb|pubgm?)-?(gratis|event|claim|klaim|spin|hadiah)/,
  /(event|spin|claim|klaim)-?(gratis|resmi|codashop|garena|free-?fire|mlbb|pubg|ff)(?![a-z]{4})/,
  /(join|gabung)-?(gr[uo]u?[pb])/,
  /gr[uo]u?[pb]-?(w[ah](?!re)|whatsap|bokep|viral|dewasa|sange|hot|18)(?![a-z]{6})/,
  /(chat|undangan|masuk)-?(gr[uo]u?[pb]-?)?w(h?ats?h?ap|ahtsap|hatshap)/,
  /a[kc]t[iau][fv][a-z]{0,5}-?(dana-?)?x?paylater/,
  /(pemblokiran|pemulihan)-?(akun|fb|facebok)/,
  /(formulir|perubahan|pembaruan|update|konfirmasi)-?(update-?)?tarif/,
  /bantuan-?kerajaan/,
];

// Gambling sites change address daily but keep these words. "toto" alone is left out: it is also a bathroom brand and a person's name.
const GAMBLING_NAME = /togel|gacor|maxwin|slot-?(88|online|gacor|\d)|[a-z]{3}4d(?![a-z0-9])|toto-?(macau|slot|link|baru|dotcom|dotnet|\d)/;

/** The gambling word in the address, or null. */
export function gamblingAddress(site: Site): string | null {
  return RESTRICTED.test(site.domain) ? null : GAMBLING_NAME.exec(site.unicodeHost)?.[0] ?? null;
}

/** The tempting words in the address, or null. */
export function findBait(site: Site): string | null {
  if (RESTRICTED.test(site.domain)) return null;
  // "h4diah" and "v1ral": a digit between letters stands for the letter it looks like.
  const host = squeeze(site.unicodeHost.replace(/^www\./, "").replace(/(?<=[a-z])[01345](?=[a-z])/g, (d) => ({ 0: "o", 1: "i", 3: "e", 4: "a", 5: "s" })[d]!)).replace(/\./g, "-");
  for (const re of BAIT) {
    const m = re.exec(host);
    if (m) return m[0];
  }
  return null;
}

const SHORT = 5;
// Parts of other real names: letelegramme.fr is a newspaper. These count only as whole words.
const WHOLE_WORD = new Set(["telegram", "garena", "freefire"]);
const distinctive = (t: string) => t.length >= 6 && !WHOLE_WORD.has(t);

export function findLookalike(site: Site, brands: Brand[]): Lookalike | null {
  // Checked against the plain address too: docs.google.com isn't verified, but it doesn't imitate Google either.
  if (RESTRICTED.test(site.domain) || brands.some((b) => owns(b, site))) return null;
  const bare = skeleton(site.label);
  const nonAscii = /[^\x00-\x7f]/.test(site.label);
  const words = site.label.split("-");
  // On dana.klaim-resmi.biz.id the brand sits in front of the real domain.
  const hostWords = squeeze(site.unicodeHost.slice(0, site.unicodeHost.length - site.domain.length) + site.label).split(/[^a-z]+/);
  let weaker: Lookalike | null = null;

  for (const brand of brands) {
    for (const official of brand.domains) {
      // bca.co.id.verifikasi-akun.xyz: the official address used as decoration in front of another domain.
      if ((site.host + ".").includes(official + ".") && !isUnder(site.host, official)) {
        const at = site.host.indexOf(official);
        // tokopedia.com.xy is only another ending, which the checks below handle.
        if (site.label !== parse(official).domainWithoutSuffix && (at === 0 || site.host[at - 1] === ".")) return { kind: "subdomain", brand, official };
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
        // Two changes turned real names such as peradaban.id into "pegadaian", so only one is allowed.
        distance(site.label, name) <= 1
      )
        weaker = { kind: "typo", brand, official };
    }
    if (weaker) continue;
    const long = brand.tokens.some((t) => distinctive(t) && site.label.includes(t));
    const short = brand.tokens.some((t) => !distinctive(t) && words.length > 1 && words.includes(t));
    const lure = brand.tokens.some((t) => {
      const at = hostWords.indexOf(squeeze(t));
      return at >= 0 && hostWords.some((w, i) => i !== at && LURE.test(w));
    });
    if (long || short || lure) weaker = { kind: "brand-word", brand, official: brand.domains[0]!, needsPage: !long && !lure };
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
