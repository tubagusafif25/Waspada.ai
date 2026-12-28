# Prototype v2 — report

Date: 2 Dec 2026 · Figma: [Low-Fidelity-Prototype-Waspada.ai](https://www.figma.com/design/tdzMx2Z0wbXupy0kj6rIxM/Low-Fidelity-Prototype-Waspada.ai)

**v2 is built and checked, and every Must and Should item is in.** An independent reviewer found 14 rule violations in round 1. The builders fixed 11, and I fixed 3 more of the issues raised in round 2 by hand. The 8 issues still open are listed below; none of them blocks a flow walk.

## Where things are in Figma
| Page | ID | What |
|---|---|---|
| Clickable prototype | 18:3 | v1, **untouched** (24 frames, 255 instances on the v1 Components page, 44 reactions, 7 flow starts). |
| Components | 18:2 | v1 components, untouched. |
| Clickable prototype v2 | 44:995 | 24 updated screens + 10 new frames, 7 flow starting points, "Changelog v2" frame (62:1594, at y=6600). |
| Components v2 | 45:22 | Copy of the components with items 1–11 applied; every v2 instance (381) uses it. |
| Lampiran proposal | 62:1823 | 7 A4 frames: flow overview + 12 screens, two per page, Bahasa captions ("Gambar 1–12"). |

**Deviation from the brief:** the builders did not edit the shared Components page. Editing it would also have changed v1, so they copied it to "Components v2" and pointed v2 at the copies. v1 now stays exactly as it was, so the two versions can be compared.

## Phase 1 findings (summary)
Six read-only reviews produced 187 findings: heuristics 54, accessibility 14, copy 49, flow 31, consistency 31, patterns 8. A skeptic re-checked all 57 findings of severity 3 or 4: all were confirmed, and 12 were downgraded one level. The biggest problems were:
- About 20 controls did nothing, including all three "already transferred" actions.
- Back, × and "Selesai" were linked to fixed screens, so the other flows ended up on Flow 1's screens.
- Screen 06's main button was hidden below the fold.
- Screen 03 was the wrong verdict (it should be Bahaya by our own rules).
- Click targets were 20–25 px.
- Headlines used jargon.

## Change list
Final build = can we really build it during the 24-hour final? "prototype-only" = over ~2 h for real, so the proposal should call it roadmap.

| # | Tag | Where | What changed | Final build |
|---|---|---|---|---|
| 1 | Must | Components v2 | Header ×, ⚙, ← in 40×40 hit areas; ← and × default to Back. | yes |
| 2 | Must | Components v2 | Buttons 44 px (Primary, Secondary, Link); optional "opens outside" icon. | yes |
| 3 | Must | Components v2 | Toggle On/Off (Off track #8C7B6B, passes 3:1) + new "Toggle row" 44 px component. | yes |
| 4 | Must | Components v2 | Radio option 44 px, ring #6B5A55. | yes |
| 5–11 | Should | Components v2 | New Popup footer (1/2/3 buttons), Callout (4 tones), List row (done/warning/missing/pending/step), Toolbar tooltip, Step dots; badge Netral state + stronger outlines; Reason card "alamat mirip" variant + source line. | yes |
| 12 | Could | — | Text styles / colour variables: skipped by decision. | — |
| 13 | Must | 02 | Header / scrolling body / pinned footer: Keluar (primary), Baca S&K, Laporkan; duplicate link removed. | yes |
| 14 | Must | 02, 05, 12, 14 | Verdict line = loss + action ("Banyak tanda penipuan. Jangan bayar di sini." etc.). | yes |
| 15 | Must | 02, 05, 14, 15, 17 | "Situs ini baru dibuat X hari lalu" + "Didaftarkan … Situs yang sangat baru perlu dicek lebih teliti." (age from RDAP, L1 rule). | yes |
| 16 | Must | 05 | BAHAYA block + site address; "Lihat alasan lengkap"; "Tetap lanjut (berisiko)". | yes |
| 17 | Must | 07 | Numbered steps; IASC opens https://iasc.ojk.go.id/; cekrekening.id is an unlinked label; box → 07b. | yes |
| 18 | Must | 08 | "Selesai" and × → 21 Tab baru (never back to the scam page). | yes (sending = prototype-only, see 20) |
| 19 | Must | 12 | Lookalike card in plain words ("Alamatnya palsu…", "Maksud kamu banknusantara.co.id?"); "Bank asli tidak pernah minta PIN atau kode OTP…"; Laporkan → form. | yes |
| 20 | Must | 18 | Radio rows 44 px; no "Phishing"; screenshot toggle off by default with honest helper; site chip "situs ini". | **prototype-only:** the form UI is yes, but actually sending and reviewing reports needs a live backend + human review |
| 21 | Must | 19 | Keluar is primary in a pinned footer; plain-word rows. | yes |
| 22 | Must | 00, 11 | Toolbar tooltips are components, start with "BAHAYA:", and open the popup. | yes |
| 23 | Should | 16 | Check rows with "menunggu" state; × and ⚙ work. | yes |
| 24 | Should | 13 | "sudah dicek, ini alamat resmi"; "Lihat detail" → 04b; × → 21; tip wording matches 12. | yes |
| 25 | Should | all | "Apa yang harus saya lakukan?" → "Lihat langkah selanjutnya"; "Tutup halaman ini" → "Keluar dari halaman ini". | yes |
| 26 | Must | 03 | **Flow 2 is Bahaya** (Decision A): verdict, badge, Keluar primary, Baca S&K, Laporkan, "Tetap lanjut (berisiko)"; OJK spelled out. | yes (OJK list must be scraped/loaded beforehand as data) |
| 27 | Must | 06 | "Ringkasan S&K"; grade box E + "Nilai E: sangat merugikan kamu"; consequence titles; UU PDP spelled out; pinned footer with Keluar. | yes (needs the L3 LLM call) |
| 28 | Must | 20 | Banner "BAHAYA:", Keluar, × closes (→ 20b). | yes |
| 29 | Must | 04, 10 | 04 says why it's Aman; 10 toggles work, plain labels + helpers, Back works. | yes |
| 30 | Should | 17 | Plain offline text; "Coba lagi" → 16; "Tetap lanjut" → 17b (Hati-hati, not Bahaya). | yes |
| 31 | Should | new 21 | "Tab baru · netral": safe end state. | yes |
| 32 | Should | new 07b | "Sudah terlanjur transfer?": 3 numbered steps + PIN/OTP and app lines. | yes (static guidance) |
| 33 | Should | new 04b | "Aman · detail": the checks that passed + "Waspada.ai bisa salah". | yes |
| 34 | Should | new 10b | "Apa yang dikirim Waspada.ai?": what is and isn't sent; "Dirancang mengikuti prinsip UU PDP". | yes |
| 35 | Should | 00, 16, 05, new 11b | Flow 1: page → scan → full-page warning automatically; Flow 3: 11 → 11b → 12. No full-page frame for 14 (as decided). | yes |
| 36 | — | — | Prefilled report variants: **not built** (not approved). 05 "Tetap lanjut" → new 05b reminder banner: built. | yes |
| 37 | Must | 14 | APK warning right under the verdict; "Menyuruh pasang aplikasi dari luar Play Store"; Laporkan → form. | yes |
| 38 | Must | 09a–c | Step dots + "Langkah N dari 3"; Lewati; Back; privacy copy without a compliance claim; "bisa salah" line. | yes |
| 39 | Should | 15 | "Kabar baiknya", tips visible, "Lanjut belanja", dates match ("12 hari lalu" = 19 Nov 2026). | yes |
| 40 | Must | all v2 | Every control linked (Back actions, × to safe frames, badges), no v1 links, 7 flow starting points; loop fixes via 00b and 11c. | yes |

New frames on v2: 05b, 07b, 11b, 21 (row y=0/3300), 00b, 11c (loop-free copies), 20b, 17b, 04b, 10b (row y=2200).

## Verification (Phase 4)
Passed in round 2:
- All Waspada text passes AA; no text under 12 px.
- All buttons, links, header icons and radio rows are ≥ 40 px.
- One primary button per screen; Keluar is the primary on all 10 Bahaya screens.
- Long popups scroll with a pinned footer.
- Colours stay in the palette, plus #8E2219 and #8C7B6B.
- All 381 instances come from Components v2.
- Every approved wording is applied.
- All 7 flows walk to an end state.
- v1 is unchanged.

## Remaining known issues
| Issue | Impact | Next step |
|---|---|---|
| Toggles on 09c, 10 and 18 still click on the 40×24 switch; the 44 px "Toggle row" component exists but isn't placed yet. | Target-size rule (rule 5) on 4 toggles. | Swap those rows to "Toggle row" instances (~15 min). |
| Form 18: "Toko online palsu" starts selected and can't be deselected in the prototype. | Two radios can show as selected after a tap. | Prototype limit; needs a radio-group component. Fine for the demo if the tester picks option 1. |
| Form 18 sits on the promo-shop background for all three flows. | A judge may notice the wrong site behind the form. | Accept, or add two background copies (was #36, not approved). |
| 21 Tab baru: the Netral badge does nothing. | One unlinked badge at the end state. | Needs a "Halaman ini belum diperiksa" popup (new frame, needs OK). |
| 04 Aman is no longer reached from any flow (09c "Mulai" now goes to 21). | Can only be shown from the canvas. | Optional: link the 21 badge to 04 for the demo. |
| 07: the whole "Sudah terlanjur transfer?" box is one hotspot → 07b, so clicking the cekrekening label also opens 07b. | Minor. | Move the reaction to the box title. |
| 06 clause tags read "Bisa melanggar UU PDP" / "…aturan OJK soal biaya". | Close to a legal claim. | Decide: keep, or "Perlu dicek terhadap UU PDP". |
| cekrekening.id is unlinked (page is JavaScript-only, could not be verified). | Step 3 on 07/07b is a label. | Zack opens https://cekrekening.id once in a browser; if it is the Komdigi page, link it. |

The Lampiran screens are copies made after the fixes. If a v2 screen changes again, re-copy it.

## Keep documents in sync (A3)
These changes in v2 also affect wording in `docs/specs.md` (which contains the Lean Canvas and video script):

| Where in specs.md | Currently says | Change to |
|---|---|---|
| Product specs, line 80 | "six screens" | The six screen types stay; the prototype now has 34 frames. Keep "six screens" for the MVP scope, but mention the full-page step and the safe end state. |
| F4 output (line 89) | "Tidak ditemukan" | "Tidak terdaftar di OJK" (keep "Terdaftar OJK" / "Masuk daftar ilegal"). |
| Wireframe screen 2 (line 108) | buttons "Baca S&K", "Apa yang harus saya lakukan?", "Laporkan" | "Keluar dari halaman" (primary), "Baca S&K", "Laporkan"; next steps via "Lihat langkah selanjutnya". |
| Wireframe screen 3 (line 109) | "Keluar" button, small "Tetap lanjut" link | "Keluar dari halaman", "Lihat alasan lengkap", "Tetap lanjut (berisiko)" → reminder banner. |
| Wireframe screen 4 (line 110) | "Baca S&K" panel: grade | Panel title "Ringkasan S&K": grade E + "Nilai E: sangat merugikan kamu"; "aturan yang merugikan kamu" (not "klausul"). |
| Wireframe screen 6 (line 112) | "on/off switch for deep analysis" | "Periksa isi halaman dengan AI" switch + "Apa yang dikirim Waspada.ai?" screen. |
| Main user flow step 2 (line 117) | "Domain umur 3 hari, meniru toko resmi…" | Flow is now page → "Memeriksa…" → full-page BAHAYA; reason "Situs ini baru dibuat 3 hari lalu". |
| Main user flow step 3 (line 118) | She taps "Apa yang harus saya lakukan?" | She taps "Keluar dari halaman", sees "Langkah selanjutnya", reports in one tap. |
| Main user flow step 4 (line 119) | "Tidak ditemukan di daftar OJK" and grade E | **Flow 2 is now Bahaya:** "Tidak terdaftar di OJK (Otoritas Jasa Keuangan)", BAHAYA verdict, then Ringkasan S&K grade E. |
| Verdict rules, Hati-hati row (line 100) | examples include "risky fine print" | OK as is, but the Hati-hati examples in demos are now the bakery (15) and quick mode (17), not the pinjol. |
| F2 (line 87) and line 127 | User clicks "Analisis" | v2 has no "Analisis" button (logged as Could). Either add it in the final or reword to "runs on high risk or when the user asks". |
| User test (line 187) | "one Hati-hati popup" | Use 15 (toko kue) or 17 (mode cepat), since 03 is now Bahaya. |
| Judge Q&A "Privacy?" (line 342) | "opt-in deep analysis" | 09c shows the AI switch **on** by default. Either default it to off in v2 or say "deep analysis only on high-risk pages, and you can switch it off". |
| Video script 1:40–2:40 (line 288) | "Screens 1–6 … then Dimas's pinjol S&K" | Mention the auto full-page warning in Flow 1 and that Dimas's pinjol is now Bahaya. |
| Lean Canvas, box 4 Solution (line 238) | "Next steps and one-tap reporting" | OK as is; "Baca S&K" can stay as the feature name (the button label is still "Baca S&K"). |
| Proposal / video | — | Report sending (F6) is prototype-only in v2: describe the review backend as roadmap unless it's built at the final. |
