// OpenPhish community feed: phishing addresses, refreshed by them every 12 hours. Personal, non-commercial use only.
import type { SourceResult } from "../engine/types.ts";

declare const __STORE__: boolean;
// The store build must not contain the feed at all.
const FEED = __STORE__ ? "" : "https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt";
const MAX_AGE = 12 * 3_600_000;

const clean = (url: string) => {
  const u = new URL(url);
  return u.host.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "") + u.search;
};

/** Exact address, or anything on a host whose front page is itself listed. */
export function inFeed(url: string, feed: string[]): boolean {
  const me = clean(url);
  const host = me.split(/[/?]/)[0]!;
  return feed.some((line) => {
    try {
      const bad = clean(line);
      return bad === me || bad === host;
    } catch {
      return false;
    }
  });
}

export async function openphish(url: string): Promise<SourceResult> {
  const { openphishFeed: old } = (await chrome.storage.local.get("openphishFeed")) as {
    openphishFeed?: { at: number; urls: string[] };
  };
  let feed = old;
  if (!feed || Date.now() - feed.at > MAX_AGE) {
    try {
      const r = await fetch(FEED, { signal: AbortSignal.timeout(8000), credentials: "omit" });
      if (!r.ok) throw new Error(String(r.status));
      feed = { at: Date.now(), urls: (await r.text()).split(/\s+/).filter((l) => l.startsWith("http")) };
      await chrome.storage.local.set({ openphishFeed: feed });
    } catch {
      if (!feed) return { state: "error" };
    }
  }
  return { state: inFeed(url, feed.urls) ? "listed" : "clean" };
}
