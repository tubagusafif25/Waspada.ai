// Turns an OJK or Satgas PASTI PDF into ojk.json or pasti.json.
//   npm run lists -- ojk "data/source/ojk-2026-11-30.pdf" "30 November 2026"
//   npm run lists -- pasti "data/source/pasti-....pdf" "30 November 2026"      add --force after checking a big change
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parse } from "tldts";
import { normalizeCompany } from "../extension/src/engine/text.ts";
import type { LenderList } from "../extension/src/engine/types.ts";

// Anyone can publish on these, so one bad page there must never mark the whole site.
const PLATFORM = /(^|\.)(tiktok|facebook|instagram|youtube|twitter|x|google|apple|whatsapp|telegram|medium|linktr|github|softonic|softonic-id|aptoide|uptodown|apkpure|apkcombo|shopee|tokopedia|bukalapak|lazada|microsoft|amazonaws|scribd|quora|linkedin|threads|pinterest|wordpress|blogspot|wixsite|weebly)\.[a-z.]{2,6}$|^(wa|t|fb)\.me$|^bit\.ly$|^s\.id$|^linktr\.ee$/;

export interface Cell { x: number; y: number; s: string }

/** The host of an address as written in the PDF, or null when it can't stand for one site. */
export function hostOf(text: string): string | null {
  const m = /^(?:https?:\/\/)?([a-z0-9.-]+\.[a-z]{2,})(?::\d+)?(?:[/?#].*)?$/i.exec(text.replace(/\s+/g, ""));
  if (!m) return null;
  const host = m[1]!.toLowerCase().replace(/^www\./, "");
  const { domain, isIcann, isPrivate } = parse(host, { allowPrivateDomains: true });
  if (!domain || !(isIcann || isPrivate)) return null;
  // A page on a platform is skipped, but a site of its own there (nama.blogspot.com) is kept.
  if (PLATFORM.test(host)) {
    const own = parse(host).domain;
    if (host === own || /^(m|id|en|play|apps|sites|docs|forms|drive|vt|web)\./.test(host)) return null;
  }
  return host;
}

/** OJK directory page: number, company, product, licence, date, type, website. Wrapped cells are centred on their row. */
export function ojkPage(cells: Cell[]): { no: number; name: string; brand: string; site: string }[] {
  const rows = cells.filter((c) => c.x < 60 && /^\d+$/.test(c.s)).map((c) => ({ no: Number(c.s), y: c.y, cells: [] as Cell[] }));
  const top = Math.max(...rows.map((r) => r.y)) + 14;
  for (const c of cells) {
    if (c.x < 60 || c.y > top) continue;
    rows.reduce((a, b) => (Math.abs(b.y - c.y) < Math.abs(a.y - c.y) ? b : a)).cells.push(c);
  }
  return rows.map((r) => {
    const col = (from: number, to: number, glue: string) =>
      r.cells.filter((c) => c.x >= from && c.x < to).sort((a, b) => b.y - a.y || a.x - b.x).map((c) => c.s.trim()).join(glue).trim();
    return { no: r.no, name: col(60, 205, " "), brand: col(205, 326, " "), site: col(590, 750, "") };
  });
}

/** Satgas PASTI page: "12 https://…" in the first column. Wrapped addresses continue below their row. */
export function pastiPage(cells: Cell[]): string[] {
  const out: string[] = [];
  let open = false;
  for (const c of cells.filter((c) => c.x < 365).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const start = /^\d+\s+(.*)$/.exec(c.s.trim());
    if (start) { out.push(start[1]!); open = true; }
    else if (/^\d+$/.test(c.s.trim())) { out.push(""); open = true; }
    else if (open && !/^(nomor|url)$/i.test(c.s.trim())) out[out.length - 1] += c.s.trim();
  }
  return out;
}

async function pages(path: string): Promise<Cell[][]> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)), verbosity: 0 }).promise;
  const out: Cell[][] = [];
  for (let n = 1; n <= doc.numPages; n++)
    out.push((await (await doc.getPage(n)).getTextContent()).items.flatMap((i) => ("str" in i && i.str.trim() ? [{ x: i.transform[4], y: i.transform[5], s: i.str }] : [])));
  return out;
}

async function convert(kind: "ojk" | "pasti", path: string): Promise<LenderList["entries"]> {
  const all = await pages(path);
  if (kind === "pasti") {
    const written = all.flatMap(pastiPage);
    const skipped = written.filter((w) => !hostOf(w));
    console.log(`${written.length} rows. Skipped, not one site of their own: ${skipped.join(" , ") || "none"}`);
    return [...new Set(written.map(hostOf).filter((h) => h !== null))].map((h) => ({ name: h, domains: [h] }));
  }
  const rows = all.flatMap(ojkPage);
  rows.forEach((r, i) => { if (r.no !== i + 1) throw new Error(`Row ${i + 1} reads as number ${r.no}. The layout changed, check the PDF.`); });
  return rows.map((r) => {
    if (!/^PT /.test(r.name)) throw new Error(`Row ${r.no} has no company name: "${r.name}"`);
    const host = hostOf(r.site);
    if (!host) console.log(`No website read for ${r.no}. ${r.name}: "${r.site}"`);
    // p2p.contoh.co.id belongs to a licensed lender, so contoh.co.id does too.
    return { name: r.name, brand: r.brand, domains: host ? [parse(host, { allowPrivateDomains: true }).domain!] : [] };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [kind, path, asOf] = process.argv.slice(2);
  if ((kind !== "ojk" && kind !== "pasti") || !path || !asOf) throw new Error('Use: npm run lists -- ojk|pasti "file.pdf" "30 November 2026"');
  const file = `extension/data/${kind}.json`;
  const old = JSON.parse(readFileSync(file, "utf8")) as LenderList;
  const found = await convert(kind, path);
  // Each Satgas PDF holds only that period's sites, so they add up. The OJK directory is complete each time.
  const known = new Set(old.entries.map((e) => e.name));
  const entries = kind === "pasti" ? [...old.entries, ...found.filter((e) => !known.has(e.name))] : found;
  const names = (l: LenderList["entries"]) => new Set(l.map((e) => normalizeCompany(e.name)));
  const [a, b] = [names(old.entries), names(entries)];
  const added = [...b].filter((x) => !a.has(x)), removed = [...a].filter((x) => !b.has(x));
  console.log(`${entries.length} entries, ${entries.filter((e) => e.domains.length).length} with a website`);
  console.log("Added:", added.join(", ") || "none", "\nRemoved:", removed.join(", ") || "none");
  if (!found.length) throw new Error("Nothing found in this PDF. The old list was kept.");
  if (kind === "ojk" && old.entries.length && added.length + removed.length > old.entries.length * 0.1 && !process.argv.includes("--force"))
    throw new Error("More than 10% changed. The old list was kept. Check the PDF, then run again with --force.");
  writeFileSync(file, JSON.stringify({ as_of: asOf, checked_on: new Date().toISOString().slice(0, 10), entries }, null, 1) + "\n");
  console.log(`Saved ${file}. Compare it with the PDF before building.`);
}
