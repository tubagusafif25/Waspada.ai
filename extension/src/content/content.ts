// Runs in the page after the user has agreed. Reads what the page shows and asks for.
// It never reads the value of any field, so nothing the user types can leave the page.
import { bigDiscount, companyNames, gambling, match } from "../engine/text.ts";
import type { PageFeatures } from "../engine/types.ts";

const MAX_TEXT = 200_000;

function describe(el: Element): string {
  const a = (n: string) => el.getAttribute(n) ?? "";
  const label = (el as HTMLInputElement).labels?.[0]?.textContent ?? "";
  return [a("type"), a("name"), a("id"), a("placeholder"), a("autocomplete"), a("aria-label"), label].join(" ").toLowerCase().replace(/[_-]/g, " ");
}

function visible(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== "hidden";
}

/** The text the page shows, without editors: webmail and chat boxes show typed text as normal page text. */
function pageText(el: HTMLElement): string {
  if (el.isContentEditable) return "";
  if (!el.querySelector("[contenteditable]")) return el.innerText ?? "";
  let out = "";
  for (const n of el.childNodes) {
    if (n instanceof Text) { if (getComputedStyle(el).visibility === "visible") out += n.data; continue; }
    if (!(n instanceof HTMLElement) || n instanceof HTMLTextAreaElement) continue;
    const { display } = getComputedStyle(n);
    if (display === "none") continue;
    out += /^(inline|contents)/.test(display) && n.tagName !== "BR" ? pageText(n) : `\n${pageText(n)}\n`;
  }
  return out;
}

function read(): PageFeatures {
  const text = (document.body ? pageText(document.body) : "").slice(0, MAX_TEXT);
  const fields = [...document.querySelectorAll("input, select, textarea")]
    .filter((e) => !/^(hidden|submit|button|search|checkbox|radio)$/.test(e.getAttribute("type") ?? "") && visible(e))
    .slice(0, 200)
    .map((el) => ({ el, says: describe(el) }));
  const any = (re: RegExp) => fields.some((f) => re.test(f.says));

  const OTP = /\botp\b|kode verifikasi|one time code/;
  const PIN = /\bpin\b(?! ?code)/;
  const CARD = /\bcc number\b|(nomor|no\.?) kartu|card ?number|\bcvv\b|\bcvc\b/;
  const NIK = /\bnik\b|\bktp\b/;
  const PASSWORD = /^password\b|kata sandi/;
  const sensitive = fields.filter((f) => [OTP, PIN, CARD, NIK, PASSWORD].some((re) => re.test(f.says)));

  const hosts = new Set<string>();
  for (const { el } of sensitive) {
    const action = (el as HTMLInputElement).form?.getAttribute("action");
    if (!action) continue;
    try {
      const u = new URL(action, location.href);
      if (/^https?:$/.test(u.protocol) && u.hostname !== location.hostname) hosts.add(u.hostname);
    } catch {}
  }

  const links = [...document.querySelectorAll<HTMLAnchorElement>("a[href]")].filter((a) => !a.isContentEditable).slice(0, 2000);
  const apkLink = links.find((a) => /\.apk($|\?)/i.test(a.href));
  const buttons = [...document.querySelectorAll<HTMLElement>("button, a, input[type=submit]")].filter((b) => !b.isContentEditable).slice(0, 500).map((b) => b.textContent ?? "").join("\n");
  const transfer = match("personalTransfer", text);
  const isShop = Boolean(match("shop", text));
  // Footers and collapsed menus often hold these only as links, which the visible text misses.
  const infoLink = links.some((a) => /^(tel|mailto):/.test(a.href) || match("contact", a.textContent ?? "") || match("terms", a.textContent ?? "") ||
    (a.hostname === location.hostname && /\/(kontak|contact|hubungi|tentang|about|alamat|syarat|terms|term-|privacy|privasi|kebijakan)/i.test(a.pathname)));
  const wantsLoanData = any(/nominal|jumlah|pinjam|tenor|\bnik\b|\bktp\b|penghasilan/);

  return {
    title: document.title.slice(0, 200),
    headings: [...document.querySelectorAll("h1")].filter((h) => !h.isContentEditable).slice(0, 3).map((h) => h.innerText.slice(0, 150)),
    hasPassword: any(PASSWORD),
    hasOtp: any(OTP),
    hasPin: any(PIN),
    hasCard: any(CARD),
    hasNik: any(NIK),
    hasPayment: Boolean(transfer || match("payment", buttons) || (isShop && match("payment", text))),
    sensitiveFormHosts: [...hosts].slice(0, 5),
    apk: match("apk", text) ?? (apkLink && ((apkLink.textContent ?? "").trim().slice(0, 80) || "File .apk")),
    personalTransfer: transfer,
    urgency: match("urgency", text),
    // Loan pages list a smallest and a largest amount, which looks like a discount.
    bigDiscount: match("loan", text) || /simulasi (pinjaman|kredit)/i.test(text) ? undefined : bigDiscount(text),
    officialClaim: match("officialClaim", text),
    hiddenIframes: [...document.querySelectorAll("iframe[src^=http]")].filter((f) => !visible(f)).length,
    whatsappOnly: links.some((a) => /(^|\.)(wa\.me|whatsapp\.com)$/.test(a.hostname)) && !links.some((a) => /^(tel|mailto):/.test(a.href)) && !match("contact", text),
    isShop,
    loanForm: wantsLoanData && Boolean(match("loan", text)),
    companyNames: companyNames(text),
    gambling: gambling([document.title, ...[...document.querySelectorAll("h1")].filter((h) => !h.isContentEditable).map((h) => h.innerText)].join("\n"), text),
    hasContactOrTerms: infoLink || Boolean(match("contact", text) || match("terms", text)),
  };
}

let last = "";
async function scan() {
  const page = read();
  const now = location.href + JSON.stringify(page);
  if (now === last) return;
  last = now;
  try {
    const reply = (await chrome.runtime.sendMessage({ type: "page", url: location.href, page })) as { remind?: string } | undefined;
    if (reply?.remind) remind(reply.remind);
  } catch {
    // The extension was updated or removed while this page was open.
    observer.disconnect();
  }
}

/** Shown when the user chose to continue to a dangerous site. */
function remind(text: string) {
  if (document.querySelector("janganasalklik-pengingat")) return;
  const host = document.createElement("janganasalklik-pengingat");
  const bar = document.createElement("div");
  bar.setAttribute("role", "alert");
  bar.style.cssText =
    "position:fixed;inset:0 0 auto 0;z-index:2147483647;display:flex;gap:16px;align-items:center;justify-content:center;padding:12px 16px;background:#C8372D;color:#fff;font:600 14px/1.4 system-ui,sans-serif";
  const close = document.createElement("button");
  close.textContent = "Tutup";
  close.style.cssText = "min-height:36px;padding:0 14px;border:1px solid #fff;border-radius:8px;background:transparent;color:#fff;font:inherit;cursor:pointer";
  close.onclick = () => host.remove();
  bar.append(text, close);
  host.attachShadow({ mode: "closed" }).append(bar);
  document.documentElement.append(host);
}

// Pages that change without reloading are read again, at most once every 3 seconds.
let timer: ReturnType<typeof setTimeout> | undefined;
const observer = new MutationObserver(() => {
  timer ??= setTimeout(() => {
    timer = undefined;
    void scan();
  }, 3000);
});
void scan();
if (document.body) observer.observe(document.body, { childList: true, subtree: true });
