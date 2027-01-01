// Makes the five 1280×800 store screenshots in store/screenshots from the store build and the fictional demo sites.
// Run: node tools/build.ts --store --test, then node tools/store-shots.ts
import { mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import puppeteer, { type Page } from "puppeteer-core";
import punycode from "punycode/punycode.js";
import { sites } from "../fixtures/sites.ts";

const out = "store/screenshots"; mkdirSync(out, { recursive: true });
const fake = punycode.toASCII("bаnknusantara.co.id"); // the first "a" is Cyrillic
const served: Record<string, string> = { ...sites, [fake]: sites["bank-palsu"]! };
const server = createServer((q, r) => { const b = served[(q.headers.host ?? "").split(":")[0]!]; r.writeHead(b ? 200 : 404, { "content-type": "text/html; charset=utf-8" }).end(b ?? ""); });
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const port = (server.address() as { port: number }).port;
const browser = await puppeteer.launch({ channel: "chrome", headless: true, enableExtensions: true, pipe: true,
  args: [`--host-resolver-rules=${Object.keys(served).map((h) => `MAP ${h} 127.0.0.1`).join(",")}`, "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"] });
try {
  const { id } = await browser.installExtension(resolve("dist/test-store"));
  const w = (await (await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().includes(id))).worker())!;
  const base = `chrome-extension://${id}/`;
  const page = async (width: number, height: number, scale = 1) => { const p = await browser.newPage(); await p.setViewport({ width, height, deviceScaleFactor: scale }); return p; };
  const click = (p: Page, t: string) => p.evaluate((t) => ([...document.querySelectorAll("button")].find((b) => b.textContent!.includes(t)) as HTMLElement).click(), t);

  // Puppeteer's own waiting needs frame updates, which tabs in the background don't get.
  const until = async (p: Page, ready: () => unknown) => { for (let i = 0; i < 80; i++) { if (await p.evaluate(ready).catch(() => false)) return; await new Promise((r) => setTimeout(r, 125)); } throw new Error("Timed out on " + p.url()); };

  const welcome = await page(1280, 800);
  await welcome.goto(base + "onboarding.html"); await welcome.waitForSelector("button"); await click(welcome, "Lanjut");
  await welcome.evaluate(() => document.fonts.ready); await welcome.screenshot({ path: `${out}/5-persetujuan.png` });
  await click(welcome, "Setuju dan mulai"); await until(welcome, () => document.body.innerText.includes("Selesai"));

  const tabOf = async (host: string, verdict: string) => {
    const p = await page(1280, 800); await p.goto(`http://${host}:${port}/`).catch(() => {});
    for (let i = 0; i < 80; i++) {
      const hit = await w.evaluate(async (h, v) => Object.entries(await chrome.storage.session.get(null)).find(([, r]) => { const x = r as any; return x?.url?.includes(h + ":") && x.done && x.verdict === v; })?.[0], host, verdict);
      if (hit) return { p, tab: hit.slice(4) };
      await new Promise((r) => setTimeout(r, 125));
    }
    throw new Error(`${host} never became ${verdict}`);
  };
  const popup = async (host: string, verdict: string) => {
    const { tab } = await tabOf(host, verdict);
    const q = await page(360, 600, 2); await q.goto(`${base}popup.html?tab=${tab}`); await q.waitForSelector(".verdict"); await q.evaluate(() => document.fonts.ready);
    return Buffer.from(await q.screenshot()).toString("base64");
  };
  const font = readFileSync("dist/test-store/inter.woff2").toString("base64");
  const poster = async (file: string, title: string, text: string, image: string) => {
    const p = await page(1280, 800);
    await p.setContent(`<!doctype html><html lang="id"><style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font});font-weight:100 900}
      body{margin:0;width:1280px;height:800px;background:#D9E1F1;color:#192338;font-family:Inter;display:grid;grid-template-columns:1fr 432px;gap:72px;align-items:center;padding:0 88px;box-sizing:border-box}
      h1{font-size:52px;line-height:1.15;letter-spacing:-.02em;margin:0 0 20px;color:#1E2E4F;text-wrap:balance}p{font-size:22px;line-height:1.5;margin:0;color:#31487A}small{display:block;margin-top:40px;font-size:16px;color:#31487A}
      img{width:432px;height:720px;border-radius:16px;border:1px solid #8FB3E2;background:#fff}</style>
      <div><h1>${title}</h1><p>${text}</p><small>Contoh memakai situs fiktif. JanganAsalKlik bisa salah.</small></div><img src="data:image/png;base64,${image}">`);
    await p.evaluate(async () => { await document.fonts.ready; await document.images[0]!.decode(); });
    await p.screenshot({ path: `${out}/${file}.png` });
  };

  const loan = await tabOf("pinjamkilat.com", "bahaya");
  await until(loan.p, () => location.pathname === "/warning.html" && Boolean(document.querySelector(".verdict"))); await loan.p.bringToFront();
  await loan.p.evaluate(() => document.fonts.ready); await loan.p.screenshot({ path: `${out}/1-peringatan.png` });
  await poster("2-alamat-palsu", "Alamat palsu ketahuan, sampai ke hurufnya", "Satu huruf diganti supaya mirip situs bank. JanganAsalKlik menandai huruf itu dan menunjukkan alamat yang asli.", await popup(fake, "bahaya"));
  await poster("3-alasan", "Alasannya jelas, bukan cuma lampu merah", "Kamu melihat kenapa sebuah situs perlu dicek, lalu bisa memutuskan sendiri.", await popup("dapurbusari.shop", "hati-hati"));
  await poster("4-situs-resmi", "Situs yang alamatnya sudah kami cek", "Tanda hijau hanya muncul kalau alamatnya ada di daftar situs resmi kami. Kalau tidak ada tanda bahaya tapi situsnya belum kami kenal, hasilnya “Belum dikenal”.", await popup("banknusantara.co.id", "aman"));
} finally { await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]); server.close(); }
console.log("store/screenshots ready"); process.exit(0);
