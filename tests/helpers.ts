import { readFileSync } from "node:fs";
import { evaluate, type Facts } from "../extension/src/engine/flags.ts";
import type { Brand, PageFeatures } from "../extension/src/engine/types.ts";
import { parseSite } from "../extension/src/engine/url.ts";
import { decide } from "../extension/src/engine/verdict.ts";
import { testData } from "./fixture-data.ts";
export const t = testData();
export const brands: Brand[] = [...JSON.parse(readFileSync("extension/data/brands.json", "utf8")), ...t.brands];
export const blank: PageFeatures = { title: "", headings: [], hasPassword: false, hasOtp: false, hasPin: false, hasCard: false, hasNik: false, hasPayment: false, sensitiveFormHosts: [], hiddenIframes: 0, whatsappOnly: false, isShop: false, loanForm: false, companyNames: [], hasContactOrTerms: true };
export const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
export function judge(url: string, page: Partial<PageFeatures> = {}, more: Partial<Facts> = {}) {
  const f = evaluate({ site: parseSite(url)!, page: { ...blank, ...page }, brands, official: {}, ojk: t.ojk, pasti: t.pasti, sources: {}, now: new Date(), ...more });
  return { ...f, verdict: decide(f.flags, Boolean(f.recognised), true), ids: f.flags.map((x) => `${x.id}:${x.weight}`) };
}
