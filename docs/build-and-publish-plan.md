# JanganAsalKlik: build and publish plan

Updated 28 Dec 2026. JanganAsalKlik is Zack's personal project. There is no deadline, so this plan uses steps and pass
marks instead of dates. Rules: `red-flags.md`. Privacy and data: `consent-and-data.md`.

## 1. Versions

| Step | What ships | AI / server | Move on when |
|---|---|---|---|
| **v0.1** | Address, page and OJK checks, Bahaya page, popup, onboarding | None, so no running cost | Pass marks in section 4 are met |
| **Beta** | v0.1, unlisted on the Chrome Web Store | None | 4 weeks of use, no open wrong-Bahaya case |
| **v0.2** | "Baca S&K" and "Analisis" with AI, to beta users | Small backend + AI API | S&K pass marks are met |
| **Public** | v0.2, listed for Indonesia | Same | – |
| **Later** | Trained L2 model, report backend, investment lists, Edge/Firefox | – | – |

v0.1 goes first because it already gives the main protection, costs nothing to run, and shows the false-alarm rate on
real sites before any page text is sent anywhere.

## 2. Technical design

### 2.1 Structure

```
extension/               TypeScript, MV3, esbuild
  src/engine/            pure functions: url.ts, text.ts, hash.ts, flags.ts, verdict.ts (no Chrome APIs)
  src/sources/           RDAP, TrustPositif, OpenPhish, Safe Browsing, Web Risk
  src/background/        service worker: consent, checks, badge
  src/content/           reads page features, never typed values
  src/popup/  src/pages/ popup; onboarding.html, warning.html, settings.html
  data/                  brands.json, official.json, phishing/, ojk.json, pasti.json, rdap.json
data/source/             OJK and Satgas PDFs, dated
tools/                   npm run lists (PDF to JSON), false-alarm test runner
fixtures/                fictional demo sites
backend/                 from v0.2: FastAPI /analyze and /analyze-terms
```

### 2.2 What happens on a page

1. No consent: nothing runs and the badge shows "Belum aktif".
2. The content script collects **features**: form types, where forms submit, `.apk` links, urgency words, brand words in
   the title and headings. It rescans when a site changes page without reloading.
3. The service worker checks the address against the lists and lookalike rules, then asks the online sources
   when the conditions in `consent-and-data.md` are met.
4. `verdict.ts` applies the rules and sets the badge.
5. **Bahaya:** the tab moves to our own `warning.html`. A layer drawn on the page could be removed by the scam site's own
   script. "Keluar dari halaman" opens a new tab page. "Tetap lanjut (berisiko)" allows that site in that tab only.

Two Chrome limits shape this:

- The service worker stops [after 30 seconds idle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)
  and loses its variables, so state goes in `chrome.storage`.
