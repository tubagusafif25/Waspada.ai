// Turns facts about a page into flags. Numbers and weights follow docs/red-flags.md.
import { normalizeCompany } from "./text.ts";
import type { Brand, Flag, LenderList, PageFeatures, SourceId, SourceResult } from "./types.ts";
import { findLookalike, findVerified, isUnder, type Lookalike, type Site } from "./url.ts";

export interface Facts {
  site: Site;
  page: PageFeatures;
  brands: Brand[];
  ojk: LenderList;
  pasti: LenderList;
  /** Undefined = not asked or no answer. */
  registered?: Date;
  sources: Partial<Record<SourceId, SourceResult>>;
  now: Date;
}

export type OjkStatus = "terdaftar" | "nama-saja" | "tidak-terdaftar" | "ilegal" | "belum-dimuat" | "tidak-relevan";

export interface Findings {
  flags: Flag[];
  verified?: Brand;
  lookalike: Lookalike | null;
  ojk: OjkStatus;
  /** Lookups that failed, in words the user can read. */
  failed: string[];
}

const DAY = 86_400_000;
export const STALE_AFTER_DAYS = 45;

// Payment and sign-in services that shops legitimately send forms to.
const KNOWN_PROCESSORS = [
  "midtrans.com", "xendit.co", "doku.com", "ipaymu.com", "duitku.com", "tripay.co.id", "faspay.co.id", "stripe.com",
  "paypal.com", "google.com", "facebook.com", "apple.com", "microsoftonline.com", "auth0.com", "shopify.com",
];

const GOOGLE_ADVISORY = { text: "Advisory provided by Google", url: "https://developers.google.com/safe-browsing/v4/advisory" };

const GENERIC = new Set(
  ("login masuk daftar akun internet mobile banking bank promo resmi hadiah undian verifikasi konfirmasi customer care service " +
    "official indonesia festival poin online id co com www layanan nasabah selamat datang di ke situs web website portal klaim").split(" "),
);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The page presents itself as a brand: a title or main heading made only of the brand and general words.
 * "BCA naikkan bunga" in a news headline does not count.
 */
export function claimsBrand(page: PageFeatures, brands: Brand[]): Brand | undefined {
  const parts = [page.title, ...page.headings].flatMap((t) => t.toLowerCase().split(/\s[-–—|:·»]\s|[|·»]/));
  for (const brand of brands) {
    const names = [brand.name.toLowerCase(), ...brand.tokens].sort((a, b) => b.length - a.length);
    const re = new RegExp(`(^|[^a-z0-9])(${names.map(esc).join("|")})(?=$|[^a-z0-9])`, "g");
    for (const part of parts) {
      if (part.search(re) < 0) continue;
      const rest = part.replace(re, " ").split(/[^a-z0-9]+/).filter(Boolean);
      if (rest.every((w) => GENERIC.has(w))) return brand;
    }
  }
  return undefined;
}

export function hasSensitiveForm(p: PageFeatures): boolean {
  return p.hasPassword || p.hasOtp || p.hasPin || p.hasCard || p.hasNik || p.hasPayment;
}

/** Whether asking a paid or outside service about this site is worth it. */
export function looksSuspicious(site: Site, page: PageFeatures, brands: Brand[]): boolean {
  if (findVerified(site, brands)) return false;
  return Boolean(
    hasSensitiveForm(page) || page.isShop || page.loanForm || page.apk || page.personalTransfer || page.urgency ||
      claimsBrand(page, brands) || findLookalike(site, brands),
  );
}

function matchList(list: LenderList, site: Site, names: string[]): "domain" | "name" | null {
  if (list.entries.some((e) => e.domains.some((d) => isUnder(site.host, d)))) return "domain";
  const wanted = names.map(normalizeCompany).filter((n) => n.length > 4);
  return list.entries.some((e) => {
    const n = normalizeCompany(e.name);
    return n.length > 4 && wanted.some((w) => w === n || w.startsWith(n + " "));
  })
    ? "name"
    : null;
}

