<div align="center">

<img src="extension/icons/logo-128.png" alt="JanganAsalKlik logo" width="96">

# JanganAsalKlik

**Tahu sebelum tertipu.**

A Chrome extension that warns Indonesian users about scam websites<br>before they pay, log in or share their data.

![Status: beta](https://img.shields.io/badge/status-beta-E9A923)
![Version 0.1.0](https://img.shields.io/badge/version-0.1.0-1E2E4F)
![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-31487A)
![No tracking](https://img.shields.io/badge/tracking-none-2F7D4F)

[Features](#features) · [Install](#install) · [How it works](#how-it-works) · [Privacy](#privacy) · [Development](#development) · [Report a mistake](https://github.com/tubagusafif25/Waspada.ai/issues)

<img src="store/screenshots/1-peringatan.png" alt="Warning page for a lender that is not registered with OJK" width="720">

</div>

## Features

- **Spots fake addresses**, such as `bca-promo.com` or a letter swapped for a lookalike.
- **Checks lenders** against OJK's licensed list and the Satgas PASTI illegal list.
- **Knows Indonesian tricks**: "dana kaget", fake WhatsApp groups, free game diamonds, online gambling.
- **Reads the page for warning signs**, such as OTP requests, transfers to a personal account and APK downloads.
- **Explains every warning** in plain Bahasa Indonesia, with what to do next.
- **Works on your computer.** There is no server and no tracking.

| Fake address | Reasons explained | Official site |
|:---:|:---:|:---:|
| <img src="store/screenshots/2-alamat-palsu.png" alt="Popup showing a fake bank address"> | <img src="store/screenshots/3-alasan.png" alt="Popup listing the reasons for a warning"> | <img src="store/screenshots/4-situs-resmi.png" alt="Popup showing an official site"> |

<sub>The sites in these pictures are fictional.</sub>

## The four results

| Result | Meaning |
|---|---|
| 🔴 **Bahaya** | Strong signs of a scam. A full-page warning appears. |
| 🟠 **Hati-hati** | Something needs checking before you continue. |
| 🟢 **Aman** | We know whose site this is, and found nothing wrong. |
| ⚪ **Belum dikenal** | Nothing suspicious found, but we don't know this site. |

An unknown site is never shown as Aman, however popular it is.

## Install

The extension is not on the Chrome Web Store yet. To try it now you need [Node.js](https://nodejs.org) 24 or newer:

```bash
git clone https://github.com/tubagusafif25/Waspada.ai.git
cd Waspada.ai
npm install
npm run build:store
```

Then load it in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `dist/store` folder.
3. Click **Setuju dan mulai** on the page that opens.

## How it works

```mermaid
flowchart LR
    A[You open a site] --> B[Check the address]
    B --> C[Check the page]
    C --> D[Apply the rules]
    D --> E[Bahaya · Hati-hati<br>Aman · Belum dikenal]
```

Every result comes from written rules, so every warning has a reason you can read. There is no AI in this version.
All the rules are in [docs/red-flags.md](docs/red-flags.md).

### Where the data comes from

| Data | Source | Size |
|---|---|---|
| Official sites | [Wikidata](https://www.wikidata.org), confirmed with the [Chrome UX Report](https://developer.chrome.com/docs/crux), plus sites checked by hand | about 16,000 sites |
| Government, schools, universities | `.go.id`, `.ac.id`, `.sch.id`, `.mil.id`, `.desa.id`, which [PANDI](https://pandi.id/regulasi) reserves for real institutions | every address |
| Licensed lenders | [OJK](https://ojk.go.id), 14 August 2026 | 94 lenders |
| Illegal lenders | [Satgas PASTI](https://ojk.go.id), October 2026 | 176 sites |
| Phishing sites | [Phishing.Database](https://github.com/Phishing-Database/Phishing.Database) | about 387,000 addresses |
| Domain age | Public domain registries (RDAP) | looked up when needed |

Licences are in [LICENSES.txt](extension/data/LICENSES.txt).

## Privacy

- Nothing is read until you agree.
- Pages are checked on your computer.
- What you type is never read, including passwords, PINs and OTPs.
- For some unknown sites, only the domain name is sent to a domain registry, to find out how old the site is.

Full policy (Bahasa Indonesia): [Kebijakan Privasi](https://tubagusafif25.github.io/Waspada.ai/privasi.html)

## Development

| Command | What it does |
|---|---|
| `npm run build` | Personal build in `dist/personal`, with extra sources |
| `npm run build:store` | Chrome Web Store build in `dist/store` |
| `npm run package` | Store build as a ZIP |
| `npm test` | Unit tests |
| `npm run test:browser` | Tests in real Chrome, using fictional sites |
| `npm run typecheck` | TypeScript check |
| `npm run lists:official` | Refresh the official-site and phishing lists |

```text
extension/src/engine/    the rules, with no Chrome code
extension/src/sources/   lists and lookups
extension/src/content/   reads the page
extension/src/popup/     what you see
extension/data/          lists that ship with the extension
tools/                   builds the extension and its lists
tests/                   unit, browser and real-site tests
docs/                    rules, privacy and plan
```

## Roadmap

- [x] **v0.1**: address, page, lender and phishing checks
- [ ] **Beta**: unlisted on the Chrome Web Store
- [ ] **v0.2**: explain terms and privacy policies with AI, only if you turn it on
- [ ] **Public release**

Details: [docs/build-and-publish-plan.md](docs/build-and-publish-plan.md)

## Found a mistake?

Click **"Situs ini aman?"** or **"Situs ini penipuan?"** in the extension, or [open an issue](https://github.com/tubagusafif25/Waspada.ai/issues).
Please don't include personal data, because issues are public.

## Good to know

JanganAsalKlik can be wrong. Always check before you pay or share data.
It is a personal project and is not affiliated with OJK, Satgas PASTI, Komdigi or any company it recognises.
