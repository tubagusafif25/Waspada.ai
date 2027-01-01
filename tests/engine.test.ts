import assert from "node:assert/strict";
import { test } from "node:test";
import { bigDiscount, companyNames, match } from "../extension/src/engine/text.ts";
import type { Flag } from "../extension/src/engine/types.ts";
import { findLookalike, parseSite } from "../extension/src/engine/url.ts";
import { decide } from "../extension/src/engine/verdict.ts";
import { brands, daysAgo, judge, t } from "./helpers.ts";

const kind = (u: string) => findLookalike(parseSite(u)!, brands)?.kind;

test("lookalike addresses from red-flags.md", () => {
  assert.equal(kind("https://bcа.co.id/"), "characters"); // Cyrillic а
  assert.equal(kind("https://sh0pee.co.id/"), "characters");
  assert.equal(kind("https://kIikbca.com/"), "characters");
  assert.equal(kind("https://perrnatabank.com/"), "characters");
  assert.equal(kind("https://shoppe.co.id/"), "typo");
  assert.equal(kind("https://tokopedai.com/"), "typo");
  assert.equal(kind("https://tokopedia.co/"), "suffix");
  assert.equal(kind("https://bca-promo.com/"), "brand-word");
  assert.equal(kind("https://bca.co.id.verifikasi-akun.xyz/"), "subdomain");
});
test("ordinary and official addresses are not lookalikes", () => {
  for (const u of ["https://www.bca.co.id/", "https://m.tokopedia.com/x", "https://bcaa-sekolah.sch.id/", "https://kompas.com/", "https://danamas.co.id/", "https://dana-desa.go.id/", "https://grabcad.com/", "https://brilio.net/", "https://pln-watch.org/"]) {
    const j = judge(u);
    assert.deepEqual(j.ids, [], u);
  }
});
test("addresses we can't judge", () => {
  assert.equal(parseSite("chrome://newtab"), null);
  assert.equal(parseSite("http://192.168.1.1/"), null);
  assert.equal(parseSite("http://localhost:3000/"), null);
});
test("demo sites get the verdicts in red-flags.md", () => {
  assert.equal(judge("https://tokopromo-hp.shop", { isShop: true, hasPayment: true, personalTransfer: "transfer ke rekening a.n. Budi", bigDiscount: "x" }, { registered: daysAgo(3) }).verdict, "bahaya");
  assert.equal(judge("https://bаnknusantara.co.id", { hasOtp: true, hasPin: true }).verdict, "bahaya");
  assert.equal(judge("https://pinjamkilat.com", { loanForm: true, hasNik: true, companyNames: ["pinjam kilat sejahtera"] }).verdict, "bahaya");
  assert.equal(judge("https://dapurbusari.shop", { isShop: true, hasPayment: true, whatsappOnly: true }, { registered: daysAgo(12) }).verdict, "hati-hati");
  assert.equal(judge("https://beritaharian.com", { title: "Pinjol ilegal: BCA dan BRI ingatkan nasabah" }).verdict, "belum-dikenal");
  assert.equal(judge("https://tokolama.shop", { hasPassword: true, isShop: true }, { registered: daysAgo(1100) }).verdict, "belum-dikenal");
  assert.equal(judge("https://www.bca.co.id/login", { hasPassword: true, hasPin: true }).verdict, "aman");
});
test("licence rule", () => {
  const loan = { loanForm: true, companyNames: ["dana contoh berizin"] };
  assert.equal(judge("https://danacontoh.co.id", loan).ojk, "terdaftar");
  const copy = judge("https://danacontoh-cepat.com", loan);
  assert.equal(copy.ojk, "nama-saja"); assert.equal(copy.verdict, "hati-hati");
  assert.deepEqual(judge("https://x-loan.com", { loanForm: true }).ids, ["18:medium"]); // no company name
  assert.deepEqual(judge("https://x-loan.com", { loanForm: true, companyNames: ["asal jadi"] }, { ojk: { ...t.ojk, checked_on: daysAgo(60).toISOString() } }).ids, ["18:medium"]);
  const none = judge("https://x-loan.com", { loanForm: true, companyNames: ["asal jadi"] }, { ojk: { as_of: null, checked_on: null, entries: [] } });
  assert.equal(none.ojk, "belum-dimuat"); assert.deepEqual(none.ids, []);
  assert.equal(judge("https://cairkilat-ilegal.com").verdict, "bahaya");
});
test("sources: Google, OpenPhish and TrustPositif", () => {
  const on = (id: string, p = {}) => judge("https://contoh-biasa.com", p, { sources: { [id]: { state: "listed" } } });
  for (const id of ["safebrowsing", "webrisk", "openphish"]) assert.equal(on(id).verdict, "bahaya", id);
  assert.equal(on("safebrowsing").flags[0]!.credit?.text, "Advisory provided by Google");
  assert.equal(on("openphish").flags[0]!.credit, undefined);
  assert.equal(on("trustpositif").verdict, "belum-dikenal"); // blocked for any reason, no form
  assert.equal(on("trustpositif", { hasPassword: true }).verdict, "hati-hati");
  assert.deepEqual(judge("https://x.com", {}, { sources: { webrisk: { state: "error" } } }).failed, ["Google Web Risk"]);
});
test("verdict: AI can't give Bahaya alone or lower a verdict", () => {
  const f = (weight: Flag["weight"], layer: Flag["layer"]): Flag => ({ id: "x", weight, layer, title: "" });
  assert.equal(decide([f("strong", "L3"), f("strong", "L3"), f("medium", "L3")], false, true), "hati-hati");
  assert.equal(decide([f("medium", "L3"), f("medium", "L3"), f("medium", "L1")], false, true), "hati-hati");
  assert.equal(decide([f("medium", "L3"), f("medium", "L2"), f("medium", "L1")], false, true), "bahaya");
  assert.equal(decide([], true, false), "belum-dikenal");
});
test("false alarms found on real sites", () => {
  assert.equal(match("personalTransfer", "kamu mentransfer balik dana pinjaman tunai via email atau SMS dengan alasan apa pun"), undefined);
  assert.equal(match("personalTransfer", "pilihan pembayaran digital seperti Danakini, Kredivo, serta e-wallet seperti GoPay dan OVO"), undefined);
  assert.equal(match("urgency", "Flash Sale Berakhir dalam 02:11:09"), undefined);
  assert.equal(bigDiscount("Rp 600.000,- hingga Rp 10.000.000"), undefined);
  const claim = { officialClaim: "Berizin dan diawasi oleh OJK" };
  assert.deepEqual(judge("https://contoh-biasa.com", claim).ids, ["15:weak"]);
  assert.deepEqual(judge("https://x-loan.com", { ...claim, loanForm: true, companyNames: ["asal jadi"] }).ids, ["18:strong", "15:medium"]);
});
test("text rules", () => {
  assert.ok(match("personalTransfer", "Pembayaran hanya via transfer ke rekening a.n. Budi Santoso"));
  assert.equal(match("personalTransfer", "Transfer ke rekening BCA 123 a.n. PT Toko Maju"), undefined);
  assert.equal(match("personalTransfer", "kami tidak pernah meminta pembayaran melalui nomor rekening atas nama pribadi"), undefined);
  assert.ok(match("urgency", "Sisa 2 jam lagi!")); assert.ok(match("urgency", "Akun anda akan diblokir"));
  assert.ok(bigDiscount("Rp9.999.000 jadi Rp99.000")); assert.ok(bigDiscount("Rp 9.999.000\nRp 99.000"));
  assert.equal(bigDiscount("Harga Emas Naik Rp 2.000 Jadi Rp 2.427.000 Per Gram"), undefined); assert.ok(bigDiscount("Rp99.000 Rp9.999.000"));
  assert.equal(bigDiscount("Rp330.000. KAOS OBLONG Rp30.000"), undefined);
  assert.equal(match("urgency", "Promo hanya hari ini! Klaim sekarang"), undefined); assert.ok(match("urgency", "Klaim hadiah kamu"));
  assert.ok(match("contact", "CONTACT US")); assert.equal(bigDiscount("Rp200.000 Rp150.000"), undefined); assert.equal(bigDiscount("Diskon 50%"), undefined);
  assert.deepEqual(companyNames("Dikelola PT Maju Jaya Digital, Jakarta"), ["maju jaya digital"]);
});
