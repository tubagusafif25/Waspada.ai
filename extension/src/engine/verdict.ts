// The one verdict rule, from docs/red-flags.md.
import type { Flag, Verdict } from "./types.ts";

export function decide(flags: Flag[], verified: boolean, checksFinished: boolean): Verdict {
  const local = (f: Flag) => f.layer !== "L3";
  const medium = flags.filter((f) => f.weight === "medium");

  if (flags.some((f) => f.weight === "strong" && local(f))) return "bahaya";
  if (medium.length >= 3 && medium.filter(local).length >= 2) return "bahaya";
  if (medium.length > 0 || flags.some((f) => f.weight === "strong")) return "hati-hati";
  return verified && checksFinished ? "aman" : "belum-dikenal";
}

/** Strongest reasons first. */
export function sortFlags(flags: Flag[]): Flag[] {
  const rank = { strong: 0, medium: 1, weak: 2 };
  return [...flags].sort((a, b) => rank[a.weight] - rank[b.weight]);
}