export function evaluate(f: Facts): Findings {
  const { site, page, brands, now } = f;
  const flags: Flag[] = [];
  const failed: string[] = [];
  const add = (id: string, weight: Flag["weight"], layer: Flag["layer"], title: string, extra: Partial<Flag> = {}) =>
    void flags.push({ id, weight, layer, title, ...extra });

  const verified = findVerified(site, brands);
  const sensitive = hasSensitiveForm(page);

  // Flag 1: lists
  const illegal = matchList(f.pasti, site, []);
  if (illegal) add("1", "strong", "L1", "Masuk daftar ilegal Satgas PASTI", { detail: `Data per ${f.pasti.as_of}` });
  if (f.sources.safebrowsing?.state === "listed" || f.sources.webrisk?.state === "listed") {
    // Google requires careful wording and its credit line.
    add("1", "strong", "L1", "Situs ini kemungkinan berbahaya", {
      detail: "Google mencatat situs ini diduga menipu atau menyebarkan program jahat.",
      credit: GOOGLE_ADVISORY,
    });
  }
  if (f.sources.openphish?.state === "listed") {
    add("1", "strong", "L1", "Dilaporkan sebagai situs phishing", { detail: "Alamat ini ada di daftar OpenPhish." });
  }
  if (f.sources.trustpositif?.state === "listed") {
    // Komdigi blocks sites for many reasons (gambling, adult content, politics), so the listing alone is not a scam sign.
    add("1b", sensitive || page.loanForm || page.isShop ? "medium" : "weak", "L1", "Masuk daftar blokir Komdigi", {
      detail: "Daftar TrustPositif tidak menyebut alasannya, jadi ini belum tentu penipuan.",
    });
  }
  const label: Record<SourceId, string> = {
    trustpositif: "TrustPositif", safebrowsing: "Google Safe Browsing", webrisk: "Google Web Risk", openphish: "OpenPhish",
  };
  for (const [id, r] of Object.entries(f.sources) as [SourceId, SourceResult][]) {
    if (r.state === "error") failed.push(label[id]);
  }

  if (verified) {
    // Only outside reports count on a verified site. Its own login and payment forms are expected.
    return { flags, verified, lookalike: null, ojk: "tidak-relevan", failed };
  }

  // Flags 2 and 3: lookalike address
  const claimed = claimsBrand(page, brands);
  let lookalike = findLookalike(site, brands);
  if (lookalike?.needsPage && claimed !== lookalike.brand) lookalike = null;
  if (lookalike) {
    const says = `Situs resmi ${lookalike.brand.name} adalah ${lookalike.official}`;
    if (lookalike.kind === "subdomain") add("3", "strong", "L1", "Alamatnya palsu", { detail: `${says}. Alamat sebenarnya di sini: ${site.domain}` });
    else add("2", lookalike.kind === "characters" || sensitive ? "strong" : "medium", "L1", lookalike.kind === "characters" ? "Alamatnya palsu" : "Alamat mirip situs resmi", { detail: says });
  }

  // Flag 4: new domain
  if (f.registered) {
    const days = Math.floor((now.getTime() - f.registered.getTime()) / DAY);
    if (days < 30) {
      const on = f.registered.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
      add("4", days < 7 && sensitive ? "strong" : "medium", "L1", days < 1 ? "Situs ini baru dibuat hari ini" : `Situs ini baru dibuat ${days} hari lalu`, {
        detail: `Didaftarkan ${on}. Situs yang sangat baru perlu dicek lebih teliti.`,
      });
    }
  }

  // Flag 10: pretends to be a brand
  if (claimed) {
    add("10", sensitive ? "strong" : "medium", "L2", `Mengaku sebagai ${claimed.name}`, {
      detail: `Situs resmi ${claimed.name} adalah ${claimed.domains[0]}`,
    });
  }

  // Flag 18: unlicensed lender
  let ojk: OjkStatus = illegal ? "ilegal" : "tidak-relevan";
  if (page.loanForm && !illegal) {
    if (!f.ojk.as_of) ojk = "belum-dimuat";
    else {
      const hit = matchList(f.ojk, site, page.companyNames);
      const date = `Data OJK per ${f.ojk.as_of}`;
      if (hit === "domain") ojk = "terdaftar";
      else if (hit === "name") {
        ojk = "nama-saja";
        add("18", "medium", "L1", "Nama ini ada di daftar OJK, tapi alamat situsnya belum bisa kami pastikan", { detail: date });
      } else {
        ojk = "tidak-terdaftar";
        const checked = f.ojk.checked_on ? Date.parse(f.ojk.checked_on) : 0;
        const stale = now.getTime() - checked > STALE_AFTER_DAYS * DAY;
        add("18", stale || page.companyNames.length === 0 ? "medium" : "strong", "L1", "Tidak terdaftar di OJK (Otoritas Jasa Keuangan)", {
          detail: `${date}. Pemberi pinjaman wajib berizin OJK.`,
        });
      }
    }
  }

  // Flags that are only strong next to another sign of impersonation or a new domain.
  const context = flags.some((x) => ["2", "3", "4", "10"].includes(x.id));

  // Flag 8: OTP, PIN, card
  const asks = [page.hasOtp && "kode OTP", page.hasPin && "PIN", page.hasCard && "nomor kartu"].filter(Boolean).join(", ");
  if (asks) {
    add("8", context ? "strong" : "weak", "L2", `Meminta ${asks}`, {
      detail: "Bank asli tidak pernah minta PIN atau kode OTP lewat tautan.",
    });
  }

  // Flag 9: sensitive form goes elsewhere
  const away = page.sensitiveFormHosts.find((h) => !isUnder(h, site.domain) && !KNOWN_PROCESSORS.some((k) => isUnder(h, k)));
  if (away) add("9", context ? "strong" : "medium", "L2", "Data yang kamu isi dikirim ke situs lain", { detail: `Dikirim ke ${away}` });

  // Flag 11: APK
  if (page.apk) {
    add("11", context || flags.some((x) => x.id === "18") ? "strong" : "medium", "L2", "Menyuruh pasang aplikasi dari luar Play Store", { quote: page.apk });
  }

  if (page.personalTransfer) add("12", "medium", "L2", "Minta transfer ke rekening pribadi", { quote: page.personalTransfer });
  if (page.whatsappOnly) add("12b", "weak", "L2", "Kontaknya hanya WhatsApp");
  if (page.bigDiscount) add("13", "medium", "L2", "Harganya tidak masuk akal", { quote: page.bigDiscount });
  if (page.urgency) add("14", "medium", "L2", "Mendesak kamu supaya buru-buru", { quote: page.urgency });
  if (page.officialClaim && ojk !== "terdaftar") {
    // Banks, insurers and finance companies are supervised by OJK too, and our list only holds lenders.
    // So a claim about OJK counts only when the licence check itself found a problem.
    const ojkClaim = /ojk/i.test(page.officialClaim) && !flags.some((x) => x.id === "18");
    add("15", ojkClaim ? "weak" : "medium", "L2", ojkClaim ? "Mengaku diawasi OJK. Cek sendiri di ojk.go.id" : "Mengaku resmi tanpa bukti", { quote: page.officialClaim });
  }
  if (page.hiddenIframes > 0 && sensitive && context) add("16", "medium", "L2", "Ada bagian halaman yang disembunyikan");
  if ((page.isShop || page.loanForm) && !page.hasContactOrTerms) {
    add("17", "medium", "L2", "Tidak ada alamat, kontak, atau S&K");
  }

  return { flags, lookalike, ojk, failed };
}