- The warning must look like JanganAsalKlik, because policy forbids
  [mimicking browser warnings](https://developer.chrome.com/docs/webstore/program-policies/impersonation-and-intellectual-property).

### 2.3 Permissions

| Permission | Reason to give Google |
|---|---|
| `optional_host_permissions` for `http://*/*`, `https://*/*` | Check sites before the user pays or logs in. Requested only after the user agrees |
| `scripting` | Register the page check after consent |
| `storage` | Settings, consent and cached domain ages |

No `tabs`, `cookies`, `history`, `webRequest` or `downloads`.

### 2.4 AI reader (v0.2)

- The API key stays on the backend. Personal data is masked in the extension, then again on the backend.
- Sentences are numbered. The AI returns flag IDs and sentence numbers as JSON, and the backend drops numbers that don't
  exist, so quotes can't be invented.
- The S&K grade A–E is calculated by fixed rules from the clause types, not chosen by the AI.
- Page text is treated as data: fixed schema, no tools, length limit, timeout.
- **Zack pays for every request**, so set limits per install and per IP, a daily spending cap, and a 7-day result cache.

**Model:** one LLM API with structured JSON output. Try the cheapest model first and use a bigger one only if it fails the S&K
pass mark. Measure real token counts and costs before choosing.

## 3. Build order for v0.1

| # | Build | Done when |
|---|---|---|
| 1 | Git repo, project setup, test runner | An empty extension loads in Chrome |
| 2 | `url.ts`: real domain, lookalike characters, near-miss names | Tests pass for every trick listed in `red-flags.md` |
| 3 | `flags.ts` and `verdict.ts` | The demo-site table in `red-flags.md` passes as tests |
| 4 | Brand list: start with 50, grow to 200. Official list: built by `tools/official.ts` | Each brand and hand-added site opened and checked |
| 5 | OJK and Satgas converter, `ojk.ts` | 94 lenders (or the current number) match the PDF |
| 6 | Onboarding and consent | Before "Setuju", the extension has no site access. Removing access stops scanning |
| 7 | Content script and badge | Correct badge on all demo sites |
| 8 | Domain age | Works for `.id`, `.com`, `.xyz`, `.top`, `.shop`; a failed lookup gives no flag |
| 9 | Popup, `warning.html`, next steps, settings | Matches Figma; long text scrolls; keyboard works |
| 10 | False-alarm test and fixes | Section 4 pass marks |

**What Zack has to do:** download the OJK and Satgas PDFs, open cekrekening.id once to confirm it, and approve the final texts.

**Figma differs from the plan in three places.** Follow the docs: onboarding needs the new consent step, the AI switch
starts off, and there is a new "Belum dikenal" popup.

**Demo sites run on the laptop only.** Never put a scam-looking page online; it can get the domain blocked.

## 4. Pass marks

These are my proposals, not industry standards.

| Test | Version | Pass mark |
|---|---|---|
| 300 legitimate Indonesian sites, at least 100 small UMKM shops | v0.1 | 0 Bahaya on known sites; at most 1 Bahaya overall; at most 15 Hati-hati |
| Login, payment, news and loan-comparison pages | v0.1 | No Bahaya |
| Scam pages and generated lookalike addresses | v0.1 | Report the number honestly, no target yet |
| Local check speed | v0.1 | Under 300 ms, not counting domain age |
| Network log | all | Only what `consent-and-data.md` lists |
| 20 S&K documents, risky clauses marked by hand first | v0.2 | At least 80% found, 0 invented quotes |
| Pages with hidden instructions to the AI | v0.2 | The verdict never goes down |

**Real-site result, 28 Dec 2026: passed.** 330 sites checked: 155 well-known, 102 from the small-shop list, 73 licensed lenders.
0 Bahaya, 6 Hati-hati (domainesia.com, k24klik.com, tokokopi.shop, kopimart.id, furnitureku.com, sanders.co.id).

- The rules were corrected on these same sites, so this number is flattering. The beta is the fair test.
- The shops came from web search and weren't vetted one by one. A few are larger brands.
- About 130 more sites couldn't be checked: they refuse automated browsers or are down. Most big banks are among them, so open those by hand.
- Repeat it with `npm run build:test`, then `node tests/real-sites.ts umum 1/2`, `umum 2/2`, `umkm`, `lender 1/2` and `lender 2/2` at the same time (about 100 seconds). Sites: `tests/real-sites.txt`.

**Release checks, 1 Jan 2027.** Run `node tools/build.ts --store --test`, then `node tests/release.ts` (about 45 seconds, alone).

- Speed: passed. Slowest local check 177 ms, over 65 checks on 7 large sites in two runs.
- Network log: passed. Only the domain name left the computer, plus what the two Google checks send when a key is set. Nothing
  typed, and no page path, was sent.
- Login, payment and loan-comparison pages: 29 opened, 0 Bahaya after one fix. Cermati was wrongly marked Bahaya, so it is now on
  the verified list. Other comparison sites that refuse automated browsers (CekAja, DuitPintar) are untested.
- Real sites again: 323 opened, 0 Bahaya, 3 Hati-hati (k24klik.com, kopimart.id, furnitureku.com). 96 small shops opened this time, 4
  short of the 100 target; the 28 Dec run opened 102.

## 5. Publishing

**Upload files:** `npm run package` makes the ZIP in `dist/`. Listing text, Privacy tab answers, reviewer notes and screenshots are in
`store/`. `node tools/store-shots.ts` remakes the screenshots. For the public release, build with `--public` to drop "BETA".

### 5.1 Account (once)

1. Pick the Google account carefully: its email [can't be changed later](https://developer.chrome.com/docs/webstore/register).
   A separate account for publishing keeps your personal address off the listing.
2. Register, accept the agreement and pay the one-time fee. Google's page doesn't state the amount; forum users report
   US$5. Indonesia is on the supported list.
3. Turn on [2-Step Verification](https://developer.chrome.com/docs/webstore/program-policies/policies) (required), and
   verify the contact email.
4. Declare trader or non-trader status. Check the definition again if the project ever earns money.

### 5.2 What the listing needs

| Item | Detail |
|---|---|
| ZIP | `manifest.json` at the root; no obfuscated code, no keys |
| Icon | [128×128 PNG](https://developer.chrome.com/docs/webstore/images) |
| Screenshots | At least 1, aim for 5, at 1280×800 |
| Web page | Privacy policy, contact, and the [Limited Use statement](https://developer.chrome.com/docs/webstore/program-policies/limited-use) |
| Name | JanganAsalKlik: Cek Situs Penipuan |
| Summary | Cek apakah sebuah situs punya tanda penipuan sebelum kamu bayar, login, atau membagikan data. |
| Single purpose | Warns Indonesian users about risky websites before they pay, log in or share data |
| Must say | "JanganAsalKlik bisa salah." and "Tidak berafiliasi dengan OJK, Satgas PASTI, atau Komdigi." |
| Never say | "resmi", "100% aman", or anything about S&K and AI before v0.2 ships |

**Privacy tab:** handles website content and web browsing activity; no remote code; nothing sold or used for ads. Say the
same in the listing, policy, onboarding and behaviour, because mismatches risk rejection.

### 5.3 Release steps

1. Upload v0.1 as **Unlisted**, Indonesia only. It gets the [same review](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution)
   as a public item. End the name with "BETA" and put "THIS EXTENSION IS FOR BETA TESTING" in the description.
2. Tell the reviewer in English how to trigger each verdict.
3. Wait. Review is usually a few days but [can take a few weeks](https://developer.chrome.com/docs/webstore/review-process),
   and new developers and broad site access make it slower. Contact support after 3 weeks.
4. If rejected, fix the named point and resubmit, or appeal in the dashboard.
5. Share the link with 20–50 people you know. There is no tracking, so ask them for wrong verdicts through a
   "Situs ini aman?" link (built 28 Dec 2026; it opens a prefilled GitHub issue).
6. Build v0.2. It sends new data, so existing users must see and accept the AI notice first. Update the policy and
   Privacy tab in the same release.
7. Switch to **Public**. Deferred publishing gives up to 30 days to pick the launch day.

### 5.4 Upkeep

- Monthly: new OJK and Satgas lists (about one short session), then a store update.
- Every wrong Bahaya report: fix it first, before new features, and add the site to the test set.
- New required permissions can switch the extension off until users agree, so avoid adding any.

## 6. Biggest risks

| Risk | Answer |
|---|---|
| A real business is marked Bahaya | Narrow strong flags, UMKM test, report link, fast fixes |
| OJK list gets old | Data date shown in the popup; flag 18 weakens if we haven't checked for 45 days |
| A licensed lender is missing from the list | Name and domain both checked; popup links to OJK |
| Store rejects the broad site access | Access is optional and asked for after consent; short permission list |
| AI costs run away | Daily cap, limits, cache; v0.1 works without AI |
| Upkeep is too much for one person | Two lists, one monthly task; no backend until v0.2 |
