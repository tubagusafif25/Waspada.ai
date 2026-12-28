// URL expressions and hashes as Google Safe Browsing defines them:
// https://developers.google.com/safe-browsing/reference/URLs.and.Hashing
import { parse } from "tldts";

function unescapeAll(s: string): string {
  let prev;
  do {
    prev = s;
    s = s.replace(/%([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
  } while (s !== prev);
  return s;
}

const escapeByte = (s: string) =>
  s.replace(/[\x00-\x20\x7f-\xff#%]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));

/** Up to 5 hosts times 6 paths, without scheme or port. */
export function expressions(url: string): string[] {
  const u = new URL(url.replace(/[\t\r\n]/g, ""));
  const host = u.hostname.replace(/^\.+|\.+$/g, "").replace(/\.{2,}/g, ".").toLowerCase();
  // URL already resolved "." and ".." parts; doing it again catches escaped ones.
  const raw = new URL("http://h" + unescapeAll(u.pathname).replace(/[?#]/g, encodeURIComponent)).pathname;
  const path = escapeByte(unescapeAll(raw)).replace(/\/{2,}/g, "/");
  const query = u.search ? escapeByte(unescapeAll(u.search)) : "";

  const hosts = [host];
  const { domain, isIp } = parse(host);
  if (!isIp && domain) {
    const extra = host.slice(0, -domain.length).split(".").filter(Boolean);
    let h = domain;
    for (let i = 0; i < 4; i++) {
      if (h !== host) hosts.push(h);
      const next = extra.pop();
      if (!next) break;
      h = `${next}.${h}`;
    }
  }
  const paths = new Set<string>([path + query, path, "/"]);
  let prefix = "/";
  for (const part of path.split("/").filter(Boolean).slice(0, 3)) {
    prefix += part + "/";
    if (path.startsWith(prefix)) paths.add(prefix);
  }
  return [...new Set(hosts)].flatMap((h) => [...paths].map((p) => h + p));
}

export async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

export const toBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));

/** TrustPositif is stored as sorted 4-byte pieces in 256 files, chosen by the first byte of the hash. */
export function inShard(shard: Uint8Array, hash: Uint8Array): boolean {
  const v = new DataView(shard.buffer, shard.byteOffset, shard.byteLength);
  const want = new DataView(hash.buffer, hash.byteOffset).getUint32(1);
  let lo = 0;
  let hi = shard.byteLength / 4 - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const got = v.getUint32(mid * 4);
    if (got === want) return true;
    if (got < want) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}

/** The host and its parents, down to the registrable domain. */
export function hostChain(host: string, domain: string): string[] {
  const out: string[] = [];
  for (let h = host.replace(/^www\./, ""); h.length >= domain.length; h = h.slice(h.indexOf(".") + 1)) {
    out.push(h);
    if (h === domain || !h.includes(".")) break;
  }
  return out.length ? out : [domain];
}
