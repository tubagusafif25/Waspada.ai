# JanganAsalKlik: consent and data sources

Decided 28 Dec 2026. This file is the source for what we read, what we send, and where our data comes from.

## 1. Consent

**Rule: JanganAsalKlik can't read any site until the user agrees.** Chrome requires
[a prominent notice and a clear action to agree](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)
inside the extension, even when data stays on the device.

We let Chrome enforce this:

- The manifest lists site access as `optional_host_permissions`, not as fixed access.
- "Setuju dan mulai" calls `chrome.permissions.request`. Chrome shows its own confirmation.
- Only after that do we register the content script. If the user refuses, the extension has no access to pages.
- If the user removes access later, scanning stops and the badge shows "Belum aktif".

### Onboarding text

**Step 1 of 3**
> **Tahu sebelum tertipu.**
> JanganAsalKlik memeriksa situs yang kamu buka dan memberi tahu kalau ada tanda penipuan.
> Button: `Lanjut`

**Step 2 of 3** (the notice)
> **Sebelum mulai, ini yang kami baca**
> - Alamat situs yang kamu buka dan isi halamannya, untuk mencari tanda penipuan. Ini diproses di komputermu.
> - Untuk situs yang belum dikenal dan perlu dicek, kami mengirim **nama domainnya saja** ke layanan data domain,
>   untuk mengetahui kapan situs itu dibuat.
> - Kami mengunduh daftar phishing OpenPhish. Alamat yang kamu buka tidak ikut dikirim. *(not in the store build)*
> - Pemeriksaan Google mati, kecuali kamu memasukkan kunci API sendiri di Pengaturan.
>
> **Yang tidak pernah kami baca:** kata sandi, kode OTP, PIN, nomor kartu, dan apa pun yang kamu ketik.
>
> JanganAsalKlik bisa salah. Tetap periksa sebelum membayar.
> Buttons: `Setuju dan mulai` · `Nanti saja` · link `Kebijakan privasi`

**Step 3 of 3** (only in versions with AI; the box starts **unticked**)
> ☐ **Periksa isi halaman dengan AI saat situs terlihat berisiko**
> Teks halaman dikirim ke server kami dan penyedia AI. Email, nomor telepon, NIK, dan nomor rekening disamarkan dulu.
> Kamu bisa mengubah ini kapan saja di Pengaturan.
> Button: `Selesai`

### When the AI box is unticked

A click on "Baca S&K" or "Analisis" first shows: "Teks halaman ini akan dikirim ke server kami dan penyedia AI. Lanjutkan?"
with `Kirim sekali ini` and `Batal`. Nothing is sent without that click.

### Settings

`Periksa situs otomatis` (on after consent) · `Periksa isi halaman dengan AI` (off) · `Hapus semua data` · `Kebijakan privasi`

## 2. What leaves the computer

| Action | What is sent | To | When |
|---|---|---|---|
| List, lookalike, phishing-list and page checks | Nothing; the lists are inside the extension | – | Every page, after consent |
| Domain age | Domain name only | The domain registry (RDAP) | Site not recognised **and** it has a sensitive form, brand word, loan word, shop word or bait in the address |
| TrustPositif | Nothing; the list is inside the extension | – | Every page, if on. Not in the store build until Komdigi says we may reuse it (`--trustpositif` adds it) |
| OpenPhish | Nothing about the page; we download their list | GitHub, where OpenPhish publishes it | Every 12 hours, if on. Not in the store build |
| Google Safe Browsing | The first 4 bytes of up to 30 hashes of the address, never the address | Google | Every page, only if the user added a key |
| Google Web Risk | The site name (`https://host/`), never the full address | Google | Same condition as domain age, only if the user added a key |
| AI reading | Masked visible text or S&K text, and the domain | Our backend, then the AI provider | AI box ticked and high risk, or the user confirms one request |
| Report a wrong result ("Situs ini aman?") | Site name, verdict, flag titles, extension version and OJK list date. Shown in full first; never the full address or a quote | GitHub issue form, prefilled. Public once the user submits it | User click |
| Report a site (first version) | Nothing from us; we open the official report page | aduankonten / IASC | User click |

Never read: values typed in forms, text typed in on-page editors (webmail, chat boxes), cookies, login data, browser history.
Text a site shows again after it is sent, such as a chat message, is page text and is checked on the device like the rest.

The public version of this section is `docs/privasi.html`. The build copies it into the extension. Change both together.

**Kept on the device:** settings, and domain ages for 7 days (at most 500). Verdicts live in session storage and are gone
when the browser closes. **Kept on the backend:** the AI result under a hash of domain and text, for 7 days. No page text,
no IP addresses in logs.

