// Opens every address in brands.json and prints the page title and domain age, so a person can confirm each entry.
import { readFileSync } from "node:fs";
import type { Brand } from "../extension/src/engine/types.ts";

const brands: Brand[] = JSON.parse(readFileSync("extension/data/brands.json", "utf8"));
const rdap: Record<string, string> = JSON.parse(readFileSync("extension/data/rdap.json", "utf8"));

async function check(name: string, domain: string) {
  const age = fetch(`${rdap[domain.split(".").at(-1)!]}domain/${domain}`, { signal: AbortSignal.timeout(15000) })
    .then((r) => r.json())
    .then((d) => d.events?.find((e: { eventAction: string }) => e.eventAction === "registration")?.eventDate?.slice(0, 10) ?? "?")
    .catch(() => "?");
  let page = "NO ANSWER";
  for (const host of ["www." + domain, domain]) {
    try {
      const r = await fetch(`https://${host}/`, { signal: AbortSignal.timeout(15000), headers: { "user-agent": "Mozilla/5.0", "accept-language": "id" } });
      const title = /<title[^>]*>([^<]*)/i.exec(await r.text())?.[1]?.trim().replace(/\s+/g, " ").slice(0, 70) ?? "(no title)";
      page = `${r.status} ${new URL(r.url).hostname} | ${title}`;
      if (r.ok) break;
    } catch {}
  }
  return `${(await age).padEnd(11)}${name.padEnd(28)}${domain.padEnd(28)}${page}`;
}
console.log((await Promise.all(brands.flatMap((b) => b.domains.map((d) => check(b.name, d))))).join("\n"));
