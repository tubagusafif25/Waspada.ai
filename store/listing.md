# Chrome Web Store listing: v0.1 beta

Copy each part into the matching field of the [developer dashboard](https://chrome.google.com/webstore/devconsole).
The name and summary come from the package and can't be edited there.

## Store listing tab

| Field | Value |
|---|---|
| Language | Indonesian |
| Category | Privacy & Security, or the closest one offered |
| Store icon | `extension/icons/logo-128.png` |
| Screenshots | The five files in `store/screenshots`, in number order |
| Homepage URL | https://github.com/tubagusafif25/Waspada.ai |
| Support URL | https://github.com/tubagusafif25/Waspada.ai/issues |

### Description

```
JanganAsalKlik memeriksa situs yang kamu buka dan memberi tahu kalau ada tanda penipuan, sebelum kamu bayar, login, atau membagikan data.

THIS EXTENSION IS FOR BETA TESTING. Ini versi uji coba. Kalau hasilnya salah, tekan "Situs ini aman?" atau "Situs ini penipuan?" untuk memberi tahu kami.

YANG DIPERIKSA
• Alamat yang meniru situs bank, toko, atau layanan lain, termasuk huruf yang dipalsukan
• Pemberi pinjaman yang tidak ada di daftar berizin OJK
• Situs yang masuk daftar ilegal Satgas PASTI atau daftar phishing publik
• Umpan seperti "dana kaget", grup WhatsApp palsu, dan hadiah gratis, serta situs judi online
• Situs yang baru dibuat
• Halaman yang meminta PIN, OTP, atau nomor kartu secara mencurigakan
• Permintaan transfer ke rekening pribadi, harga yang tidak masuk akal, dan desakan supaya buru-buru
• Ajakan memasang aplikasi dari luar Play Store

HASILNYA
• Bahaya: ada tanda penipuan yang kuat. Peringatan muncul sebelum kamu lanjut.
• Hati-hati: ada yang perlu kamu cek dulu.
• Aman: kami mengenal pemilik situsnya dan tidak menemukan tanda bahaya.
• Belum dikenal: kami tidak menemukan tanda bahaya, tapi belum mengenal situsnya.

Setiap peringatan disertai alasannya dan langkah selanjutnya, termasuk ke mana melapor kalau kamu sudah terlanjur transfer.

PRIVASI
• Tidak ada situs yang dibaca sebelum kamu setuju.
• Halaman diperiksa di komputermu. Kami tidak punya server dan tidak memasang pelacak.
• Apa pun yang kamu ketik tidak dibaca, termasuk kata sandi, PIN, dan OTP.
• Untuk situs yang belum dikenal dan perlu dicek, nama domainnya saja dikirim ke layanan data domain untuk mengetahui umurnya.
• Pemeriksaan Google mati, kecuali kamu memasukkan kunci API sendiri.

PENTING
JanganAsalKlik bisa salah. Tetap periksa sebelum membayar atau mengisi data. Tidak berafiliasi dengan OJK, Satgas PASTI, atau Komdigi.
```

## Privacy tab

**Single purpose**

```
Warns Indonesian users when a website they open shows signs of a scam, before they pay, log in or share data.
```

**storage**

```
Saves the user's settings and consent, and a 7-day cache of website ages, on the user's device. Results for open tabs are kept in session storage and are deleted when Chrome closes.
```

**scripting**

```
Registers the local page check after the user has agreed, and removes it when the user turns checking off.
```

**Host permission (http and https sites)**

```
A scam can appear on any website, so the extension has to check the page the user is opening. The access is optional: it is requested only after the user reads what is checked and clicks "Setuju dan mulai" (agree and start). Pages are checked on the device. The user can remove the access at any time.
```

| Question | Answer |
|---|---|
| Remote code | No |
| Data collected | Tick **Website content** and **Web history**. The extension handles the page's text and address, even though they are checked on the device |
| Other data types | Leave unticked |
| Three certification boxes | True for this version: nothing is sold, nothing is used for unrelated purposes, nothing is used for credit or lending decisions. Read and tick them yourself |
| Privacy policy URL | https://tubagusafif25.github.io/Waspada.ai/privasi.html |

## Distribution tab

Free · **Unlisted** · Indonesia only

## Test instructions tab

Paste the text under the line in `reviewer-notes.md`.
