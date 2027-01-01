// Opens the real, legitimate sites in real-sites.txt and lists every one that would get a warning. Any "bahaya" here is a bug.
// Build first: npm run build:test. Then: node tests/real-sites.ts [umum|umkm|lender|site names…]. "umum 1/3" runs a third of a group.
// The full run is slow, so start the parts as separate commands at the same time.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import puppeteer from "puppeteer-core";

const groups: Record<string, string[]> = {};
let group = "";
for (const line of readFileSync("tests/real-sites.txt", "utf8").split(/\r?\n/)) {
  const head = /^\[(\w+)\]$/.exec(line.trim())?.[1];
  if (head) groups[(group = head)] = [];
  else if (line.trim() && !line.startsWith("#")) groups[group]!.push(...line.trim().split(/\s+/));
}
// Every lender OJK licenses. Their own licence check can't fail, but every other flag can.
groups.lender = (JSON.parse(readFileSync("extension/data/ojk.json", "utf8")).entries as { domains: string[] }[]).flatMap((e) => e.domains.slice(0, 1));
const part = /^(\d+)\/(\d+)$/.exec(process.argv.at(-1) ?? "");
const args = process.argv.slice(2, part ? -1 : undefined);
const chosen = args.length ? args.flatMap((a) => (groups[a] ? groups[a].filter((_, i) => !part || i % Number(part[2]) === Number(part[1]) - 1).map((url) => ({ group: a, url })) : [{ group: "arg", url: a }]))
  : Object.entries(groups).filter(([g]) => g !== "blocked").flatMap(([g, urls]) => urls.map((url) => ({ group: g, url })));

// Verdicts, or why the page doesn't count: "no page" (dead or refused), "bot check" (we saw a challenge, not the site).
interface Result { group: string; url: string; host: string; title: string; verdict: string; flags: string[]; failed: string[] }
const results: Result[] = [];
const BOT = /^(just a moment|attention required|access denied|403|forbidden|request rejected|robot|are you human|security check|verifying|one moment|checking your browser|let's confirm)/i;

const browser = await puppeteer.launch({ channel: "chrome", headless: true, enableExtensions: true, pipe: true });
const { id } = await browser.installExtension(resolve("dist/test"));
const w = (await (await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().includes(id), { timeout: 8000 })).worker())!;
// fullPage is off so a "bahaya" page stays open and can be read here instead of moving to the warning page.
await w.evaluate(async () => { await chrome.storage.local.set({ settings: { consentAt: "test", auto: true, fullPage: false } });
  await chrome.scripting.registerContentScripts([{ id: "page-reader", matches: ["http://*/*", "https://*/*"], js: ["content.js"], runAt: "document_idle" }]); });

const report = (host: string) => w.evaluate(async (h) => (Object.values(await chrome.storage.session.get(null)) as any[])
  .find((v) => { try { return new URL(v.url).host === h; } catch { return false; } }), host);

async function visit({ group, url }: { group: string; url: string }): Promise<Result> {
  const p = await browser.newPage();
  try {
    let slow = false;
    const open = (address: string) => p.goto(address, { waitUntil: "domcontentloaded", timeout: 15_000 }).then((r) => r?.status() ?? 0, (e) => { slow = /timeout/i.test(String(e)); return 0; });
    let status = await open("https://" + url);
    if (!status && !slow && !url.startsWith("www.")) status = await open("https://www." + url); // some only answer on www
    let r: any, host = "";
    for (let i = 0; status && status < 400 && i < 50 && !r?.done; i++) {
      await new Promise((x) => setTimeout(x, 200));
      host = new URL(p.url()).host; // read each time: some sites move to another address after loading
      r = await report(host);
    }
    // The extension reads a page again when it changes, so give a warned page time to finish loading.
    const first = r?.verdict;
    if (["bahaya", "hati-hati"].includes(first)) { await new Promise((x) => setTimeout(x, 5000)); r = (await report(host)) ?? r; }
    if (first !== r?.verdict) console.log(`${url}: ${first} at first, then ${r.verdict}`);
    const title = (await p.title().catch(() => "")).trim().replace(/\s+/g, " ").slice(0, 70);
    const verdict = BOT.test(title) ? "bot check" : !status || status >= 400 ? "no page" : !r ? "not checked" : !r.done ? "not finished" : r.verdict;
    return { group, url, host, title, verdict, failed: r?.failed ?? [],
      flags: (r?.flags ?? []).map((f: any) => `${f.id}:${f.weight} ${f.title}${f.quote ? ` "${f.quote}"` : ""}${f.id === "2" ? ` ${f.detail}` : ""}`) };
  } finally { await p.close().catch(() => {}); }
}

const queue = [...chosen];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let s; (s = queue.shift()); ) {
    // A page that hangs must not hold up the rest.
    const limit = new Promise<never>((_, no) => setTimeout(() => no(new Error("took over 45 seconds")), 45_000).unref());
    const r = await Promise.race([visit(s), limit]).catch((e): Result => ({ ...s!, host: "", title: String(e).slice(0, 70), verdict: "not checked", flags: [], failed: [] }));
    results.push(r);
    if (!["aman", "belum-dikenal"].includes(r.verdict) || r.failed.length)
      console.log(`${r.verdict.padEnd(13)}${r.group.padEnd(7)}${r.url.slice(0, 40).padEnd(42)}${r.flags.join(" | ")}${r.failed.length ? ` failed: ${r.failed}` : ""}  [${r.host} | ${r.title}]`);
  }
}));
await Promise.race([browser.close(), new Promise((x) => setTimeout(x, 5000))]);

const VERDICTS = ["bahaya", "hati-hati", "belum-dikenal", "aman"];
for (const g of [...new Set(results.map((r) => r.group))]) {
  const count: Record<string, number> = {};
  for (const r of results) if (r.group === g) count[r.verdict] = (count[r.verdict] ?? 0) + 1;
  console.log(g, "checked:", results.filter((r) => r.group === g && VERDICTS.includes(r.verdict)).length, count);
}
mkdirSync("dist", { recursive: true });
writeFileSync(`dist/real-sites-${process.env.OUT ?? ""}${args.length === 1 && groups[args[0]!] ? args[0] : "all"}${part ? `-${part[1]}` : ""}.json`, JSON.stringify(results, null, 1));
console.log("All results, with page titles: dist/real-sites-*.json");
process.exit(0);
