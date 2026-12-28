import { oddCharacters } from "../engine/url.ts";
import { CONTACT_EMAIL, ISSUES } from "../sources/config.ts";
import { headline, LABEL, wrongResultText, type Report } from "./report.ts";
import type { Flag, Verdict } from "../engine/types.ts";

type Child = Node | string | null | undefined | false;

/** Builds elements with textContent only, so nothing copied from a page can run as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k === "onclick") n.addEventListener("click", v as EventListener);
    else n.setAttribute(k, v === true ? "" : String(v));
  }
  n.append(...kids.filter((c): c is Node | string => Boolean(c)));
  return n;
}

const PATHS = {
  warn: "M12 3.5 21.5 20h-19L12 3.5ZM12 10v4.5M12 17.2v.3",
  shield: "M12 3 19.5 6v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6L12 3Z",
  ok: "M12 3 19.5 6v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6L12 3ZM8.7 12l2.3 2.3 4.3-4.5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 7.7v.3",
  gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  close: "M6 6l12 12M18 6 6 18",
  back: "M20 12H4M10 6l-6 6 6 6",
  out: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  check: "M5 12.5 10 17.5 19.5 7",
};
export function icon(name: keyof typeof PATHS, size = 24): SVGSVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }))
    s.setAttribute(k, String(v));
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", PATHS[name]);
  s.append(p);
  return s;
}

const ICON: Record<Verdict, keyof typeof PATHS> = { bahaya: "warn", "hati-hati": "warn", aman: "ok", "belum-dikenal": "shield" };

export function banner(r: Report): HTMLElement {
  return el("div", { class: `verdict ${r.verdict}` }, icon(ICON[r.verdict], 32), el("div", {}, el("h1", {}, LABEL[r.verdict]), el("p", {}, headline(r))));
}

export function button(text: string, kind: "primary" | "secondary" | "link", onclick: () => void, external = false): HTMLButtonElement {
  return el("button", { class: kind, type: "button", onclick: () => onclick() }, text, external && icon("out", 16));
}

function lookalikeCard(r: Report, f: Flag, n: number): HTMLElement {
  const official = r.official!.domain;
  const odd = r.official!.kind === "characters" ? new Set(oddCharacters(r.host, official)) : new Set<number>();
  const shown = el("p", { class: "address bad" });
  [...r.host].forEach((ch, i) => shown.append(odd.has(i) ? el("mark", {}, ch) : ch));
  return el("li", { class: "reason lookalike" },
    el("h3", {}, `${n}. ${f.title}`),
    el("p", {}, "Kamu membuka"), shown,
    odd.size > 0 && el("p", { class: "bad" }, `Ada ${odd.size} huruf yang dipalsukan supaya terlihat sama.`),
    el("p", {}, `Situs resmi ${r.official!.name}`), el("p", { class: "address good" }, official),
    button("Buka situs resmi", "secondary", () => void chrome.tabs.update({ url: `https://${official}/` }).then(() => window.close())),
  );
}

export function reasons(r: Report, flags: Flag[]): HTMLElement {
  return el("ol", { class: "reasons" }, ...flags.map((f, i) =>
    r.official && (f.id === "2" || f.id === "3")
      ? lookalikeCard(r, f, i + 1)
      : el("li", { class: "reason" },
          el("h3", {}, `${i + 1}. ${f.title}`),
          f.quote && el("p", {}, `“${f.quote}”`),
          f.detail && el("p", {}, f.detail),
          f.credit && el("p", {}, el("a", { href: f.credit.url, target: "_blank", rel: "noreferrer" }, f.credit.text))),
  ));
}

/** Leaves the page for an empty tab, never back to where the user came from. */
export async function leave(tabId?: number) {
  const url = "chrome://newtab/";
  await (tabId ? chrome.tabs.update(tabId, { url }) : chrome.tabs.update({ url }));
}

export const IASC = "https://iasc.ojk.go.id/";
export const ADUAN = "https://aduankonten.id/";
export const open = (url: string) => void chrome.tabs.create({ url });

const warned = (r: Report) => r.verdict === "bahaya" || r.verdict === "hati-hati";
export const wrongResultLabel = (r: Report) => (warned(r) ? "Situs ini aman? Beri tahu kami" : "Situs ini penipuan? Beri tahu kami");

/** Shows the exact report first. Nothing leaves the computer until the person presses a send button. */
export function wrongResult(r: Report): HTMLElement {
  const text = wrongResultText(r, warned(r) ? "aman" : "penipuan", chrome.runtime.getManifest().version);
  const subject = `Hasil salah: ${r.host}`;
  const status = el("p", { role: "status" });
  const query = (a: string, b: string) => `${a}=${encodeURIComponent(subject)}&${b}=${encodeURIComponent(text)}`;
  return el("div", { class: "wrong" },
    el("p", {}, "Kami bisa salah, dan laporanmu membantu memperbaikinya. Ini yang akan dikirim:"),
    el("pre", {}, text),
    CONTACT_EMAIL && button("Kirim lewat email", "secondary", () => open(`mailto:${CONTACT_EMAIL}?${query("subject", "body")}`), true),
    button("Lapor lewat GitHub", "secondary", () => open(`${ISSUES}/new?${query("title", "body")}`), true),
    el("p", {}, el("small", {}, "Butuh akun GitHub. Laporan di sana bisa dilihat siapa saja.")),
    button("Salin laporan", "link", () => void navigator.clipboard.writeText(text).then(() => { status.textContent = "Laporan disalin."; }, () => { status.textContent = "Tidak bisa menyalin. Pilih teksnya lalu salin sendiri."; })),
    status);
}

export function steps(): HTMLElement {
  return el("div", {},
    el("section", { class: "callout amber" },
      el("h2", {}, "Sudah terlanjur transfer?"),
      el("p", {}, "Segera telepon bank kamu dan laporkan. Makin cepat, makin besar peluang uangmu ditahan sebelum diambil penipu."),
      el("p", {}, "Pakai nomor di balik kartu ATM atau di aplikasi resmi bank, bukan nomor dari situs ini."),
      button("Laporkan ke IASC (pusat aduan penipuan)", "secondary", () => open(IASC), true)),
    el("section", { class: "callout" },
      el("h2", {}, "Sudah terlanjur isi PIN, OTP, atau kata sandi?"),
      el("p", {}, "Ganti PIN dan kata sandi lewat aplikasi resmi, lalu minta bank memblokir sementara akunmu.")),
    el("section", { class: "callout" },
      el("h2", {}, "Bantu orang lain"),
      el("p", {}, "Laporkan situs ini supaya bisa diblokir. Salin alamatnya sebelum menutup halaman."),
      button("Laporkan ke Aduan Konten", "secondary", () => open(ADUAN), true)));
}
