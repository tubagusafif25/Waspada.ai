// Google Safe Browsing (non-commercial use only) and Web Risk. Both need the user's own API key.
import { expressions, sha256, toBase64 } from "../engine/hash.ts";
import type { SourceResult } from "../engine/types.ts";

type Fetch = typeof fetch;
const THREATS = ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"];

interface Cached {
  until: number;
  hashes: string[];
}
export interface Cache {
  get(key: string): Promise<Cached | undefined>;
  set(key: string, value: Cached): Promise<void>;
}

/** Sends only the first 4 bytes of each hash, so Google never receives the address. */
export async function safeBrowsing(url: string, key: string, cache: Cache, get: Fetch = fetch): Promise<SourceResult> {
  try {
    const full = await Promise.all(expressions(url).map(sha256));
    const mine = new Set(full.map(toBase64));
    const prefixes = [...new Set(full.map((h) => toBase64(h.slice(0, 4))))];
    const ask: string[] = [];
    for (const p of prefixes) {
      const c = await cache.get("sb:" + p);
      if (!c || c.until < Date.now()) ask.push(p);
      else if (c.hashes.some((h) => mine.has(h))) return { state: "listed" };
    }
    if (ask.length === 0) return { state: "clean" };

    const q = new URLSearchParams({ key, alt: "json" });
    for (const p of ask) q.append("hashPrefixes", p);
    const r = await get(`https://safebrowsing.googleapis.com/v5/hashes:search?${q}`, { signal: AbortSignal.timeout(8000), credentials: "omit" });
    if (!r.ok) return { state: "error", detail: await reason(r) };
    const body = (await r.json()) as {
      fullHashes?: { fullHash: string; fullHashDetails?: { threatType?: string; attributes?: string[] }[] }[];
      cacheDuration?: string;
    };
    const bad = (body.fullHashes ?? [])
      .filter((h) =>
        (h.fullHashDetails ?? []).some(
          (d) =>
            THREATS.includes(d.threatType ?? "") &&
            // CANARY must not be enforced, FRAME_ONLY is about frames, and unknown values mean "ignore this entry".
            (d.attributes ?? []).length === 0,
        ),
      )
      .map((h) => h.fullHash);
    const until = Date.now() + (parseFloat(body.cacheDuration ?? "0") || 0) * 1000;
    const head = (b64: string) => toBase64(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).slice(0, 4));
    for (const p of ask) await cache.set("sb:" + p, { until, hashes: bad.filter((h) => head(h) === p) });
    return { state: bad.some((h) => mine.has(h)) ? "listed" : "clean" };
  } catch {
    return { state: "error" };
  }
}

/** Asks about the site's front page only, so the full address (which can hold personal data) is not sent. */
export async function webRisk(host: string, key: string, cache: Cache, get: Fetch = fetch): Promise<SourceResult> {
  try {
    const c = await cache.get("wr:" + host);
    if (c && c.until > Date.now()) return { state: c.hashes.length ? "listed" : "clean" };
    const q = new URLSearchParams({ key, uri: `https://${host}/` });
    for (const t of THREATS.slice(0, 3)) q.append("threatTypes", t);
    const r = await get(`https://webrisk.googleapis.com/v1/uris:search?${q}`, { signal: AbortSignal.timeout(8000), credentials: "omit" });
    if (!r.ok) return { state: "error", detail: await reason(r) };
    const { threat } = (await r.json()) as { threat?: { threatTypes: string[]; expireTime?: string } };
    await cache.set("wr:" + host, {
      until: threat ? Date.parse(threat.expireTime ?? "") || 0 : Date.now() + 3_600_000,
      hashes: threat?.threatTypes ?? [],
    });
    return { state: threat?.threatTypes?.length ? "listed" : "clean" };
  } catch {
    return { state: "error" };
  }
}

async function reason(r: Response): Promise<string> {
  const body = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
  return body?.error?.message ?? `HTTP ${r.status}`;
}

export const sessionCache: Cache = {
  get: async (k) => (await chrome.storage.session.get(k))[k] as Cached | undefined,
  set: (k, v) => chrome.storage.session.set({ [k]: v }),
};
