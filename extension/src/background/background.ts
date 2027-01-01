// Service worker. Chrome stops it when idle, so everything that must survive lives in chrome.storage.
import brandsJson from "../../data/brands.json" with { type: "json" };
import ojkJson from "../../data/ojk.json" with { type: "json" };
import pastiJson from "../../data/pasti.json" with { type: "json" };
import { evaluate, looksSuspicious, type Facts } from "../engine/flags.ts";
import type { Brand, LenderList, OfficialSites, PageFeatures, SourceResult } from "../engine/types.ts";
import { isOpenPlatform, parseSite } from "../engine/url.ts";
import { decide, sortFlags } from "../engine/verdict.ts";
import { getSettings, hasAccess, NAME, ORIGINS, STORE, TEST, TRUSTPOSITIF } from "../sources/config.ts";
import { safeBrowsing, sessionCache, webRisk } from "../sources/google.ts";
import { openphish } from "../sources/openphish.ts";
import { registered } from "../sources/rdap.ts";
import { hashList } from "../sources/hashlist.ts";
import { tabKey, type Report } from "../ui/report.ts";

interface Data {
  brands: Brand[];
  ojk: LenderList;
  pasti: LenderList;
  ages: Record<string, string>;
}

let data: Data = { brands: brandsJson, ojk: ojkJson, pasti: pastiJson, ages: {} };
// Fictional banks, lenders and dates for the demo sites. Not part of normal builds.
const ready = TEST ? fetch(chrome.runtime.getURL("data/test.json")).then(async (r) => {
  const t = (await r.json()) as Data;
  // Added to the real lists, so tests on real sites also use the real lists.
  const join = (a: LenderList, b: LenderList) => ({ ...b, entries: [...a.entries, ...b.entries] });
  data = { ages: t.ages, brands: [...data.brands, ...t.brands], ojk: join(data.ojk, t.ojk), pasti: join(data.pasti, t.pasti) };
}) : Promise.resolve();

// A large file, so it is read once when the first page is checked. Without it those sites are only "belum dikenal".
let official: Promise<OfficialSites> | undefined;
const officialSites = () => (official ??= fetch(chrome.runtime.getURL("data/official.json")).then(async (r) => ((await r.json()) as { sites: OfficialSites }).sites).catch(() => ({})));

const SCRIPT = "page-reader";

/** Site access and page reading exist only while the user agrees. */
async function syncScript() {
  const s = await getSettings();
  const on = Boolean(s.consentAt) && s.auto && (await hasAccess());
  const [current] = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT] });
  if (on && !current) {
    await chrome.scripting.registerContentScripts([
      { id: SCRIPT, matches: ORIGINS, js: ["content.js"], runAt: "document_idle", allFrames: false, persistAcrossSessions: true },
    ]);
  } else if (!on && current) {
    await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT] });
  }
  await chrome.action.setTitle({ title: on ? NAME : `${NAME}: belum aktif` });
}

const TITLES = {
  bahaya: "BAHAYA: jangan bayar atau isi data di sini",
  "hati-hati": "Hati-hati: ada yang perlu dicek",
  aman: "Aman: kami mengenal situs ini",
  "belum-dikenal": "Belum dikenal: kami belum mengenal situs ini",
};

async function paint(tabId: number, r: Report) {
  const icon = r.verdict === "belum-dikenal" ? "netral" : r.verdict;
  try {
    await chrome.action.setIcon({ tabId, path: { 16: `/icons/${icon}-16.png`, 32: `/icons/${icon}-32.png` } });
    await chrome.action.setTitle({ tabId, title: `${NAME} · ${TITLES[r.verdict]}` });
  } catch {
    // The tab was closed.
  }
}