## 3. Data sources

| Source | Decision | Why |
|---|---|---|
| OJK lender directory | **Use, updated by hand each month** | OJK publishes [monthly directory pages](https://ojk.go.id/id/kanal/iknb/data-dan-statistik/direktori/fintech/Pages/Direktori-Layanan-Pendanaan-Bersama-Berbasis-Teknologi-Informasi-Juli-2026.aspx) (July 2026: 94 lenders, PDF attached, according to search results). Its firewall rejects scripts but not a normal browser, so no automatic download. Loaded: list of 14 August 2026, the newest on 28 Dec (94 lenders, all with a website) |
| Satgas PASTI illegal list | **Use, updated by hand** | PDF attachments of [press releases](https://ojk.go.id/id/berita-dan-kegiatan/info-terkini/Default.aspx). Loaded: October 2026 (330 rows, 176 usable sites). Each PDF covers one period, so new ones are added to the old. Social media pages are skipped, because one bad page must not mark the whole platform |
| OJK crypto trading whitelist | **Later** | [It exists](https://ojk.go.id/id/berita-dan-kegiatan/siaran-pers/Pages/OJK-Terbitkan-Whitelist-Penyelenggara-Perdagangan-Aset-Keuangan-Digital-Dan-Aset-Kripto-Berizin.aspx); lenders come first |
| RDAP domain age | **Use** | Live test on 28 Dec worked for `.go.id`, `.id` and `.xyz`, free and callable from the extension. Server list from [IANA](https://data.iana.org/rdap/dns.json) |
| Brand list | **Build ourselves** | Used to find imitations, so each entry is checked by opening the official site |
| Wikidata official websites | **Use, with a second source** | [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing). Anyone can edit it, so a site also has to be in Chrome's data and its name has to match |
| Chrome UX Report, top million | **Use to confirm Wikidata** | [CC BY 4.0](https://developer.chrome.com/docs/crux/methodology), credit in `LICENSES.txt`. Popularity alone never makes a site Aman |
| Phishing.Database | **Use, looked up on the device** | [MIT](https://github.com/Phishing-Database/Phishing.Database). 387,347 addresses as hashes, about 2 MB. It doesn't say where every entry comes from. It is as old as the last release, so refresh it for each one |
| Scam-Blocklist (jarelllama), Scam Blocklist (durablenapkin) | **Not used** | The first is GPL-3.0 and was last updated in November 2025. The second is small, mostly English, and lists some real sites |
| Komdigi TrustPositif | **Use, looked up on the device** | Komdigi serves the [full list](https://trustpositif.komdigi.go.id/assets/db/domains_isp) (236 MB on 28 Dec). `npm run lists:trustpositif` shrinks it to 256 small hash files. No terms are published, so ask Komdigi before shipping it in the store |
| Google Safe Browsing | **Use, with the user's own key** | [Non-commercial only](https://developers.google.com/safe-browsing/reference). Switch it off if the project ever earns money. Warnings must credit Google |
| Google Web Risk | **Use, with the user's own key** | The commercial version. Needs a Google Cloud account with billing |
| OpenPhish | **Use in the personal build only** | [Personal use only, no redistribution](https://openphish.com/terms.html). `npm run build:store` leaves it out until they give written permission |
| Mendeley phishing set | **Only for testing or training L2 later** | [CC BY 4.0](https://data.mendeley.com/datasets/n96ncsr5g4/1), credit needed. From 2021 and not Indonesian |
| cekrekening.id | **Link only, after Zack checks it once** | The page could not be verified by script |

### Before each release (official sites and phishing)

`npm run lists:official` downloads the sources and rebuilds both lists. Then run `npm test` and `node tests/address-rules.ts`, and
look through the "left out" lines it prints.

### Monthly update (OJK and Satgas PASTI)

1. Zack downloads the newest PDFs in a normal browser and saves them in `data/source/` with the date in the file name.
2. `npm run lists -- ojk "file.pdf" "14 Agustus 2026"` (or `pasti`) converts them to `ojk.json` and `pasti.json`. It prints
   added and removed names, and stops if more than 10% of the OJK entries changed or the layout changed, so a bad conversion can't ship unnoticed.
3. Zack checks the changes against the PDF.
4. A store update ships the new lists. Each file has `as_of` (the list's own date, shown as
   "Data OJK per ...") and `checked_on` (the day Zack last looked for a newer one).
5. If `checked_on` is older than 45 days, flag 18 is weakened automatically (see `red-flags.md`).
