// Turns IANA's list of domain registries into extension/data/rdap.json: { "id": "https://rdap.pandi.id/rdap/", ... }
import { writeFileSync } from "node:fs";
const boot = await (await fetch("https://data.iana.org/rdap/dns.json")).json();
const out: Record<string, string> = {};
for (const [tlds, urls] of boot.services as [string[], string[]][]) {
  const url = urls.find((u) => u.startsWith("https:"));
  if (url) for (const t of tlds) out[t] = url.endsWith("/") ? url : url + "/";
}
writeFileSync("extension/data/rdap.json", JSON.stringify(out, null, 0) + "\n");
console.log(`${Object.keys(out).length} endings, published ${boot.publication}`);
