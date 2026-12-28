// Turns Komdigi's TrustPositif list (about 236 MB) into 256 small lookup files the extension can search on the device.
//   node tools/trustpositif.ts <file>        use a file you already downloaded
//   node tools/trustpositif.ts --download    read it straight from Komdigi, without saving the original
import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pathToFileURL } from "node:url";

export const URL_ = "https://trustpositif.komdigi.go.id/assets/db/domains_isp";

export async function convert(input: Readable, asOf: string, out: string) {
  const shards = Array.from({ length: 256 }, () => ({ v: new Uint32Array(1024), n: 0 }));
  let lines = 0;
  for await (const raw of createInterface({ input, crlfDelay: Infinity })) {
    const host = raw.trim().toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    if (!/^[^\s/:]+\.[^\s/:.]+$/.test(host)) continue;
    const h = createHash("sha256").update(host).digest();
    const s = shards[h[0]!]!;
    if (s.n === s.v.length) { const bigger = new Uint32Array(s.n * 2); bigger.set(s.v); s.v = bigger; }
    s.v[s.n++] = h.readUInt32BE(1);
    lines++;
  }
  if (!lines) throw new Error("No domains found: not a TrustPositif list, nothing was written.");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  let entries = 0;
  shards.forEach((s, i) => {
    const sorted = [...new Set(s.v.subarray(0, s.n).sort())];
    const b = Buffer.alloc(sorted.length * 4);
    sorted.forEach((x, k) => b.writeUInt32BE(x, k * 4));
    entries += sorted.length;
    writeFileSync(`${out}/${i.toString(16).padStart(2, "0")}.bin`, b);
  });
  writeFileSync(`${out}/meta.json`, JSON.stringify({ as_of: asOf, entries }));
  return { lines, entries };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const arg = process.argv[2];
  if (!arg) throw new Error("Give a file path, or --download");
  let input: Readable, asOf: string;
  if (arg === "--download") {
    const r = await fetch(URL_);
    if (!r.ok || !r.body) throw new Error(`Komdigi answered ${r.status}`);
    input = Readable.fromWeb(r.body as never);
    asOf = new Date(r.headers.get("last-modified") ?? Date.now()).toISOString().slice(0, 10);
  } else {
    input = createReadStream(arg);
    asOf = statSync(arg).mtime.toISOString().slice(0, 10);
  }
  const r = await convert(input, asOf, "extension/data/trustpositif");
  console.log(`${r.lines} lines, ${r.entries} entries, list of ${asOf}`);
}
