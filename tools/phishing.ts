// Turns the public Phishing.Database list (MIT licence) into 256 small lookup files, like tools/trustpositif.ts.
//   node tools/phishing.ts     uses data/source/cache/phishing.txt and crux.csv, fetched by: node tools/official.ts --download
// The list has mistakes, so sites that many people visit and sites we recognise are taken out first.
import { readFileSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { parse } from "tldts";
import { RESTRICTED } from "../extension/src/engine/url.ts";
import { convert } from "./trustpositif.ts";

const CACHE = "data/source/cache/";
const lines = (f: string) => readFileSync(f, "utf8").split(/\r?\n/).map((l) => l.trim().toLowerCase()).filter(Boolean);
const bare = (h: string) => h.replace(/^www\./, "");
const json = (f: string) => JSON.parse(readFileSync("extension/data/" + f, "utf8"));

const popular = new Set<string>();
for (const line of lines(CACHE + "crux.csv").slice(1)) {
  const host = line.slice(line.indexOf("//") + 2, line.lastIndexOf(",")).replace(/:\d+$/, "");
  popular.add(bare(host)).add(parse(host, { allowPrivateDomains: true }).domain ?? host);
}
const known = new Set<string>([
  ...Object.keys(json("official.json").sites),
  ...[...json("brands.json"), ...json("ojk.json").entries].flatMap((e: { domains: string[] }) => e.domains),
]);

const all = [...new Set(lines(CACHE + "phishing.txt").map(bare))];
const keep = all.filter((h) => {
  const p = parse(h, { allowPrivateDomains: true });
  return p.domain && !p.isIp && !popular.has(h) && !known.has(h) && !(h === p.domain && RESTRICTED.test(h));
});
const r = await convert(Readable.from(keep.map((h) => h + "\n")), statSync(CACHE + "phishing.txt").mtime.toISOString().slice(0, 10), "extension/data/phishing");
console.log(`${all.length} hosts in the list, ${all.length - keep.length} left out as popular, known or not an address, ${r.entries} entries written`);
