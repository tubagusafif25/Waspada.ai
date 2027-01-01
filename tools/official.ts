// Builds extension/data/official.json: official sites we can recognise without checking each one by hand.
//   node tools/official.ts             uses files already in data/source/cache
//   node tools/official.ts --download  fetches them again first
//
// A site gets in only when independent public sources agree:
//   1. Wikidata (CC0) names it as the official website of something with a Wikipedia article, and
//   2. Chrome UX Report (CC BY 4.0) has it among the million sites people visit most.
// It is left out when it is on a phishing, Satgas PASTI or Komdigi list, or when anyone can publish pages there.
// data/official-hand.txt adds sites a person opened and checked.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { parse } from "tldts";
import { inShard } from "../extension/src/engine/hash.ts";
import type { Brand, LenderList } from "../extension/src/engine/types.ts";
import { isOpenPlatform, isUnder, RESTRICTED } from "../extension/src/engine/url.ts";

const CACHE = "data/source/cache/";
const PD = "https://raw.githubusercontent.com/Phishing-Database/Phishing.Database/master/phishing-domains-ACTIVE/phishing-domains-ACTIVE";
const PREFIX = `PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/>`;
const QUERIES: Record<string, string> = {
  // Based in Indonesia (Q252), made there, or with its head office there.
  "wikidata-indonesia": `SELECT DISTINCT ?w ?n ?name WHERE { { ?i wdt:P17 wd:Q252 } UNION { ?i wdt:P495 wd:Q252 } UNION { ?i wdt:P159 ?c . ?c wdt:P17 wd:Q252 }
    ?i wdt:P856 ?w . ?i wikibase:sitelinks ?n . FILTER(?n >= 1) OPTIONAL { ?i rdfs:label ?a . FILTER(LANG(?a)="id") } OPTIONAL { ?i rdfs:label ?b . FILTER(LANG(?b)="en") } BIND(COALESCE(?a,?b) AS ?name) }`,
  "wikidata-artikel": `SELECT ?w ?n ?name WHERE { ?a schema:about ?i ; schema:isPartOf <https://id.wikipedia.org/> . ?i wdt:P856 ?w . ?i wikibase:sitelinks ?n . FILTER(?n >= 5) ?i rdfs:label ?name . FILTER(LANG(?name)="id") }`,
  "wikidata-dunia": `SELECT ?w ?n ?name WHERE { ?i wdt:P856 ?w . ?i wikibase:sitelinks ?n . FILTER(?n >= 12) ?i rdfs:label ?name . FILTER(LANG(?name)="en") }`,
};

async function get(url: string, init?: RequestInit): Promise<Buffer> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(120_000) });
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

async function download() {
  mkdirSync(CACHE, { recursive: true });
  await Promise.all([
    get("https://raw.githubusercontent.com/zakird/crux-top-lists/main/data/global/current.csv.gz").then((b) => writeFileSync(CACHE + "crux.csv", gunzipSync(b))),
    Promise.all([get(PD + "1.txt"), get(PD + "2.txt")]).then((b) => writeFileSync(CACHE + "phishing.txt", Buffer.concat([b[0]!, Buffer.from("\n"), b[1]!]))),
    ...Object.entries(QUERIES).map(([name, q]) =>
      get("https://qlever.dev/api/wikidata", { method: "POST", headers: { accept: "text/csv", "content-type": "application/sparql-query" }, body: `${PREFIX}\n${q}` }).then((b) => writeFileSync(`${CACHE}${name}.csv`, b))),
  ]);
}

const lines = (file: string) => readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
const csv = (line: string) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].map((m) => m[1]!.replace(/^"|"$/g, "").replace(/""/g, '"'));
/** "pelni" from "Pelayaran Nasional Indonesia": the letters come in order and start the same. */
function shortFor(label: string, name: string): boolean {
  if (label.length < 2 || label[0] !== name[0]) return false;
  let at = 0;
  for (const ch of name) if (ch === label[at]) at++;
  return at === label.length;
}
const plain = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Registrable domain when the address is the site's front page, not a page on someone else's site. */
function home(address: string): string | null {
  let u: URL;
  try { u = new URL(address); } catch { return null; }
  const p = parse(u.hostname, { allowPrivateDomains: true });
  // example.com has a Wikipedia article, but it is reserved for examples and nobody's site.
  if (/^example\.(com|net|org)$/.test(p.domain ?? "")) return null;
  if (!p.domain || !p.isIcann || u.search || u.pathname.replace(/\/$/, "")) return null;
  return u.hostname.replace(/^www\./, "") === p.domain ? p.domain : null;
}

