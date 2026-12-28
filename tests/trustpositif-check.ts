// Checks the converted TrustPositif list: known entries are found, invented and official addresses are not,
// and the built extension reads the same files inside Chrome.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import puppeteer from "puppeteer-core";
import { inShard, sha256 } from "../extension/src/engine/hash.ts";
import { URL_ } from "../tools/trustpositif.ts";
const dir = "extension/data/trustpositif", cache = new Map<string, Uint8Array>();
const has = async (h: string) => { const x = await sha256(h), n = x[0]!.toString(16).padStart(2, "0"); if (!cache.has(n)) cache.set(n, new Uint8Array(readFileSync(`${dir}/${n}.bin`))); return inShard(cache.get(n)!, x); };
const r = await fetch(URL_, { headers: { range: "bytes=0-20000" }, signal: AbortSignal.timeout(15000) });
const reader = r.body!.getReader(); const first = new TextDecoder().decode((await reader.read()).value); await reader.cancel();
const sample = first.split(/\r?\n/).slice(0, -1).map((s) => s.trim().toLowerCase().replace(/^www\./, "")).filter((s) => /^[^\s/:]+\.[^\s/:.]+$/.test(s)).slice(0, 200);
let found = 0; for (const h of sample) if (await has(h)) found++;
let wrong = 0; for (let i = 0; i < 200_000; i++) if (await has(`tidak-ada-${i}.example`)) wrong++;
const official = (JSON.parse(readFileSync("extension/data/brands.json", "utf8")) as { domains: string[] }[]).flatMap((b) => b.domains);
const listed = []; for (const d of official) if (await has(d)) listed.push(d);
console.log(`known entries found: ${found}/${sample.length} | invented addresses matched: ${wrong}/200000 | official domains listed: ${listed.join(", ") || "none"}`);
const b = await puppeteer.launch({ channel: "chrome", headless: true, enableExtensions: true, pipe: true });
const { id } = await b.installExtension(resolve("dist/personal"));
const p = await b.newPage(); await p.goto(`chrome-extension://${id}/popup.html`);
const x = await sha256(sample[0]!);
const bytes = await p.evaluate(async (n) => { const t = performance.now(); const a = [...new Uint8Array(await (await fetch(`/data/trustpositif/${n}.bin`)).arrayBuffer())]; return { a, ms: performance.now() - t }; }, x[0]!.toString(16).padStart(2, "0"));
console.log(`in Chrome: listed=${inShard(new Uint8Array(bytes.a), x)}, one lookup file read in ${bytes.ms.toFixed(0)} ms`);
await b.close();
