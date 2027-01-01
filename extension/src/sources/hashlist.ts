// Site lists kept inside the extension as hashes, in files made by tools/trustpositif.ts and tools/phishing.ts.
// Looking a site up sends nothing.
import { hostChain, inShard, sha256 } from "../engine/hash.ts";
import type { SourceResult } from "../engine/types.ts";
import type { Site } from "../engine/url.ts";

export async function hashList(folder: "trustpositif" | "phishing", site: Site): Promise<SourceResult> {
  const file = (name: string) => fetch(chrome.runtime.getURL(`data/${folder}/${name}`));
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
