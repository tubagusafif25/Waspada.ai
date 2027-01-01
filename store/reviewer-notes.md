# Notes for the Chrome Web Store reviewer

Paste this into the dashboard's **Test instructions** tab. `tests/release.ts` runs the two snippets below and checks their results.

---

JanganAsalKlik warns Indonesian users about risky websites. The interface is in Indonesian. No account or login is needed.

**Turn it on:** after installing, a setup page opens. Click "Lanjut", then "Setuju dan mulai" (agree and start), then "Allow" in Chrome's own question. Before that, the extension cannot read any site.

Open a site, wait a few seconds, then click the extension's icon to see the result. Reload tabs that were already open.

**AMAN (green, verified site):** open https://www.ojk.go.id/

**BELUM DIKENAL (grey, unknown site):** open https://example.com/

The two warnings need a suspicious page. We do not host one, because a scam-looking page should not be online. Instead, open https://example.com/, press F12, paste the snippet into the Console and wait about 5 seconds. It only changes the page in your own tab. The business in it is fictional.

**HATI-HATI (amber, be careful):** false urgency.

Result: hati-hati

```js
document.body.innerHTML = '<h1>Promo</h1><p>Sisa 2 jam lagi!</p><p>Hubungi kami</p>';
```

**BAHAYA (red, danger):** a loan application from a company that is not on the list of licensed lenders from OJK, Indonesia's financial regulator. The tab moves to our own warning page.

Result: bahaya

```js
document.body.innerHTML = '<h1>PinjamKilat</h1><p>Ajukan pinjaman sekarang, langsung cair.</p><form><label>Jumlah pinjaman <input name="nominal"></label><label>NIK <input name="nik"></label><button>Ajukan pinjaman</button></form><p>PT Pinjam Kilat Sejahtera</p><p>Syarat dan Ketentuan, Hubungi kami</p>';
```

**Turn it off:** Settings (the sliders icon in the popup) > "Hapus semua data dan cabut izin" deletes all data and removes site access.

**What it sends:** pages are checked on the device. For unknown sites with warning signs, only the domain name goes to the public domain registry (RDAP) to learn the site's age. Google Safe Browsing and Web Risk are off unless the user adds their own key. There is no remote code, no server of ours and no analytics.
