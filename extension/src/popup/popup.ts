import { getSettings, hasAccess, NAME, STORE, TRUSTPOSITIF } from "../sources/config.ts";
import { banner, button, el, icon, leave, reasons, steps, wrongResult, wrongResultLabel } from "../ui/dom.ts";
import { known, tabKey, type Report } from "../ui/report.ts";

const root = document.getElementById("app")!;
const page = (name: string) => () => void chrome.tabs.create({ url: chrome.runtime.getURL(name) }).then(() => window.close());

function frame(title: string, back: (() => void) | null, body: (Node | false)[], foot: Node[]) {
  root.replaceChildren(
    el("header", {},
      back ? el("button", { class: "icon", "aria-label": "Kembali", onclick: back }, icon("back")) : el("img", { src: "/icons/logo-48.png", alt: "", width: 24, height: 24 }),
      el("strong", {}, title),
      !back && el("button", { class: "icon", "aria-label": "Pengaturan", onclick: () => chrome.runtime.openOptionsPage() }, icon("gear")),
      el("button", { class: "icon", "aria-label": "Tutup", onclick: () => window.close() }, icon("close"))),
    el("main", { tabindex: "-1" }, ...body),
    ...(foot.length ? [el("footer", {}, ...foot)] : []));
}

const note = (text: string) => el("p", { class: "note" }, icon("info", 18), text);

function detail(r: Report) {
  const s = r.sources;
  const row = (ok: boolean | null, text: string) => el("li", { class: ok ? "yes" : ok === null ? "none" : "no" }, icon(ok ? "check" : ok === null ? "info" : "warn", 18), text);
  const source = (name: string, v?: { state: string; detail?: string }) =>
    !v || v.state === "off" ? row(null, `${name}: tidak dipakai`)
    : v.state === "error" ? row(null, `${name}: gagal dihubungi`)
    : row(v.state === "clean", `${name}: ${v.state === "clean" ? "tidak ada di daftar" : "ada di daftar"}`);
  frame("Detail pemeriksaan", () => show(r), [
    el("h2", {}, `Yang sudah dicek untuk ${r.host}`),
    el("ul", { class: "checks" },
      row(r.recognised ? true : null, r.recognised ? known(r) : "Belum ada di daftar situs resmi kami"),
      row(r.ojk !== "ilegal", r.ojk === "ilegal" ? "Ada di daftar ilegal Satgas PASTI" : "Tidak ada di daftar ilegal Satgas PASTI"),
      source("Daftar phishing publik", s.phishing),
      row(!r.official, r.official ? `Mirip alamat resmi ${r.official.name}` : "Tidak meniru alamat situs resmi"),
      r.ojk === "belum-dimuat" && row(null, "Daftar OJK belum dimuat. Cek sendiri di ojk.go.id"),
      TRUSTPOSITIF && source("TrustPositif Komdigi", s.trustpositif), !STORE && source("OpenPhish", s.openphish),
      source("Google Safe Browsing", s.safebrowsing), source("Google Web Risk", s.webrisk)),
    note(`${NAME} membantu, tapi bisa salah. Tetap cek sebelum transfer atau isi data.`),
  ], []);
}

function show(r: Report) {
  const top = r.flags.slice(0, 3);
  const danger = r.verdict === "bahaya";
  frame(NAME, null, [
    banner(r), el("p", { class: "host" }, r.host),
    !r.done && el("p", { class: "host", role: "status" }, "Masih memeriksa…"),
    top.length > 0 && el("h2", {}, "Kenapa?"), top.length > 0 && reasons(r, top),
    r.flags.length > 3 && button(`Lihat semua (${r.flags.length})`, "link", () =>
      frame("Semua alasan", () => show(r), [reasons(r, r.flags)], [])),
    r.failed.length > 0 && note(`Tidak bisa dihubungi: ${r.failed.join(", ")}.`),
    button("Lihat detail pemeriksaan", "link", () => detail(r)),
    r.done && button(wrongResultLabel(r), "link", () => frame("Laporkan hasil yang salah", () => show(r), [wrongResult(r)], [])),
  ], danger || r.verdict === "hati-hati"
    ? [button("Keluar dari halaman", danger ? "primary" : "secondary", () => void leave().then(() => window.close())),
       button("Lihat langkah selanjutnya", "secondary", () => frame("Langkah selanjutnya", () => show(r), [steps()], []))]
    : []);
}

async function start() {
  const s = await getSettings();
  if (!s.consentAt || !(await hasAccess()))
    return frame(NAME, null, [el("h2", {}, "Belum aktif"), el("p", {}, `${NAME} belum memeriksa situs apa pun. Baca dulu apa yang kami periksa, lalu setujui.`)], [button("Aktifkan", "primary", page("onboarding.html"))]);
  if (!s.auto)
    return frame(NAME, null, [el("h2", {}, "Pemeriksaan dimatikan"), el("p", {}, "Kamu mematikan pemeriksaan otomatis di Pengaturan.")], [button("Buka Pengaturan", "primary", () => chrome.runtime.openOptionsPage())]);

  // ?tab=… shows the popup in a normal tab, used by the browser test.
  const asked = Number(new URLSearchParams(location.search).get("tab"));
  const tab = asked ? await chrome.tabs.get(asked) : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  const load = async () => {
    const key = tabKey(tab?.id ?? -1);
    const r = (await chrome.storage.session.get(key))[key] as Report | undefined;
    const onWarning = tab?.url?.startsWith(chrome.runtime.getURL("warning.html"));
    return r && (r.url === tab?.url || onWarning) ? r : null;
  };
  const r = await load();
  if (r) show(r);
  else frame(NAME, null, [el("h2", {}, "Halaman ini belum diperiksa"), el("p", {}, "Muat ulang halaman supaya kami bisa memeriksanya. Halaman bawaan Chrome tidak bisa diperiksa.")], tab?.id ? [button("Muat ulang", "primary", () => void chrome.tabs.reload(tab.id!).then(() => window.close()))] : []);
  chrome.storage.session.onChanged.addListener(async () => {
    const next = await load();
    if (next && next.run + next.done !== (r ? r.run + r.done : "")) show(next);
  });
}
void start();
