import { NAME } from "../sources/config.ts";
import { banner, button, el, leave, reasons, steps, wrongResult, wrongResultLabel } from "../ui/dom.ts";
import { tabKey, type Report } from "../ui/report.ts";

const root = document.getElementById("app")!;
const tab = Number(new URLSearchParams(location.search).get("tab"));
const key = tabKey(tab);
let all = false;
// This page's own tab, which is not always the active one.
const quit = async () => leave((await chrome.tabs.getCurrent())?.id);

function show(r: Report) {
  const main = r.flags.filter((f) => f.weight !== "weak");
  const shown = all ? r.flags : main.slice(0, 3);
  root.replaceChildren(el("section", { class: "card danger" },
    el("p", { class: "brand" }, el("img", { src: "/icons/logo-48.png", alt: "", width: 24, height: 24 }), `Peringatan dari ${NAME}`),
    el("p", { class: "title" }, "Halaman ini berbahaya"), el("p", { class: "host" }, r.host),
    banner(r), el("p", { class: "host" }, `${NAME} menemukan ${main.length} tanda bahaya di halaman ini.`),
    reasons(r, shown),
    button("Keluar dari halaman", "primary", () => void quit()),
    !all && r.flags.length > shown.length && button("Lihat alasan lengkap", "link", () => { all = true; show(r); }),
    button("Lihat langkah selanjutnya", "link", () => root.firstElementChild!.replaceChildren(steps(), button("Kembali", "secondary", () => show(r)), button("Keluar dari halaman", "primary", () => void quit()))),
    button(wrongResultLabel(r), "link", () => root.firstElementChild!.replaceChildren(el("h1", { class: "title" }, "Laporkan hasil yang salah"), wrongResult(r), button("Kembali", "secondary", () => show(r)))),
    button("Tetap lanjut (berisiko)", "link", () => void chrome.runtime.sendMessage({ type: "allow", tab, domain: r.domain }).then(() => location.replace(r.url)))));
}

const r = (await chrome.storage.session.get(key))[key] as Report | undefined;
if (r) {
  show(r);
  void chrome.runtime.sendMessage({ type: "repaint", tab });
  chrome.storage.session.onChanged.addListener((c) => { if (c[key]?.newValue) show(c[key].newValue as Report); });
} else {
  root.replaceChildren(el("section", { class: "card" }, el("p", { class: "title" }, "Peringatan ini sudah tidak berlaku"), button("Buka tab baru", "primary", () => void quit())));
}
