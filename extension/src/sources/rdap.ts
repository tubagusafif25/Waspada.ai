// Domain age from the public registries. Sends the domain name only.
import servers from "../../data/rdap.json" with { type: "json" };
import type { Site } from "../engine/url.ts";

const KEEP = 7 * 86_400_000;
const MAX = 500;
type Ages = Record<string, { at: number; registered: string }>;

/** Undefined when there is no answer; "error" when the registry could not be reached. */
export async function registered(site: Site): Promise<Date | undefined | "error"> {
  // On a hosting platform the age belongs to the platform, not to this site.
  if (site.hosted) return undefined;
  const server = (servers as Record<string, string>)[site.domain.split(".").at(-1)!];
  if (!server) return undefined;

  const { ages = {} } = (await chrome.storage.local.get("ages")) as { ages?: Ages };
  const hit = ages[site.domain];
  if (hit && Date.now() - hit.at < KEEP) return new Date(hit.registered);
  try {
    const r = await fetch(`${server}domain/${site.domain}`, { signal: AbortSignal.timeout(8000), credentials: "omit" });
    if (r.status === 404) return undefined;
    if (!r.ok) return "error";
    const body = (await r.json()) as { events?: { eventAction: string; eventDate: string }[] };
    const date = body.events?.find((e) => e.eventAction === "registration")?.eventDate;
    if (!date || Number.isNaN(Date.parse(date))) return undefined;
    const fresh = Object.entries({ ...ages, [site.domain]: { at: Date.now(), registered: date } })
      .filter(([, v]) => Date.now() - v.at < KEEP)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, MAX);
    await chrome.storage.local.set({ ages: Object.fromEntries(fresh) });
    return new Date(date);
  } catch {
    return "error";
  }
}
