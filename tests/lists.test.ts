// Checks the lists that ship with the extension.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { LenderList } from "../extension/src/engine/types.ts";
import { isOpenPlatform, isUnder, parseSite } from "../extension/src/engine/url.ts";
import { brands, judge } from "./helpers.ts";
const load = (n: string) => JSON.parse(readFileSync(`extension/data/${n}.json`, "utf8")) as LenderList;
const ojk = load("ojk"), pasti = load("pasti"), lists = { ojk, pasti };

test("licensed lenders are recognised, and none is on the illegal list or looks fake", () => {
  for (const e of ojk.entries) for (const d of e.domains) {
    const r = judge(`https://www.${d}/ajukan`, { loanForm: true, hasNik: true, companyNames: [] }, lists);
    assert.ok(r.recognised || r.ojk === "terdaftar", d);
    assert.deepEqual(r.ids.filter((x) => !x.endsWith("weak")), [], d);
  }
});
test("illegal sites give Bahaya, but never a big platform or an official brand", () => {
  for (const e of pasti.entries) assert.equal(judge(`https://${e.domains[0]}/`, {}, lists).verdict, "bahaya", e.name);
  for (const host of ["softonic.com", "www.softonic-id.com", "blogspot.com", "tiktok.com", "facebook.com", "instagram.com", "play.google.com", "aptoide.com", "oneapp.dev", ...brands.flatMap((b) => b.domains)])
    assert.ok(!pasti.entries.some((e) => e.domains.some((d) => isUnder(host, d))), host);
});
test("an unlisted lender gives Bahaya, a copied company name Hati-hati", () => {
  assert.equal(judge("https://pinjol-baru-contoh.com", { loanForm: true, companyNames: ["asal jadi"] }, lists).verdict, "bahaya");
  assert.equal(judge("https://pinjol-baru-contoh.com", { loanForm: true, companyNames: ["pohon dana indonesia"] }, lists).verdict, "hati-hati");
});

test("the official list holds no illegal lender, open platform or reserved name", () => {
  const { sites } = JSON.parse(readFileSync("extension/data/official.json", "utf8")) as { sites: Record<string, string> };
  const pasti = JSON.parse(readFileSync("extension/data/pasti.json", "utf8")).entries.flatMap((e: { domains: string[] }) => e.domains) as string[];
  assert.ok(Object.keys(sites).length > 10_000);
  for (const [d, name] of Object.entries(sites)) {
    assert.ok(name.trim(), d);
    assert.ok(!isOpenPlatform(d) && !pasti.includes(d) && !/^example\./.test(d), d);
    assert.equal(parseSite("https://" + d)?.domain, d);
  }
});
