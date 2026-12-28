import { hasAccess, NAME, ORIGINS, setSettings, STORE } from "../sources/config.ts";
import { button, el, icon } from "../ui/dom.ts";

const root = document.getElementById("app")!;
const card = (step: number, ...kids: (Node | false)[]) => {
  root.replaceChildren(el("section", { class: "card" }, ...kids, el("p", { class: "host" }, `Langkah ${step} dari 3`)));
  root.querySelector("h1")?.focus();
};
const h = (t: string) => el("h1", { class: "title", tabindex: "-1" }, t);

function one() {
  card(1, el("div", { class: "hero" }, icon("ok", 56)), h("Tahu sebelum tertipu."),
    el("p", {}, `${NAME} memeriksa situs yang kamu buka dan memberi tahu kalau ada tanda penipuan.`), button("Lanjut", "primary", two));
}

function two(refused = false) {
  card(2, h("Sebelum mulai, ini yang kami baca"),
    el("ul", {},
      el("li", {}, "Alamat situs yang kamu buka dan isi halamannya, untuk mencari tanda penipuan. Ini diproses di komputermu."),
      el("li", {}, "Untuk situs yang belum dikenal dan perlu dicek, kami mengirim ", el("strong", {}, "nama domainnya saja"), " ke layanan data domain, untuk mengetahui kapan situs itu dibuat."),
      !STORE && el("li", {}, "Kami mengunduh daftar phishing OpenPhish. Alamat yang kamu buka tidak ikut dikirim."),
      el("li", {}, "Pemeriksaan Google mati, kecuali kamu memasukkan kunci API sendiri di Pengaturan.")),
    el("p", {}, el("strong", {}, "Yang tidak pernah kami baca: "), "kata sandi, kode OTP, PIN, nomor kartu, dan apa pun yang kamu ketik."),
    el("p", {}, `${NAME} bisa salah. Tetap periksa sebelum membayar.`),
    refused && el("p", { class: "callout amber", role: "alert" }, "Izin belum diberikan, jadi belum ada situs yang diperiksa. Tekan “Setuju dan mulai” lalu pilih “Izinkan”."),
    button("Setuju dan mulai", "primary", () => void agree()), button("Nanti saja", "link", () => window.close()),
    el("p", {}, el("a", { href: "privasi.html", target: "_blank" }, "Kebijakan privasi")));
}

async function agree() {
  // Must be the first call after the click, or Chrome refuses to show its question.
  const ok = await chrome.permissions.request({ origins: ORIGINS });
  if (!ok) return two(true);
  await setSettings({ consentAt: new Date().toISOString() });
  await chrome.runtime.sendMessage({ type: "sync" });
  three();
}

function three() {
  card(3, el("div", { class: "hero" }, icon("check", 56)), h("Selesai, kamu sudah terlindungi"),
    el("p", {}, "Tab yang sudah terbuka perlu dimuat ulang dulu. Klik ikon puzzle di Chrome lalu sematkan ikon kami supaya statusnya selalu terlihat."),
    button("Mulai", "primary", () => void chrome.tabs.update({ url: "chrome://newtab/" })));
}
document.title = NAME;
void hasAccess();
one();
