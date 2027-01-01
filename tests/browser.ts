// Loads the test build in the installed Chrome with a throwaway profile and visits the demo sites.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import puppeteer, { type Page } from "puppeteer-core";
import punycode from "punycode/punycode.js";
import { sites } from "../fixtures/sites.ts";

// "store" tests the store variant, without TrustPositif and OpenPhish.
const storeBuild = process.argv[2] === "store";
const shots = storeBuild ? "dist/screens-store" : "dist/screens"; mkdirSync(shots, { recursive: true });
// The fake bank address uses a Cyrillic letter; work out its real punycode form here.
const fake = punycode.toASCII("bаnknusantara.co.id");
const served: Record<string, string> = { ...sites, [fake]: sites["bank-palsu"]! };
const server = createServer((q, r) => { const b = served[(q.headers.host ?? "").split(":")[0]!]; r.writeHead(b ? 200 : 404, { "content-type": "text/html; charset=utf-8" }).end(b ?? ""); });
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const port = (server.address() as { port: number }).port;
const browser = await puppeteer.launch({ channel: "chrome", headless: true, enableExtensions: true, pipe: true,
  args: [`--host-resolver-rules=${Object.keys(served).map((h) => `MAP ${h} 127.0.0.1`).join(",")}`, "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"] });
const failures: string[] = [];
const step = async (name: string, f: () => Promise<void>) => { try { await f(); console.log("ok   " + name); } catch (e) { failures.push(name); console.log("FAIL " + name + "\n     " + String((e as Error).message).split("\n").slice(0, 6).join("\n     ")); } };
const until = async <T>(f: () => Promise<T | undefined | false | null>, what: string): Promise<T> => { for (let i = 0; i < 80; i++) { const v = await f().catch(() => null); if (v) return v; await new Promise((r) => setTimeout(r, 125)); } throw new Error("Timed out: " + what); };