if (process.argv.includes("--download")) await download();

const popular = new Map<string, number>();
for (const line of lines(CACHE + "crux.csv").slice(1)) {
  const cut = line.lastIndexOf(",");
  const d = parse(line.slice(0, cut), { allowPrivateDomains: true }).domain;
  const rank = Number(line.slice(cut + 1));
  if (d && !(popular.get(d)! <= rank)) popular.set(d, rank);
}

const phishing = new Set(lines(CACHE + "phishing.txt").map((h) => h.trim().toLowerCase().replace(/^www\./, "")));
const json = <T>(f: string) => JSON.parse(readFileSync(`extension/data/${f}`, "utf8")) as T;
const pasti = json<LenderList>("pasti.json").entries.flatMap((e) => e.domains);
const brands = json<Brand[]>("brands.json").flatMap((b) => [...b.domains, ...(b.also ?? [])]);
const komdigi = existsSync("extension/data/trustpositif/meta.json");
if (!komdigi) console.warn("No TrustPositif files: run npm run lists:trustpositif first, or blocked sites can get in.");
function blocked(d: string): boolean {
  const h = createHash("sha256").update(d).digest();
  return komdigi && inShard(new Uint8Array(readFileSync(`extension/data/trustpositif/${h.toString("hex", 0, 1)}.bin`)), new Uint8Array(h));
}

const found = new Map<string, { name: string; links: number; fit: number }>();
const mismatch = new Map<string, string>();
for (const q of Object.keys(QUERIES)) {
  for (const line of lines(`${CACHE}${q}.csv`).slice(1)) {
    const [address, links, name] = csv(line) as [string, string, string];
    const d = home(address);
    if (!d || !popular.has(d)) continue;
    if (!name || /^(category|kategori|template|templat|list of|daftar)\b/i.test(name)) continue;
    // Several things can share one site (nintendo.com is also Mario's), and a wrong entry can name any site.
    // So the address has to say the name too, in full or shortened.
    const label = plain(d.split(".")[0]!);
    const full = plain(name);
    const words = name.split(/[^\p{L}\p{N}]+/u).map(plain).filter((w) => w.length > 3);
    const fit = full === label ? 3 : (label.length > 2 && full.includes(label)) || (full.length > 3 && label.includes(full)) ? 2
      : shortFor(label, full) || words.some((w) => label.includes(w)) ? 1 : 0;
    if (!fit) { mismatch.set(d, name); continue; }
    const old = found.get(d);
    if (!old || fit > old.fit || (fit === old.fit && Number(links) > old.links)) found.set(d, { name, links: Number(links), fit });
  }
}

const out: Record<string, string> = {};
const dropped: Record<string, string[]> = { phishing: [], komdigi: [], pasti: [], platform: [], covered: [] };
for (const [d, e] of [...found].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const why = brands.includes(d) || RESTRICTED.test(d) ? "covered" : isOpenPlatform(d) ? "platform" : phishing.has(d) ? "phishing"
    : pasti.some((p) => isUnder(d, p)) ? "pasti" : blocked(d) ? "komdigi" : null;
  if (why) dropped[why]!.push(d);
  else out[d] = e.name;
}
const auto = Object.keys(out).length;
for (const line of existsSync("data/official-hand.txt") ? lines("data/official-hand.txt") : []) {
  if (line.startsWith("#")) continue;
  const [d, name] = line.split("|").map((s) => s.trim()) as [string, string];
  if (isOpenPlatform(d)) throw new Error(`${d}: anyone can publish there`);
  if (!brands.includes(d)) out[d] = name;
}

const asOf = new Date().toISOString().slice(0, 10);
writeFileSync("extension/data/official.json", JSON.stringify({ as_of: asOf, sites: out }, null, 0).replace(/","/g, '",\n"') + "\n");
console.log(`${auto} from Wikidata and Chrome, ${Object.keys(out).length - auto} added by hand, ${Object.keys(out).length} in total`);
const unclear = [...mismatch.keys()].filter((d) => !found.has(d));
console.log(`left out (name doesn't match the address): ${unclear.length}`);
if (process.argv.includes("--show")) console.log(unclear.filter((d) => d.endsWith(".id")).map((d) => `${d}=${mismatch.get(d)}`).join("; "));
for (const [why, list] of Object.entries(dropped)) console.log(`left out (${why}): ${list.length}  ${list.slice(0, 60).join(" ")}`);
