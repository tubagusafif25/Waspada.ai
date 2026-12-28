# JanganAsalKlik — Project Specs, Lean Canvas, Proposal & Video Guide

Dec 1, 2026 · @Zack

> **Status, 28 Dec 2026: JanganAsalKlik is now Zack's personal project, not a competition entry.** The product and architecture
> sections below are current. From "Validation plan" to the end, the text was written for Hackvidia and is kept only as
> background: its deadlines, roles, 24-hour limit and business plan no longer apply.
> Rules live in `red-flags.md`, privacy and data sources in `consent-and-data.md`, and the plan in `build-and-publish-plan.md`.

## Overview

**JanganAsalKlik is a browser extension that tells Indonesian users, in plain Bahasa, whether a website is a scam and what its terms and privacy policy really ask of them, before they pay, log in or share data.**

**One-line pitch:** "Satpam untuk browser kamu: JanganAsalKlik membaca halaman, S&K dan kebijakan privasi, lalu bilang aman, hati-hati, atau bahaya, plus apa yang harus kamu lakukan."

**What makes it Indonesian-first.** No single existing tool does all three:

1. Checks Indonesian official sources (OJK lists of licensed lenders and investment firms, the Satgas PASTI illegal list) and local scam patterns: illegal pinjol, judol, fake shops and promos, and phishing for local banks and e-wallets.
2. Reads terms and privacy policies in Bahasa Indonesia and flags risky clauses against UU PDP 27/2022 and OJK rules.
3. Gives next steps: leave the page, report to aduankonten or IASC, or check an account at cekrekening.id.

**Scoring we are aiming at (preliminary)**

| Criterion | Weight | What wins it for us |
| --- | --- | --- |
| Problem and theme relevance | 20% | Indonesian loss and phishing data, plus real victim stories |
| Innovation and solution quality | 20% | Indonesian-first angle and a clean wireframe |
| AI implementation design | 20% | 4-layer architecture with a clear reason for each AI part |
| Business viability | 15% | B2B licensing to banks, e-wallets and marketplaces |
| Potential impact | 15% | Backtest numbers and a user test |
| Delivery and completeness | 10% | Every file on time, formats exact |

**Status (1 Dec):** idea and name locked. Next: data collection, wireframes and the backtest.

## Problem and evidence

**Online scams cost Indonesians trillions of rupiah, and most victims act too late.** The numbers below come from our earlier research. Re-open each source and paste the link into the proposal before citing it.

| Fact | Number | Source to cite |
| --- | --- | --- |
| Losses reported since 2024 | Rp9.1 trillion (to Jan 2026) | IASC / OJK |
| Phishing reports, first half of 2026 | 6,491 | IDADX |
| Victims who report to IASC more than 12 hours after the scam | About 80–85% | IASC (via earlier research) |
| Reported losses actually blocked | About 7% (as of May 2026) | IASC / OJK |

**Why it matters:** money can move within an hour, so the warning has to come before the payment or login, not after. That is the moment JanganAsalKlik targets.

**Open questions to fill before writing:**

- [ ] One more Indonesian source on the share of scams that start from a website or link (not only WhatsApp)
- [ ] Number of illegal pinjol or investment sites blocked by Satgas PASTI or Komdigi in 2026
- [ ] Internet-user count (APJII survey) to size the reachable audience

**Personas (human-centered)**