try {
  const { id } = await browser.installExtension(resolve(storeBuild ? "dist/test-store" : "dist/test"));
  const worker = (await (await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().includes(id), { timeout: 8000 })).worker())!;
  const base = `chrome-extension://${id}/`;
  const report = (host: string) => worker.evaluate(async (h) => (Object.values(await chrome.storage.session.get(null)) as { url?: string; done?: boolean }[]).find((v) => v?.url?.includes(h + ":")), host) as Promise<any>;
  const go = async (host: string) => { const p = await browser.newPage(); await p.setViewport({ width: 1280, height: 860 }); await p.goto(`http://${host}:${port}/`).catch(() => {}); return p; };
  const text = (p: Page) => p.evaluate(() => document.body.innerText);
  const click = (p: Page, t: string) => p.evaluate((t) => ([...document.querySelectorAll("button")].find((b) => b.textContent!.includes(t)) as HTMLElement).click(), t);
  const scripts = () => worker.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).length);

  await step("nothing is read before consent", async () => {
    assert.equal(await scripts(), 0);
    const p = await go("tokopromo-hp.shop"); await new Promise((r) => setTimeout(r, 700));
    assert.equal(await report("tokopromo-hp.shop"), undefined); await p.close();
  });
  await step("onboarding: read, agree, active", async () => {
    const p = await browser.newPage(); await p.setViewport({ width: 1280, height: 860 }); await p.goto(base + "onboarding.html");
    await p.waitForSelector("button"); await click(p, "Lanjut");
    assert.match(await text(p), /nama domainnya saja/); assert.doesNotMatch(await text(p), /Izin belum diberikan/);
    await p.screenshot({ path: `${shots}/onboarding.png` }); await click(p, "Setuju dan mulai");
    await until(async () => (await scripts()) === 1, "content script"); await p.close();
  });
  await Promise.all(([["tokopromo-hp.shop", "bahaya"], [fake, "bahaya"], ["pinjamkilat.com", "bahaya"], ["dapurbusari.shop", "hati-hati"], ["beritaharian.com", "belum-dikenal"], ["banknusantara.co.id", "aman"], ["berubah.tokolama.shop", "hati-hati"]] as const).map(([host, want]) =>
    step(`${host} is ${want}`, async () => {
      const p = await go(host);
      const r = await until(async () => { const r = await report(host); return r?.done && r.verdict === want && r; }, `${want}, got ${JSON.stringify(await report(host))}`);
      if (want === "bahaya") await until(async () => p.url().startsWith(base + "warning.html"), "warning page");
      const tab = await worker.evaluate(async (u) => Object.entries(await chrome.storage.session.get(null)).find(([, v]) => (v as { url?: string }).url === u)![0].slice(4), r.url);
      const short = host.split(".")[0]!;
      if (want === "bahaya") { await p.bringToFront(); await p.screenshot({ path: `${shots}/warning-${short}.png` }); }
      const q = await browser.newPage(); await q.setViewport({ width: 360, height: 600 }); await q.goto(`${base}popup.html?tab=${tab}`); await q.waitForSelector(".verdict");
      await q.screenshot({ path: `${shots}/popup-${short}.png` }); await q.close();
    })));
  await step("text typed in an editor is not read", async () => {
    const p = await go("catatan.com"); const first = await until(async () => { const r = await report("catatan.com"); return r?.done && r; }, "first check");
    for (const id of ["#area", "#editor"]) { await p.click(id); await p.keyboard.type("a"); await p.keyboard.press("Enter"); await p.keyboard.type("Akun anda akan diblokir"); }
    // A change outside the editor makes the extension read the page again, with the typed text on it.
    await p.evaluate(() => document.body.insertAdjacentHTML("beforeend", "<button>Checkout</button>"));
    const r = await until(async () => { const r = await report("catatan.com"); return r?.done && r.run !== first.run && r; }, "second check");
    // The page's own words around the editor are still read, whatever was typed.
    assert.match(r.flags.find((f: any) => f.id === "14")?.quote ?? "", /Sisa 2 jam/i); assert.doesNotMatch(JSON.stringify(r), /diblokir/); await p.close();
  });
  await step("report a wrong result: shown first, site name only", async () => {
    const [tab] = await worker.evaluate(async () => Object.entries(await chrome.storage.session.get(null)).filter(([, v]) => (v as { host?: string }).host === "dapurbusari.shop").map(([k]) => k.slice(4)));
    const p = await browser.newPage(); await p.setViewport({ width: 360, height: 600 }); await p.goto(`${base}popup.html?tab=${tab}`); await p.waitForSelector(".verdict");
    await p.evaluate(() => { chrome.tabs.create = ((o: { url: string }) => { document.body.dataset.opened = o.url; return Promise.resolve(); }) as any; });
    await click(p, "Situs ini aman?"); const shown = await p.$eval(".wrong pre", (e) => e.textContent!);
    assert.match(shown, /Situs: dapurbusari\.shop\n/); assert.doesNotMatch(shown, /http|“/);
    assert.equal(await p.evaluate(() => document.body.dataset.opened), undefined);
    await p.screenshot({ path: `${shots}/report.png` });
    await click(p, "Lapor lewat GitHub"); const u = new URL((await p.evaluate(() => document.body.dataset.opened))!);
    assert.equal(u.origin + u.pathname, "https://github.com/tubagusafif25/Waspada.ai/issues/new"); assert.equal(u.searchParams.get("body"), shown); await p.close();
  });
  await step("privacy policy opens from inside the extension", async () => {
    const p = await browser.newPage(); await p.setViewport({ width: 1280, height: 860 });
    for (const from of ["onboarding.html", "settings.html"]) {
      await p.goto(base + from); await p.waitForSelector("button"); if (from[0] === "o") await click(p, "Lanjut");
      assert.equal(await p.waitForSelector("a[href='privasi.html']").then((a) => a!.evaluate((e) => (e as HTMLAnchorElement).href)), base + "privasi.html");
    }
    await p.goto(base + "privasi.html"); assert.match(await text(p), /Kebijakan Privasi JanganAsalKlik/);
    await p.screenshot({ path: `${shots}/privasi.png`, fullPage: true }); await p.close();
  });
  await step("continue anyway, then the reminder and no second warning", async () => {
    const p = (await browser.pages()).find((p) => p.url().includes("warning.html"))!; await p.bringToFront();
    const host = await p.evaluate(() => document.querySelector(".host")!.textContent!);
    await click(p, "Tetap lanjut"); await until(async () => p.url().startsWith("http://"), "site"); 
    await until(() => p.evaluate(() => Boolean(document.querySelector("janganasalklik-pengingat"))), "reminder on " + host);
    assert.ok(p.url().startsWith("http://"));
  });
  await step("leave goes to an empty tab", async () => {
    const p = (await browser.pages()).find((p) => p.url().includes("warning.html"))!;
    await click(p, "Keluar dari halaman"); await until(async () => p.url().startsWith("chrome://new"), "new tab, got " + p.url());
  });
  await step("code in web pages can't read the settings", async () => {
    const got = await worker.evaluate(async (u) => { const [t] = await chrome.tabs.query({ url: u }); const [r] = await chrome.scripting.executeScript({ target: { tabId: t!.id! }, func: async () => { try { return "read: " + JSON.stringify(await chrome.storage.local.get()); } catch { return "blocked"; } } }); return r!.result; }, "http://dapurbusari.shop/*");
    assert.equal(got, "blocked");
  });
  await step("settings: switching off stops reading", async () => {
    const p = await browser.newPage(); await p.setViewport({ width: 1280, height: 1100 }); await p.goto(base + "settings.html"); await p.waitForSelector("#auto");
    await p.screenshot({ path: `${shots}/settings.png`, fullPage: true });
    await p.click("#auto"); await until(async () => (await scripts()) === 0, "script removed"); await p.close();
  });
} finally { await browser.close(); server.close(); }
console.log(failures.length ? `${failures.length} failed` : "all passed"); process.exit(failures.length ? 1 : 0);
