import { DEFAULTS, getSettings, NAME, ORIGINS, setSettings, STORE, TRUSTPOSITIF, type Settings } from "../sources/config.ts";
import { safeBrowsing, sessionCache, webRisk } from "../sources/google.ts";
import { button, el } from "../ui/dom.ts";

const root = document.getElementById("app")!;
const sync = () => chrome.runtime.sendMessage({ type: "sync" });

async function draw() {
  const s = await getSettings();
  const toggle = (key: keyof Settings, title: string, help: string) => {
    const box = el("input", { type: "checkbox", role: "switch", id: key, checked: Boolean(s[key]) });
    box.addEventListener("change", () => void setSettings({ [key]: box.checked }).then(sync));
    return el("label", { class: "row", for: key }, el("span", {}, el("strong", {}, title), el("small", {}, help)), box);
  };
  const apiKey = (key: "safebrowsingKey" | "webriskKey", title: string, help: string, test: (k: string) => Promise<{ state: string; detail?: string }>) => {
    const input = el("input", { type: "password", id: key, value: s[key], autocomplete: "off", spellcheck: "false", placeholder: "Kunci API" });
    const status = el("p", { role: "status" }, s[key] ? "Aktif" : "Mati");
    const save = button("Simpan dan tes", "secondary", async () => {
      const k = input.value.trim();
      if (!k) { await setSettings({ [key]: "" }); status.textContent = "Mati"; return; }
      status.textContent = "Memeriksa…";
      const r = await test(k);
      if (r.state === "error") { status.textContent = `Belum disimpan. ${r.detail ?? "Tidak bisa dihubungi."}`; return; }
      await setSettings({ [key]: k });
      status.textContent = "Aktif";
    });
    return el("div", { class: "field" }, el("label", { for: key }, el("strong", {}, title), el("small", {}, help)), input, save, status);
  };
  root.replaceChildren(el("section", { class: "card" },
    el("h1", { class: "title" }, "Pengaturan"),
    !s.consentAt && button("Aktifkan dulu", "primary", () => location.assign("onboarding.html")),
    toggle("auto", "Periksa situs otomatis", "Kalau dimatikan, tidak ada situs yang dibaca."),
    toggle("fullPage", "Peringatan layar penuh", "Disarankan tetap aktif."),
    el("h2", {}, "Sumber data"),
    TRUSTPOSITIF && toggle("trustpositif", "TrustPositif (Komdigi)", "Dicek di komputermu. Tidak ada yang dikirim."),
    !STORE && toggle("openphish", "OpenPhish", "Daftarnya diunduh tiap 12 jam. Hanya untuk pemakaian pribadi."),
    apiKey("safebrowsingKey", "Google Safe Browsing", "Untuk pemakaian nonkomersial. Setiap halaman yang kamu buka dicek ke Google dengan potongan sidik (hash), bukan alamatnya.", (k) => safeBrowsing("https://example.com/", k, { get: async () => undefined, set: sessionCache.set })),
    apiKey("webriskKey", "Google Web Risk", "Nama situs yang mencurigakan dikirim ke Google. Butuh akun Google Cloud dengan penagihan aktif, dan bisa berbayar.", (k) => webRisk("example.com", k, { get: async () => undefined, set: sessionCache.set })),
    el("p", {}, el("small", {}, "Google berusaha menjaga datanya akurat, tapi tidak menjamin lengkap atau bebas salah. Situs berbahaya bisa terlewat dan situs aman bisa keliru ditandai.")),
    el("h2", {}, "Datamu"),
    el("p", {}, el("a", { href: "privasi.html", target: "_blank" }, "Kebijakan privasi")),
    button("Hapus semua data dan cabut izin", "secondary", async () => {
      await chrome.permissions.remove({ origins: ORIGINS }).catch(() => false);
      await chrome.storage.session.clear();
      await chrome.storage.local.set({ settings: DEFAULTS });
      await chrome.storage.local.remove(["ages", "openphishFeed"]);
      await sync();
      await draw();
    })));
}
document.title = `Pengaturan ${NAME}`;
void draw();
