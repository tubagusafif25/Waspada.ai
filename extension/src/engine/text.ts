// Finds warning words in the visible text of a page. Pure text in, short quotes out.

const RULES = {
  // "Form Klaim Hadiah" is a normal page on a maker's site, so the claim has to be about the reader.
  // Sale wording such as "hanya hari ini" and "klaim sekarang" is left out: honest shops use it too.
  urgency:
    /(sisa (waktu )?\d+ ?(menit|jam)|akun (anda|kamu|bank)?\s*(akan |telah |sudah )?di(blokir|bekukan|nonaktifkan)|(selamat[,!]? )(anda|kamu) (menang|mendapat|terpilih)|segera (verifikasi|konfirmasi|perbarui) (akun|data)|klaim hadiah ?(mu|kamu|anda)\b)/i,
  personalTransfer:
    /(transfer|kirim|bayar)[^.\n]{0,60}(rekening|rek\.?|no\.? ?rek|dana|ovo|gopay)[^.\n]{0,60}(\ba\.?n\.?|\ba\/n|\batas nama)\s+(?!PT\b|CV\b|pribadi\b)[^\n.]{2,40}/i,
  apk: /((unduh|download|pasang|install|instal)[^.\n]{0,40}(\.apk|apk\b|aplikasi (ini |kami )?(di luar|dari luar)))/i,
  officialClaim: /(resmi 100 ?%|100 ?% resmi|(terdaftar|berizin|diawasi)( dan [a-z]+)*( oleh| di)? ojk)/i,
  loan: /(ajukan (pinjaman|kredit|sekarang)|pinjaman (online|tunai|cepat)|dana (tunai|langsung) cair|langsung cair|cair dalam \d+)/i,
  payment: /(bayar sekarang|checkout|lanjut(kan)? (ke )?pembayaran|transfer ke rekening|metode pembayaran)/i,
  shop: /(tambah ke keranjang|keranjang|beli sekarang|pesan sekarang|checkout|ongkir)/i,
  terms: /(syarat (dan|&) ketentuan|s&k|kebijakan privasi|terms|privacy policy)/i,
  contact: /(hubungi kami|tentang kami|contact us|about us|telp\b|telepon kami|kontak|alamat( kantor| toko)?\s*:|customer service|layanan pelanggan|\bjl\.|\bjalan\s+[A-Z])/i,
} as const;

export type TextRule = keyof typeof RULES;

const GAMBLING =
  /slot gacor|maxwin|max win|rtp (live|slot)|(bandar|agen|situs) (togel|slot|judi|bola)|togel online|judi online|slot ?88|slot online|scatter hitam|link alternatif|bonus new member|sbobet|mix parlay|live casino|freebet|pragmatic play|pg ?soft|bocoran slot|slot demo|depo(sit)? (pulsa|qris|dana)|daftar slot|toto macau/gi;

/**
 * Online gambling pages repeat many of these words and put them in the title.
 * News about gambling uses one or two, so three different ones are needed.
 */
export function gambling(heading: string, text: string): string | undefined {
  const top = new Set(heading.toLowerCase().match(GAMBLING) ?? []);
  const all = new Set([...top, ...(text.toLowerCase().match(GAMBLING) ?? [])]);
  return top.size > 0 && all.size >= 3 ? [...all].slice(0, 3).join(", ") : undefined;
}

/** Returns the matching words with a little context, at most 120 characters. */
export function match(rule: TextRule, text: string): string | undefined {
  const m = RULES[rule].exec(text);
  if (!m) return undefined;
  const start = Math.max(0, m.index - 15);
  const from = start === 0 ? 0 : text.indexOf(" ", start) + 1;
  return text
    .slice(Math.min(from, m.index), m.index + m[0].length + (/^\w*/.exec(text.slice(m.index + m[0].length))?.[0].length ?? 0))
    .split("\n")
    .find((line) => RULES[rule].test(line))
    ?.replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

/** A discount of 90% or more, written as a percentage or as an old and a new price. */
export function bigDiscount(text: string): string | undefined {
  const pct = /(diskon|disc|off|hemat|potongan)\D{0,12}(9\d) ?%|(9\d) ?% ?(off|diskon)/i.exec(text);
  if (pct) return pct[0].trim();
  const pair = /rp\.? ?([\d.]{5,})([^\d]{1,20})rp\.? ?([\d.]{5,})/gi;
  for (const m of text.matchAll(pair)) {
    // "Rp100.000 hingga Rp10.000.000" is a range, not a discount.
    if (/hingga|sampai|s\/d|[-–—~]/i.test(m[2]!)) continue;
    // Other words in between mean two products: "Rp330.000. KAOS OBLONG Rp30.000".
    if (/[a-z]/i.test(m[2]!.replace(/\b(jadi|menjadi|hanya|cuma|sekarang|harga|promo|normal|diskon)\b/gi, ""))) continue;
    const [a, b] = [m[1]!, m[3]!].map((n) => Number(n.replace(/\./g, ""))) as [number, number];
    // "Naik Rp 2.000 jadi Rp 2.427.000" is a price going up.
    if (/jadi/i.test(m[2]!) && a < b) continue;
    if (Math.max(a, b) >= 100_000 && Math.min(a, b) > 0 && Math.min(a, b) <= Math.max(a, b) * 0.1) {
      return m[0].replace(/\s+/g, " ").trim();
    }
  }
  return undefined;
}

/** Company names such as "PT Contoh Dana Digital". */
export function companyNames(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/\bPT\.? +((?:[A-Z][\w&'-]*|dan)(?: +(?:[A-Z][\w&'-]*|dan)){0,6})/g)) {
    out.add(normalizeCompany(m[1]!));
  }
  return [...out].slice(0, 10);
}

export function normalizeCompany(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(pt|tbk|persero)\b\.?/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
