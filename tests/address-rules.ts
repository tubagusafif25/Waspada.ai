// Measures the address rules alone: how many known phishing addresses they catch, and how often they are wrong on popular sites.
//   node tools/official.ts --download   (once, for the files in data/source/cache)
//   node tests/address-rules.ts
// The phishing list itself is not used as a rule here, so this shows what happens with new addresses.
import { readFileSync } from "node:fs";
import type { Brand } from "../extension/src/engine/types.ts";
import { recognise } from "../extension/src/engine/flags.ts";
import { findBait, findLookalike, parseSite, type Site } from "../extension/src/engine/url.ts";

const lines = (f: string) => readFileSync("data/source/cache/" + f, "utf8").split(/\r?\n/).filter(Boolean);
const brands: Brand[] = JSON.parse(readFileSync("extension/data/brands.json", "utf8"));
const official: Record<string, string> = JSON.parse(readFileSync("extension/data/official.json", "utf8")).sites;
const ojk = JSON.parse(readFileSync("extension/data/ojk.json", "utf8"));
const why = (s: Site) => {
  const l = findLookalike(s, brands);
  return l && !l.needsPage ? `${l.kind}:${l.brand.name}` : findBait(s) ? "bait:" + findBait(s) : null;
};
const sites = (hosts: string[]) => hosts.map((h) => parseSite("http://" + h)).filter((s): s is Site => Boolean(s));
const pick = <T>(a: T[], n: number) => a.filter((_, i) => i % Math.ceil(a.length / n) === 0);

const phishing = sites(lines("phishing.txt").filter((h) => h.endsWith(".id")));
const INDONESIAN = /resmi|hadiah|klaim|bantuan|gratis|undian|nasabah|layanan|terbaru|saldo|tarif|aktif|akun|gabung|grup/;
const worded = sites(lines("phishing.txt").filter((h) => INDONESIAN.test(h)));
const popular = sites(lines("crux.csv").slice(1).map((l) => l.slice(l.indexOf("//") + 2, l.lastIndexOf(",")))).filter((s) => !recognise(s, { brands, official, ojk }));
const popularId = popular.filter((s) => s.domain.endsWith(".id"));

for (const [name, set] of [["phishing ending in .id", phishing], ["phishing with Indonesian words", worded], ["popular .id sites", popularId], ["popular sites, sample of 150,000", pick(popular, 150_000)]] as const) {
  const hit = set.map((s) => [s.host, why(s)] as const).filter((x) => x[1]);
  console.log(`\n${name}: ${hit.length} of ${set.length} flagged (${((hit.length / set.length) * 100).toFixed(2)}%)`);
  console.log("  " + pick(hit, 45).map(([h, w]) => `${h} [${w}]`).join("  "));
  if (name.startsWith("phishing")) console.log("  missed: " + pick(set.filter((s) => !why(s)), 70).map((s) => s.host).join(" "));
}
