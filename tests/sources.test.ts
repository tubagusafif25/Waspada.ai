import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";
import { expressions, hostChain, inShard, sha256, toBase64 } from "../extension/src/engine/hash.ts";
(globalThis as Record<string, unknown>).__STORE__ = false; (globalThis as Record<string, unknown>).__TEST__ = false;
const { safeBrowsing, webRisk } = await import("../extension/src/sources/google.ts");
const { inFeed } = await import("../extension/src/sources/openphish.ts");
const { convert } = await import("../tools/trustpositif.ts");
const { hostOf, ojkPage, pastiPage } = await import("../tools/lists.ts");

test("Google's own examples for URL expressions", () => {
  const same = (u: string, want: string[]) => assert.deepEqual(expressions(u).sort(), want.sort());
  same("http://a.b.com/1/2.html?param=1", ["a.b.com", "b.com"].flatMap((h) => ["/1/2.html?param=1", "/1/2.html", "/", "/1/"].map((p) => h + p)));
  same("http://a.b.c.d.e.f.com/1.html", ["a.b.c.d.e.f.com", "c.d.e.f.com", "d.e.f.com", "e.f.com", "f.com"].flatMap((h) => [h + "/1.html", h + "/"]));
  same("http://1.2.3.4/1/", ["1.2.3.4/1/", "1.2.3.4/"]);
  same("http://example.co.uk/1", ["example.co.uk/1", "example.co.uk/"]);
});
const memory = () => { const m = new Map(); return { get: async (k: string) => m.get(k), set: async (k: string, v: unknown) => void m.set(k, v) }; };
const answer = (body: unknown, status = 200) => { const calls: string[] = []; return { calls, get: (async (u: string) => (calls.push(String(u)), new Response(JSON.stringify(body), { status }))) as unknown as typeof fetch }; };

test("Safe Browsing: match, cache, privacy, ignored attributes, errors", async () => {
  const hash = toBase64(await sha256("buruk.example.com/"));
  const hit = (attributes?: string[]) => ({ fullHashes: [{ fullHash: hash, fullHashDetails: [{ threatType: "SOCIAL_ENGINEERING", attributes }] }], cacheDuration: "300s" });
  const a = answer(hit()), c = memory();
  assert.equal((await safeBrowsing("https://buruk.example.com/masuk?u=rahasia", "K", c, a.get)).state, "listed");
  assert.ok(!/buruk|rahasia/.test(a.calls[0]!));
  for (const p of new URL(a.calls[0]!).searchParams.getAll("hashPrefixes")) assert.equal(atob(p).length, 4);
  assert.equal((await safeBrowsing("https://buruk.example.com/masuk?u=rahasia", "K", c, a.get)).state, "listed");
  assert.equal(a.calls.length, 1);
  assert.equal((await safeBrowsing("https://buruk.example.com/", "K", memory(), answer(hit(["CANARY"])).get)).state, "clean");
  assert.equal((await safeBrowsing("https://baik.example.com/", "K", memory(), answer({}).get)).state, "clean");
  assert.deepEqual(await safeBrowsing("https://a.com/", "K", memory(), answer({ error: { message: "API key not valid." } }, 400).get), { state: "error", detail: "API key not valid." });
});
test("Web Risk sends the site name only", async () => {
  const a = answer({ threat: { threatTypes: ["MALWARE"], expireTime: new Date(Date.now() + 1e6).toISOString() } });
  assert.equal((await webRisk("a.com", "K", memory(), a.get)).state, "listed");
  assert.equal(new URL(a.calls[0]!).searchParams.get("uri"), "https://a.com/");
  assert.equal((await webRisk("a.com", "K", memory(), answer({}).get)).state, "clean");
});
test("OpenPhish matching", () => {
  const feed = ["https://jahat.com/", "https://sites.example.com/view/bca", "bukan url"];
  assert.ok(inFeed("https://www.jahat.com/apa/saja", feed)); assert.ok(inFeed("https://sites.example.com/view/bca/", feed));
  assert.ok(!inFeed("https://sites.example.com/view/lain", feed));
});
test("TrustPositif conversion and lookup", async () => {
  const dir = join(mkdtempSync(join(tmpdir(), "tp-")), "out");
  const many = Array.from({ length: 5000 }, (_, i) => `situs${i}.com`);
  await convert(Readable.from([["www.Judi.com", "sub.blog.net", "", "rusak", ...many].join("\r\n")]), "2026-12-28", dir);
  const has = async (h: string) => { const x = await sha256(h); return inShard(new Uint8Array(readFileSync(`${dir}/${x[0]!.toString(16).padStart(2, "0")}.bin`)), x); };
  for (const h of ["judi.com", "sub.blog.net", ...many]) assert.ok(await has(h), h);
  for (let i = 0; i < 5000; i++) assert.ok(!(await has(`lain${i}.org`)));
  assert.deepEqual(hostChain("www.a.b.co.id", "b.co.id"), ["a.b.co.id", "b.co.id"]);
});
test("OJK and Satgas PDF rows", () => {
  const c = (x: number, y: number, s: string) => ({ x, y, s });
  assert.deepEqual(ojkPage([c(103, 480, "Nama Perusahaan"), c(38, 405, "1"), c(64, 410, "PT Contoh Dana"), c(64, 400, "Digital"), c(245, 405, "Contoh"), c(632, 405, "https://p2p.contoh.co.id/"), c(773, 405, "Android"), c(38, 380, "2"), c(64, 380, "PT Dua"), c(240, 380, "Dua"), c(640, 380, "dua.id")]),
    [{ no: 1, name: "PT Contoh Dana Digital", brand: "Contoh", site: "https://p2p.contoh.co.id/" }, { no: 2, name: "PT Dua", brand: "Dua", site: "dua.id" }]);
  assert.deepEqual(pastiPage([c(57, 700, "Nomor"), c(74, 411, "34 https://dana-cepat."), c(85, 403, "contoh.com/a"), c(373, 411, "Dana"), c(74, 395, "35 dua.site")]), ["https://dana-cepat.contoh.com/a", "dua.site"]);
  assert.equal(hostOf("https://www.tiktok.com/@akun"), null);
  assert.equal(hostOf("https://play.google.com/store/apps/x"), null);
  assert.equal(hostOf("https://nama.blogspot.com/x"), "nama.blogspot.com");
  assert.equal(hostOf("kerinstallmentcashadvance"), null);
});
