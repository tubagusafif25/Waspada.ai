// Pre-release checks on the store variant: local check speed, everything the extension sends, and the reviewer's examples.
// Run: node tools/build.ts --store --test, then node tests/release.ts. Run it alone, or other work skews the times.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import puppeteer from "puppeteer-core";

const SHOP = "toko-uji-jaringan.com";
const server = createServer((_, r) => r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(`<!doctype html><title>Toko</title><h1>Toko</h1><p>Tambah ke keranjang. Checkout sekarang.</p><form><input id="pin" name="pin" type="password"><textarea id="area"></textarea></form><div id="editor" contenteditable style="min-height:40px"></div>`));
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const port = (server.address() as { port: number }).port;
const browser = await puppeteer.launch({ channel: "chrome", headless: true, enableExtensions: true, pipe: true,
  args: [`--host-resolver-rules=MAP ${SHOP} 127.0.0.1`, "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"] });
let failed = 0;
const step = async (name: string, f: () => Promise<void>) => { try { await f(); console.log("ok   " + name); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${String((e as Error).message).slice(0, 600)}`); } };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

try {
  const { id } = await browser.installExtension(resolve("dist/test-store"));
  const target = await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().includes(id), { timeout: 8000 });
  const w = (await target.worker())!;
  const register = (on: boolean) => w.evaluate(async (on) => {
    await chrome.scripting.unregisterContentScripts().catch(() => {});
    if (on) await chrome.scripting.registerContentScripts([{ id: "page-reader", matches: ["http://*/*", "https://*/*"], js: ["content.js"], runAt: "document_idle" }]);
  }, on);
  const settings = (more: object) => w.evaluate((more) => chrome.storage.local.set({ settings: { consentAt: "test", auto: true, fullPage: false, ...more } }), more);
  const report = (host: string) => w.evaluate(async (h) => (Object.values(await chrome.storage.session.get(null)) as any[]).find((v) => v?.url?.includes(h)), host);
  const waitFor = async (host: string, ok: (r: any) => boolean) => { let r: any; for (let i = 0; i < 100; i++) { r = await report(host); if (r?.done && ok(r)) return r; await sleep(150); } throw new Error(`last result: ${JSON.stringify(r)}`); };

  await step("sends only what consent-and-data.md lists", async () => {
    const sent: { url: string; method: string; body: string; headers: string }[] = [];
    const cdp = await target.createCDPSession();
    await cdp.send("Network.enable");
    cdp.on("Network.requestWillBeSent", (e) => void sent.push({ url: e.request.url, method: e.request.method, body: e.request.postData ?? "", headers: JSON.stringify(e.request.headers) }));
    await register(true);
    for (const keys of [{}, { safebrowsingKey: "KUNCI-UJI", webriskKey: "KUNCI-UJI" }]) {
      await settings(keys); await w.evaluate(() => chrome.storage.local.remove("ages"));
      const from = sent.length;
      const p = await browser.newPage(); await p.goto(`http://${SHOP}:${port}/akun/jalur-rahasia?token=token-rahasia#bagian-rahasia`);
      const first = await waitFor(SHOP, () => true);
      await p.type("#pin", "ketikan-rahasia"); await p.type("#area", "ketikan-rahasia"); await p.click("#editor"); await p.keyboard.type("ketikan-rahasia");
      await p.evaluate(() => document.body.insertAdjacentHTML("beforeend", "<p>Sisa 2 jam lagi!</p>"));
      await waitFor(SHOP, (r) => r.run !== first.run);
      await p.close(); await sleep(300);
      const now = sent.slice(from).filter((s) => !s.url.startsWith("chrome-extension://"));
      for (const s of now) console.log(`     ${s.method} ${s.url.replace(/KUNCI-UJI/g, "<key>")} ${s.body}`);
      assert.ok(now.length > 0, "nothing was recorded, so this proves nothing");
      for (const s of now) {
        assert.doesNotMatch(decodeURIComponent(s.url) + s.body + s.headers, /rahasia|cookie/i);
        const host = new URL(s.url).host;
        if (/(safebrowsing|webrisk)\.googleapis\.com$/.test(host)) { assert.ok("webriskKey" in keys, "Google was asked without a key"); if (host.startsWith("safebrowsing")) assert.ok(!(s.url + s.body).includes(SHOP), "Safe Browsing got the address"); }
        else assert.match(s.url, new RegExp(`/domain/${SHOP.replaceAll(".", "\\.")}$`));
      }
    }
    assert.doesNotMatch(readFileSync("dist/store/content.js", "utf8"), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
    await cdp.detach();
  });

  await settings({});
  await step("the reviewer's examples in store/reviewer-notes.md give the stated result", async () => {
    const notes = readFileSync("store/reviewer-notes.md", "utf8");
    const wants = [...notes.matchAll(/^Result: (\S+)[^]*?```js\n([^]*?)```/gm)];
    assert.equal(wants.length, 2);
    for (const [, want, code] of wants) {
      const p = await browser.newPage(); await p.goto("https://example.com/"); const first = await waitFor("example.com", () => true);
      assert.equal(first.verdict, "belum-dikenal");
      await p.evaluate(code!); await waitFor("example.com", (r) => r.verdict === want); await p.close();
    }
    const p = await browser.newPage(); await p.goto("https://www.ojk.go.id/", { waitUntil: "domcontentloaded", timeout: 30_000 });
    await waitFor("ojk.go.id", (r) => r.verdict === "aman"); await p.close();
  });

  await step("local check under 300 ms", async () => {
    await register(false);
    const all: number[] = [];
    // Opened together, then measured one at a time.
    const pages = await Promise.all(["https://www.detik.com/", "https://www.kompas.com/", "https://www.blibli.com/", "https://www.traveloka.com/id-id", "https://id.wikipedia.org/wiki/Indonesia", "https://www.bca.co.id/", "https://github.com/login"].map(async (url) => {
      const p = await browser.newPage(); await p.setViewport({ width: 1280, height: 800 });
      const status = await p.goto(url, { waitUntil: "load", timeout: 15_000 }).then((r) => r!.status(), (e) => (/timeout/i.test(String(e)) ? 200 : 0));
      return { url, p, opened: status > 0 && status < 400 };
    }));
    await sleep(2000);
    for (const { url, p, opened } of pages) {
      if (!opened) { console.log(`     ${new URL(url).host} did not open, skipped`); await p.close(); continue; }
      // From starting the page reader to the first stored verdict, before any online source answers.
      const times = await w.evaluate(async (host) => {
        const tab = (await chrome.tabs.query({})).find((t) => t.url?.includes(host)); const out: number[] = [];
        for (let i = 0; tab && i < 5; i++) out.push(await new Promise<number>((ok) => {
          const t0 = performance.now();
          const seen = (c: object) => { if (!(`tab:${tab.id}` in c)) return; chrome.storage.session.onChanged.removeListener(seen); ok(performance.now() - t0); };
          chrome.storage.session.onChanged.addListener(seen); setTimeout(() => ok(-1), 3000);
          void chrome.scripting.executeScript({ target: { tabId: tab.id! }, files: ["content.js"] });
        }).finally(() => new Promise((r) => setTimeout(r, 150))));
        return out;
      }, new URL(url).host);
      const size = await p.evaluate(() => document.querySelectorAll("*").length).catch(() => 0);
      console.log(`     ${new URL(url).host.padEnd(22)}${String(size).padStart(6)} elements  ${times.map((t) => Math.round(t)).join(", ") || "not opened"} ms`);
      all.push(...times); await p.close();
    }
    assert.ok(all.length >= 25 && !all.includes(-1), "too few measurements"); console.log(`     slowest: ${Math.round(Math.max(...all))} ms of ${all.length} checks`);
    assert.ok(Math.max(...all) < 300);
  });
} finally { await Promise.race([browser.close(), sleep(5000)]); server.close(); }
console.log(failed ? `${failed} failed` : "all passed"); process.exit(failed ? 1 : 0);