| Persona | Situation | What they need from JanganAsalKlik |
| --- | --- | --- |
| Ibu Rina, 45, small-shop owner | Clicks promo links from WhatsApp groups and shops online | A clear yes/no before paying, in simple words |
| Dimas, 20, student | Looking for a quick loan or a side job online | Is this lender OJK-licensed? What does it do with my contacts? |
| Pak Hasan, 60, retiree | Gets "bank" messages asking him to update data | A loud warning on a fake bank login page, and who to call |
| Rural user (from our teammate's area) | New to online banking, shared phone | Plain Bahasa, few steps, works on a basic laptop or browser |

Validate the personas with 5–10 real interviews (see Validation plan). Replace or adjust any persona that interviews don't support.

## Competitors and differentiation

**Each existing tool covers one piece. None combines Indonesian official lists, Bahasa fine-print reading and next steps.** Before the proposal, install or open each one and confirm this table yourselves; judges may test them.

| Product | What it does | What it doesn't do (our gap) |
| --- | --- | --- |
| Chrome scam check (Gemini Nano, Enhanced Protection) | On-device AI warns about some scam pages on desktop Chrome | Only with Enhanced Protection on; no OJK/Satgas checks; doesn't read S&K or privacy policies; no Indonesian next steps |
| Google Safe Browsing | Blocklist of known phishing and malware URLs | Misses brand-new domains; no explanation; no fine print |
| ToS;DR | Community-written grades for terms of service | Mostly big global services, English; nothing for Indonesian pinjol or shops |
| Scamra, Signum (extensions) | Scam and phishing warnings | Not built around Indonesian patterns or official lists (confirm by testing) |
| cekrekening.id (Komdigi) | Look up reported bank accounts and phone numbers | Manual, with a human check; doesn't look at the website itself |
| OJK anti-scam app (announced, 2026) | Planned check of numbers, links and accounts | No launch date found; position JanganAsalKlik as complementary (we can deep-link to it) |

**Our positioning line:** "Safe Browsing tells you a site is on a blacklist. JanganAsalKlik tells you, in Bahasa, why a new site looks like a scam, what its fine print takes from you, and what to do now."

## Product specs

**The MVP is a Chrome (Manifest V3) extension with six screen types and three verdicts: Aman, Hati-hati, Bahaya**, plus a grey "Belum dikenal" state for sites we can't judge. `build-and-publish-plan.md` says which feature ships in which version.

**Core features (MVP)**

| # | Feature | Trigger | Output |
| --- | --- | --- | --- |
| F1 | Page scan | Every page load (L1 + L2, local and fast) | Badge colour on the toolbar icon |
| F2 | Deep analysis | User clicks "Analisis" and confirms, or F1 says high risk and the user has turned AI on | Verdict card with top 3 reasons, each quoting the page |
| F3 | Fine-print reader ("Baca S&K") | User clicks. The popup suggests it on pages with a loan, signup or checkout form | Risky clauses with quotes and a simple grade (A–E) |
| F4 | Indonesian official check | The page itself takes loan applications (flag 18 in `red-flags.md`) | "Terdaftar OJK" / "Tidak terdaftar di OJK" / "Masuk daftar ilegal", each with the data date |
| F5 | Next steps | Any Hati-hati or Bahaya verdict | Leave the page; report links (aduankonten, IASC); cekrekening.id link |
| F6 | Report a site | User clicks "Laporkan" | First version: opens the official report page. Later: also saved to our backend for review |

**Out of scope for the MVP (roadmap):** mobile app, WhatsApp link checker, Firefox and Edge versions, enterprise dashboard.

**Verdict rules**

| Verdict | When | What the user sees |
| --- | --- | --- |
| Bahaya (red) | At least one strong flag from L1/L2, or three medium flags with two or more from L1/L2 | Full-page warning before the page is usable; "Keluar dari halaman" is the main button |
| Hati-hati (yellow) | Any other strong or medium flag, including anything found only by the AI | Badge plus popup; user can continue |
| Aman (green) | On our verified list, all local checks finished, no strong or medium flags | Green badge only; no popup |
| Belum dikenal (grey) | No flags, but not on our list, or a check failed | Grey badge; the popup says we don't know this site |

**Rule:** low confidence never shows as Aman. When there are no flags but we can't be sure, show Belum dikenal and say why. Full rules: `red-flags.md`.

**Wireframe screens (lo-fi, Figma)**

1. Toolbar badge in its three states, plus a "scanning" state
2. Popup verdict: verdict, top 3 reasons with quotes, buttons "Keluar dari halaman" (primary), "Baca S&K", "Laporkan"
3. Full-page Bahaya warning: big headline, why, "Keluar dari halaman", "Lihat alasan lengkap", "Tetap lanjut (berisiko)"
4. "Baca S&K" panel: grade, list of risky clauses (quote + plain-Bahasa meaning + which rule it may break)
5. Next-steps screen: checklist and report links
6. Onboarding and privacy settings: nothing is scanned before "Setuju dan mulai"; AI is a separate choice that starts off. Text in `consent-and-data.md`

**Main user flow (for the video and proposal)**

1. Ibu Rina clicks a "promo HP Rp99.000" link in a WhatsApp group; it opens in her browser.
2. The badge turns red and the Bahaya page appears: "Situs ini baru dibuat 3 hari lalu dan minta transfer ke rekening pribadi."
3. She taps "Keluar dari halaman", sees the next steps, and opens the report page.
4. A second example: Dimas opens a pinjol site. JanganAsalKlik shows Bahaya, "Tidak terdaftar di OJK", and a Baca S&K grade E: it asks for full contact access and has unclear fees.

## AI and system architecture

**Two cheap local layers screen every page; the LLM runs only on risky pages or when the user asks, which keeps cost and privacy risk low.**

L1 and L2 run in the browser on every page. Their network calls are the domain-age lookup (RDAP, domain name only), the OpenPhish list download, and Google checks if the user added a key. `consent-and-data.md` lists what each one sends. Page text goes to the backend LLM only if the user turned AI on and the page is high risk, or if the user confirms a single request.

**Why AI is essential (for the AI section of the proposal)**

- **New domains:** scam sites appear and disappear within hours, before any blocklist has them. L2 and L3 judge the page itself.
- **Indonesian fine print:** rules can't understand S&K written in Bahasa or code-mixed text. The LLM extracts clauses and explains them.
- **Explanation drives action:** a red icon alone gets ignored. A reason quoted from the page, in plain Bahasa, plus a next step is what makes people leave.
- **Honest limit:** one study found an LLM added only about 1 F1 point over classic ML on detection alone. So our claim is that the LLM adds fine-print reading and explanation, and helps on new domains. The backtest must show this.

**Data sources and access**

| Source | Used in | Access status |
| --- | --- | --- |
| OJK lists of licensed fintech lenders and investment firms | L1, F4 | Monthly PDF directory. The site blocks scripts, so it is downloaded by hand each month |
| Satgas PASTI illegal-entity announcements | L1, F4 | On the same OJK site; downloaded and converted by hand |
| Komdigi TrustPositif, OpenPhish, Google Safe Browsing, Google Web Risk | L1 | Conditions and limits in `consent-and-data.md` |
| RDAP (domain registration date) | L1 | Free, public. Tested on `.id` and `.xyz` on 28 Dec 2026 |
| Public phishing datasets and feeds (for example PhishTank, OpenPhish, academic datasets on Kaggle or Mendeley) | L2 training, backtest | Mendeley set is CC BY 4.0. OpenPhish may be used for personal lookups but not for training. Check any other licence first |
| Our user reports | L1 (after human review) | Our own data; starts empty |

**Privacy design (mention UU PDP 27/2022)**

- L1 and L2 run locally and only after consent. The domain-age lookup sends the domain name, for unknown and suspicious sites only.
- Never send what the user typed into forms, cookies or login data.
- L3 sends only masked visible text or S&K text, with AI turned on or a one-time confirmation. The backend keeps the result for 7 days, not the text.
- Onboarding shows exactly what is read and sent before anything runs. AI starts off.

**Tech stack (proposed)**

| Part | Choice |
| --- | --- |
| Extension | TypeScript, Chrome Manifest V3, plain HTML popup, esbuild |
| Backend | Python FastAPI |
| L2 model | Small classifier (scikit-learn or LightGBM) on HTML and URL features, or a pretrained phishing model from Hugging Face |
| L3 LLM | A third-party LLM API with JSON output |
| Database | PostgreSQL (for example Supabase) for the cache, lists and reports |
| Hosting | Any cloud with a free tier |

## Validation plan

**Two small tests before 6 Dec give us real numbers for the problem, AI and impact sections: a backtest of detection and a user test of the warnings.** Code written for these tests is throwaway research. It cannot be brought to the final.

**Test 1: Backtest (owner: AI/ML member, 3 Dec)**

| Set | Size | Where from |
| --- | --- | --- |
| Phishing and scam pages | About 100 | Public datasets or feeds with saved HTML (never log in or type data on live scam pages; use a sandbox) |
| Legitimate Indonesian sites | About 100 | Big marketplaces, banks, e-wallets, government sites, small UMKM shops |
| Lending terms pages | About 20 | 10 OJK-licensed lenders vs 10 from the illegal list, if their pages are still online |

Report for each layer (L1 alone, L1+L2, L1+L2+L3):

- Precision, recall and F1
- False-positive rate on legitimate sites, especially small UMKM shops
- For lending pages: did Baca S&K catch the risky clauses a human found? (2 members label the clauses first)
- Cost and time per deep analysis (tokens × the provider's published price)

**Test 2: User test (owner: rural member + 1 other, 3 Dec)**

- 5–10 people, mixed ages, including the rural member's contacts
- Show the wireframe: one Bahaya page, one Hati-hati popup, one Baca S&K panel
- Ask: "What is this telling you? What would you do now?"
- Record: understood the reason (yes/no), would leave the page (yes/no), confusing words
- Get permission before quoting anyone; no names in the proposal

**Metrics we promise in the proposal (Key Metrics box)**

| Metric | Measured by |
| --- | --- |
| Detection precision / recall | Backtest, then real reports |
| False-positive rate on legitimate sites | Backtest, then "this site is safe" feedback |
| Warning comprehension | User test (% who understand the reason) |
| Warning heeded | % of Bahaya warnings where the user leaves the page |
| Time to verdict | Extension logs (local layers vs deep analysis) |

## Business model and roadmap

**Free for users; paid by organizations that lose money when their customers get scammed.** Users never pay, because a paywall would block the people who need it most.

| Revenue stream | Who pays | What they get |
| --- | --- | --- |
| B2B detection API | Banks, e-wallets, marketplaces, telcos | The JanganAsalKlik engine inside their own apps and web views |
| Co-branded extension | Banks and e-wallets | "JanganAsalKlik x \[Bank\]" given free to their customers; fewer fraud claims and support calls |
| Enterprise deployment | Companies and universities | Extension pushed to staff browsers, with a simple admin report |
| Partnerships (non-cash at first) | OJK, Komdigi, IASC, IDADX | We send reviewed scam-site reports; they give data access and credibility |

**Cost structure**

- LLM API per deep analysis. Keep it low by caching verdicts per domain and calling L3 only when needed. Work out cost per 1,000 scans from the real provider price before writing the number down.
- Web Risk API (commercial use), hosting and database
- Human review of user reports
- Marketing through communities (campus, PKK, karang taruna) and bank partners

**Roadmap**

1. **Dec 2026 (preliminary):** wireframe, backtest, user test, proposal
2. **Jan 2027 (final, 24 hours):** working Chrome extension with L1–L4, a Bahaya page, Baca S&K and next steps
3. **Q1–Q2 2027:** pilot with 100–300 users from campus and the rural teammate's community; Firefox/Edge versions; first data partnership
4. **H2 2027:** Android share-sheet app and WhatsApp link checker on the same backend (most Indonesians browse on phones); first paid B2B pilot

**Sustainability:** user reports make the reputation list better over time, which is the part competitors can't copy quickly.

## Lean Canvas

**Draft content for all 9 required boxes. Lay it out on exactly one page in the standard Lean Canvas grid, keep each box to 3–5 short lines, and match the proposal word for word.**

| Box | Content |
| --- | --- |
| 1. Problem | (1) Scam and phishing sites trick people into paying or logging in; Rp9.1T lost since 2024 (IASC/OJK). (2) New scam domains appear faster than blocklists. (3) S&K and privacy policies of loan and shopping sites hide data grabs and fees nobody reads. **Existing alternatives:** Safe Browsing, Chrome's scam check, cekrekening.id, asking friends |
| 2. Customer Segments | Indonesian internet users who shop, borrow or bank online, especially first-time and older users. **Early adopters:** students and young workers looking for loans or side jobs; parents shopping from WhatsApp promo links. **Payers:** banks, e-wallets, marketplaces |
| 3. Unique Value Proposition | "Tahu sebelum tertipu." JanganAsalKlik tells you in plain Bahasa whether a website is a scam, what its fine print takes from you, and what to do next, before you pay or log in |
| 4. Solution | (1) Instant Aman / Hati-hati / Bahaya badge on every page. (2) AI explanation quoting the red flags from the page. (3) Baca S&K: risky clauses graded and explained, plus an OJK licence check. (4) Next steps and one-tap reporting |
| 5. Channels | Chrome Web Store; campus and community workshops (PKK, karang taruna); co-branded distribution by banks and e-wallets; short scam-awareness videos on TikTok and Instagram |
| 6. Revenue Streams | B2B detection API; co-branded extension licences; enterprise deployment. Free for individual users |
| 7. Cost Structure | LLM API per deep analysis; Web Risk API; hosting and database; human review of reports; community marketing |
| 8. Key Metrics | Active users; precision and false-positive rate; % of Bahaya warnings heeded; reports reviewed per week; B2B pilots signed |
| 9. Unfair Advantage | Indonesian-first data (OJK/Satgas lists plus our reviewed user reports) that improves with every report; a team member rooted in a rural community for real-user testing |

**Layout tip:** the standard grid is Problem and Customer Segments on the outer columns; Solution above Key Metrics; UVP in the centre; Unfair Advantage above Channels; Cost Structure and Revenue Streams across the bottom. Build it in Canva or Figma and export a single-page PDF.

## Proposal writing guide

**Ten text pages at most, in the guidebook's section order, with every claim backed by a number or a wireframe.** Format: A4, Times New Roman 12 pt, 1.5 line spacing, PDF. The cover and the wireframe appendix don't count toward the 10 pages.

**Page budget**

| # | Section | Pages | What goes in | Pull from |
| --- | --- | --- | --- | --- |
| 1 | Executive summary | 0.5 | Problem in one number, solution in one sentence, AI in one sentence, impact and business in one sentence each | Overview |
| 2 | Problem background and analysis | 1.5 | Data table, why timing matters (money moves within an hour), personas, interview quotes | Problem and evidence; user test |
| 3 | Solution description | 1.5 | What JanganAsalKlik does, the main user flow, a human-centered design rationale, the competitor table and our gap | Product specs; Competitors |
| 4 | AI implementation | 2 | Architecture diagram, why each layer is AI or not, the AI domains (NLP / LLM text understanding + ML classification), prompt and JSON schema summary, backtest results | AI and system architecture; Validation |
| 5 | UX and low-fidelity wireframe | 1 | The flow explained in text; the screens themselves go in the appendix | Wireframe screens |
| 6 | Data plan | 1 | Data sources table with access status, labelling plan, privacy and UU PDP, how user reports are reviewed | Data sources; Privacy design |
| 7 | Implementation, impact and sustainability | 2 | Tech stack, roadmap, feasibility (what we build in 24 hours), scalability (caching, local layers), impact metrics, business model, consistency with the Lean Canvas | Tech stack; Business model; Lean Canvas |
|  | **Total** | **9.5** | Leaves half a page of slack |  |

**Writing rules**

- Write in Bahasa Indonesia (formal, but plain). Keep product names and AI terms in English where common.
- Lead every section with its point, not background.
- Every number gets a source in a footnote or a reference list. No number from memory.
- Say the honest limits (false positives, LLM limits, mobile coverage) and how we handle them. Judges respect it.
- Use the same words as the Lean Canvas for the problem, UVP and revenue, so the two documents match.
- Figures: architecture diagram, competitor table, backtest results table. Number and caption each one.

**Appendix (doesn't count toward the 10 pages):** all six wireframe screens, each with a one-line caption.

**Owners:** sections 1 and 7 — team leader; 2 — rural member; 3 and 5 — frontend member; 4 and 6 — AI/ML member; final edit — one person only, for a consistent voice.

## Video guide

**A 4:30 video (the limit is 5:00) that opens on a scam moment, walks the wireframe, and shows how the AI works.** Upload it to YouTube as **unlisted**, titled exactly `<Nama Tim> - JanganAsalKlik - Hackvidia 11.0`.

**Script and shot list**

| Time | Section (required by the guidebook) | On screen | Voice-over (Bahasa, draft) |
| --- | --- | --- | --- |
| 0:00–0:25 | Hook | A WhatsApp promo link is tapped; a convincing fake shop page loads | "Satu klik. Satu transfer. Uangnya hilang dalam hitungan menit." |
| 0:25–1:00 | Team and problem context | Team faces + names and roles; data cards (Rp9.1T, 6,491 phishing reports); a short real story (with permission) | Who we are, how big the problem is, why the warning has to come before paying |
| 1:00–1:40 | Solution | Logo, one-line pitch, the 3 verdicts | "JanganAsalKlik: satpam untuk browser kamu." The 3 things it does that others don't |
| 1:40–2:40 | Wireframe walkthrough | Screens 1–6 in Figma, following Ibu Rina's flow, then Dimas's pinjol S&K | Narrate each tap; read out a quoted red flag and a risky clause |
| 2:40–3:40 | How the AI works | The architecture diagram, animated layer by layer; a sample JSON output; the backtest results table | Why local layers first, when the LLM runs, what the backtest showed, privacy |
| 3:40–4:20 | Feasibility and impact | Tech stack logos, roadmap, business model, user-test result | What we build in 24 hours; who pays; how many people it can reach |
| 4:20–4:30 | Close | Logo + tagline "Tahu sebelum tertipu." | One-line close |

**Production tips**

- Record the voice-over first, then cut the visuals to it. Use a quiet room and a phone mic close to the mouth.
- Add Indonesian subtitles; many judges watch muted.
- Use only open-source or public-domain music and icons (the guidebook requires open licences for assets; this is the safe default for the video too).
- Never show a real victim's name, phone number or account number. Blur them in screenshots.
- Check the final length is under 5:00 and the link opens in a private browser window before submitting.

**Owners:** script — team leader; recording and edit — Flutter member; screen recordings — frontend member; victim story — rural member.

## Timeline, roles and submission checklist

**Submit on Sunday 6 Dec in the afternoon, not at 23:59: late or incomplete files are eliminated.**

**Day by day (tick as you go)**

- [ ] **Tue 1 Dec:** lock name and roles; start data collection; download the originality template ([s.hmif.dev/TemplateOrisinalitasHackvidia11.0](https://s.hmif.dev/TemplateOrisinalitasHackvidia11.0)); buy materai
- [ ] **Wed 2 Dec:** re-open and link every source; test the competitors; confirm data-source access; finalize the architecture
- [ ] **Thu 3 Dec:** lo-fi wireframes; backtest; user test; draft proposal sections 1–3
- [ ] **Fri 4 Dec:** proposal sections 4–7; Lean Canvas; business numbers
- [ ] **Sat 5 Dec:** trim to ≤10 pages and export PDF; record and edit the video; originality letter signed by everyone
- [ ] **Sun 6 Dec:** final checklist below; upload the video; submit by afternoon

**Roles**

| Member | Owns |
| --- | --- |
| Web/frontend | Figma wireframes, screen recordings, proposal sections 3 and 5 |
| AI/ML (Python) | L2 and L3 design, backtest, proposal sections 4 and 6 |
| Android/Flutter | Architecture diagram polish, Lean Canvas layout, video edit, mobile roadmap |
| Rural member | Interviews and user test, victim story, proposal section 2 |
| Team leader (one of the above) | Executive summary, section 7, final edit, submission |

**Submission checklist**

- [ ] Lean Canvas: exactly 1 page, all 9 boxes, same wording as the proposal
- [ ] Proposal PDF: A4, Times New Roman 12 pt, 1.5 spacing, ≤10 text pages, all required sections, wireframe appendix
- [ ] Video: ≤5:00, unlisted, title `<Nama Tim> - JanganAsalKlik - Hackvidia 11.0`, link opens in a private window
- [ ] Originality letter: signed by all members; leader signs in ink on materai; file named `<Nama Tim>_SuratOrisinalitas.pdf`
- [ ] Everything uploaded through the official link from the committee

**Questions judges will ask (prepare one-line answers)**

| Question | Our answer |
| --- | --- |
| "Chrome already detects scams." | Only with Enhanced Protection, not Indonesian lists, no S&K reading, no next steps. We complement it |
| "Most Indonesians browse on phones." | Roadmap: an Android share-sheet and WhatsApp link checker on the same backend |
| "What about false positives on small UMKM shops?" | Show the measured false-positive rate; the low-confidence rule gives Hati-hati, never Bahaya |
| "Why do you need an LLM?" | New domains and Bahasa fine print; the backtest shows where it adds value over L1+L2 |
| "Privacy?" | Local layers first, no form data ever sent, opt-in deep analysis, UU PDP |
| "Who pays?" | Banks and e-wallets that lose money on fraud claims; users stay free |

**Final-round rule:** at the final (29–31 Jan), the working product may only be built during the 24-hour session. Ask the committee whether prompts and test data count as prior work.
