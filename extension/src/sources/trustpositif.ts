// Komdigi's public blocklist. Looked up on the device from files made by tools/trustpositif.ts.
import { hostChain, inShard, sha256 } from "../engine/hash.ts";
import type { SourceResult } from "../engine/types.ts";
import type { Site } from "../engine/url.ts";

const file = (name: string) => fetch(chrome.runtime.getURL(`data/trustpositif/${name}`));

export async function trustpositif(site: Site): Promise<SourceResult> {
  try {
    if (!(await file("meta.json")).ok) return { state: "off", detail: "Daftar belum dibuat" };
  } catch {
    return { state: "off", detail: "Daftar belum dibuat" };
  }
  try {
    for (const host of hostChain(site.host, site.domain)) {
      const hash = await sha256(host);
      const shard = new Uint8Array(await (await file(`${hash[0]!.toString(16).padStart(2, "0")}.bin`)).arrayBuffer());
      if (inShard(shard, hash)) return { state: "listed", detail: host };
    }
    return { state: "clean" };
  } catch {
    return { state: "error" };
  }
}