async function check(tabId: number, url: string, page: PageFeatures): Promise<{ remind?: string }> {
  await ready;
  const site = parseSite(url);
  const settings = await getSettings();
  if (!site || !settings.consentAt || !settings.auto) return {};

  const run = crypto.randomUUID();
  const allowed = ((await chrome.storage.session.get("allow:" + tabId))["allow:" + tabId] as string[] | undefined) ?? [];
  const facts: Facts = { site, page, brands: data.brands, official: await officialSites(), ojk: data.ojk, pasti: data.pasti, sources: {}, now: new Date() };

  const publish = async (done: boolean): Promise<Report> => {
    const f = evaluate(facts);
    const report: Report = {
      run, url, host: site.unicodeHost, domain: site.domain, done,
      verdict: decide(f.flags, Boolean(f.recognised), done && facts.sources.trustpositif?.state !== "error" && facts.sources.phishing?.state !== "error"),
      flags: sortFlags(f.flags), ojk: f.ojk, ojkDate: data.ojk.as_of, failed: f.failed,
      recognised: f.recognised, openPlatform: site.hosted || isOpenPlatform(site.host),
      official: f.lookalike ? { name: f.lookalike.brand.name, domain: f.lookalike.official, kind: f.lookalike.kind } : undefined,
      sources: facts.sources,
    };
    await chrome.storage.session.set({ [tabKey(tabId)]: report });
    await paint(tabId, report);
    if (report.verdict === "bahaya" && settings.fullPage && !allowed.includes(site.domain)) {
      const tab = await chrome.tabs.get(tabId).catch(() => null);
      // Only if the tab still shows the page we checked.
      if (tab?.url === url) await chrome.tabs.update(tabId, { url: chrome.runtime.getURL(`warning.html?tab=${tabId}`) });
    }
    return report;
  };

  facts.sources.phishing = await hashList("phishing", site);
  if (TRUSTPOSITIF && settings.trustpositif) facts.sources.trustpositif = await hashList("trustpositif", site);
  let report = await publish(false);

  // Network checks, all at once. Each one is optional and a failure never blocks the others.
  const suspicious = looksSuspicious(facts);
  const jobs: Promise<unknown>[] = [];
  const ask = (id: "safebrowsing" | "webrisk" | "openphish", p: Promise<SourceResult>) =>
    jobs.push(p.then((r) => (facts.sources[id] = r)));
  if (!STORE && settings.openphish) ask("openphish", openphish(url));
  if (settings.safebrowsingKey) ask("safebrowsing", safeBrowsing(url, settings.safebrowsingKey, sessionCache));
  if (settings.webriskKey && suspicious) ask("webrisk", webRisk(site.host, settings.webriskKey, sessionCache));
  let ageFailed = false;
  if (suspicious) {
    const known = data.ages[site.domain];
    if (known) facts.registered = new Date(known);
    else
      jobs.push(
        registered(site).then((d) => {
          if (d === "error") ageFailed = true;
          else facts.registered = d;
        }),
      );
  }
  await Promise.all(jobs);

  const now = (await chrome.storage.session.get(tabKey(tabId)))[tabKey(tabId)] as Report | undefined;
  if (now?.run === run) {
    report = await publish(true);
    if (ageFailed) {
      report.failed.push("Umur situs");
      await chrome.storage.session.set({ [tabKey(tabId)]: report });
    }
  }
  return report.verdict === "bahaya" && (allowed.includes(site.domain) || !settings.fullPage)
    ? { remind: "BAHAYA: situs ini punya tanda penipuan. Jangan bayar atau isi data di sini." }
    : {};
}

chrome.runtime.onMessage.addListener((msg: { type: string; [k: string]: unknown }, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  const own = sender.url?.startsWith(chrome.runtime.getURL(""));
  if (msg.type === "page" && sender.tab?.id && sender.frameId === 0) {
    // The address comes from Chrome, not from the page's own message.
    check(sender.tab.id, sender.tab.url ?? sender.url ?? "", msg.page as PageFeatures).then(reply, () => reply({}));
    return true;
  }
  if (msg.type === "allow" && own) {
    void (async () => {
      const key = "allow:" + msg.tab;
      const list = ((await chrome.storage.session.get(key))[key] as string[] | undefined) ?? [];
      await chrome.storage.session.set({ [key]: [...list, String(msg.domain)] });
      reply({ ok: true });
    })();
    return true;
  }
  if (msg.type === "sync" && own) {
    syncScript().then(() => reply({ ok: true }));
    return true;
  }
  if (msg.type === "repaint" && own) {
    const id = Number(msg.tab);
    void chrome.storage.session.get(tabKey(id)).then((s) => s[tabKey(id)] && paint(id, s[tabKey(id)] as Report));
  }
  return;
});

// Code running in web pages must not be able to read settings, which can hold API keys.
void chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

chrome.runtime.onInstalled.addListener(({ reason }) => {
  void syncScript();
  if (reason === "install") void chrome.tabs.create({ url: chrome.runtime.getURL("onboarding.html") });
});
chrome.runtime.onStartup.addListener(() => void syncScript());
chrome.permissions.onAdded.addListener(() => void syncScript());
chrome.permissions.onRemoved.addListener(() => void syncScript());
chrome.tabs.onRemoved.addListener((id) => void chrome.storage.session.remove([tabKey(id), "allow:" + id]));
