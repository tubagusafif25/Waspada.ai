# JanganAsalKlik — red flags and lookalike-URL detection

**This file is the single source for flags and verdicts.** If another doc disagrees, this one wins. (Decided 28 Dec 2026.)

Weights: 🔴 strong · 🟠 medium · ⚪ weak (shown as extra detail, never changes the verdict)

## Verdict rules
Check from top to bottom and stop at the first match.

| Verdict | Rule |
|---|---|
| **Bahaya** | At least one 🔴 from L1/L2, **or** at least three 🟠 with two or more from L1/L2 |
| **Hati-hati** | Any other 🔴 or 🟠 |
| **Aman** | The domain is on our verified list, all local checks finished, and there is no 🔴 or 🟠 |
| **Belum dikenal** (grey, not a safety verdict) | Everything else: no 🔴 or 🟠, but the site is not on our list or a check failed |

- **L3 (the LLM) can raise a verdict to Hati-hati, never higher on its own, and can never lower one.** The page text is
  written by the site owner, who could plant instructions to the AI in it.
- **The L2 model score counts as one 🟠** when it is above its threshold. It never gives Bahaya alone, because a score
  can't be explained to the user.
- Low confidence is never shown as Aman. An AI flag with low confidence counts as ⚪.
- Belum dikenal text: "Kami belum mengenal situs ini. Tidak ada tanda bahaya yang kami temukan, tapi tetap periksa sebelum
  bayar atau login." If a check failed, say which one.
- Platforms where anyone can publish (free site builders, form and blog hosts) never go on the verified list.

**Sensitive form**, used below, means a form that asks for a password, OTP, PIN, card number or NIK, or a payment step.

## A. Address and domain (L1, fast, no AI)
| # | Flag | Weight | Example |
|---|---|---|---|
| 1 | On the Satgas PASTI illegal list, listed by Safe Browsing, Web Risk or OpenPhish, or a user report that a person has reviewed | 🔴 | — |
| 1b | Blocked by Komdigi (TrustPositif). The list covers many kinds of site and gives no reason, so being on it doesn't prove a scam | 🟠 with a sensitive form, loan form or shop; else ⚪ | — |
| 2 | Lookalike of an official site (see below) | 🔴 lookalike characters, or a sensitive form; else 🟠 | `bcа.co.id`, `shoppe.co.id` |
| 3 | Brand name in a subdomain while the real domain is different | 🔴 | `bca.co.id.verifikasi-akun.xyz` |
| 4 | New domain: < 30 days 🟠; < 7 days with a sensitive form 🔴 | 🟠/🔴 | "dibuat 3 hari lalu" |
| 5 | Short link or multi-hop redirect. *Not in the first version: needs an extra permission* | ⚪ | bit.ly → 3 domains |
| 6 | Cheap TLD (`.xyz`, `.top`, `.click`) | ⚪ | real UMKM also use `.shop` |
| 7 | No HTTPS, or a brand-new certificate | ⚪ | — |

## B. Page content (L2 feature model + L3 LLM)
| # | Flag | Weight |
|---|---|---|
| 8 | Asks for OTP, PIN or card number | 🔴 with flag 2, 3, 4 or 10; else ⚪. A password field alone is never a flag |
| 9 | A sensitive form submits to a different domain | 🔴 with flag 2, 3, 4 or 10; else 🟠. No flag for known payment and login providers |
| 10 | Page presents itself as a known brand (title, main heading or login form), but the domain isn't the brand's | 🔴 with a sensitive form; else 🟠. A brand listed only as a payment or delivery option doesn't count |
| 11 | Tells the user to install an APK | 🔴 with flag 2, 3, 4, 10 or 18; else 🟠 |
| 12 | Payment only by transfer to a personal account | 🟠 |
| 12b | WhatsApp is the only contact | ⚪ (normal for small UMKM shops) |
| 13 | Unrealistic price (≈90%+ discount) | 🟠 |
| 14 | Urgency/threat words: "sisa 2 jam", "akun diblokir", "kamu menang hadiah". A plain sale countdown doesn't count: real shops use them | 🟠 |
| 15 | Unproven claims: "Resmi 100%", "Terdaftar OJK". An OJK claim is 🟠 only together with flag 18, else ⚪, because OJK also supervises companies that aren't on our lender list | 🟠 |
| 16 | Technical tricks: hidden iframes, right-click blocked, cloned page | 🟠 |
| 17 | A shop or lender with no company address, contact or S&K at all | 🟠 |

## C. Licence (L1) and S&K (L3, "Baca S&K")
| # | Flag | Weight |
|---|---|---|
| 18 | Lender not on the OJK list (L1, see the rule below) | 🔴 / 🟠 / none |
| 19 | S&K asks for contact-list or gallery access (check the current POJK before citing) | 🔴, but L3 only, so Hati-hati at most |
| 20 | Unclear fees/interest, or fees can change unilaterally | 🟠 |
| 21 | Data may be shared/sold to "partners" without clear limits | 🟠 |
| 22 | No refund, or the company disclaims all responsibility | ⚪ |

### Flag 18: when a site counts as an unlicensed lender
Talking about loans is not a flag. News, comparison sites, banks and multifinance companies all do it.

1. Is the domain on the verified list? → **no flag**. Loan-comparison sites take applications without being lenders, so a
   genuine one goes on that list once OJK's ITSK list names its operator (Cermati, 1 Jan 2027). Words like "agregator" on the
   page itself don't count, because a scammer can copy them.
2. Does the page itself take loan applications (a form asking for an amount or identity data, or an "Ajukan pinjaman" step
   on the same domain)? If not → **no flag**.
3. Does the **domain** match a licensed lender? → show "Terdaftar OJK", **no flag**.
   Does only the **company name** match? → 🟠 "Nama ini ada di daftar OJK, tapi alamat situsnya belum bisa kami pastikan",
   because scammers copy licensed names.
4. Neither matches → 🔴 "Tidak terdaftar di OJK", with the line "Data OJK per [tanggal]".
5. Downgrade step 4 to 🟠 if no company name can be found on the page, or we last checked for a new OJK list more than
   45 days ago. (Count from our check, not from the list's own date: OJK publishes it weeks late.)

**Investment sites:** no licence flag until a full list of licensed investment firms is loaded. The Satgas PASTI list (flag 1)
still applies.

### Check against the demo sites
| Site | Flags | Verdict |
|---|---|---|
| TokoPromo HP (3 days old, payment form) | 4 🔴, 12 🟠, 13 🟠 | Bahaya |
| Bank Nusantara lookalike with OTP form | 2 🔴, 8 🔴 | Bahaya |
| PinjamKilat (application form, not listed) | 18 🔴 | Bahaya |
| Dapur Bu Sari (12 days old, WhatsApp contact) | 4 🟠, 12b ⚪ | Hati-hati |
| News article about pinjol | none | Belum dikenal, or Aman if verified |
| Unknown shop, 3 years old, has a login form | none | Belum dikenal |

## Lookalike-URL detection (L1, local, < 10 ms)
Tricks to catch:
| Trick | Example | Detection |
|---|---|---|
| Homoglyph | `bcа.co.id` (Cyrillic а) | Decode punycode (`xn--`), map confusables to a "skeleton" (Unicode UTS #39) |
| Digit/letter swaps | `sh0pee`, `kIikbca`, `rn` for `m` | Same mapping: 0→o, 1/I→l, rn→m, vv→w |
| Typosquatting | `shoppe.co.id`, `bcaa.co.id` | Damerau–Levenshtein distance 1–2 to an official domain |
| Brand + extra words | `bca-promo.com` | Brand token present but domain not on the allowlist |
| TLD swap | `tokopedia.co` | Same name, different suffix from the list |

Steps:
1. **Allowlist** JSON bundled in the extension: ~200 most-impersonated Indonesian brands (banks, e-wallets,
   marketplaces, couriers, government, telcos), each with official domains and name tokens.
2. Extract the registrable domain with the Public Suffix List (`bca.co.id.login-aman.xyz` → `login-aman.xyz`).
3. Normalise: punycode → Unicode, confusables → skeleton, strip hyphens.
4. Compare: same skeleton but different string → 🔴 homoglyph; distance 1–2, or a brand token on a non-official
   domain → 🔴 with a sensitive form, else 🟠.
5. Avoid false alarms: official domains/subdomains are allowlisted; short brands (bri, ovo) match only as whole
   tokens and need a page signal (form/logo).

UI card (popup): "Alamat mirip situs resmi" — show the opened address with the odd character highlighted,
the official address under it, and a "Buka situs resmi" button.

Honesty notes: this part is rules (L1), not AI. AI helps on flag #10 (page imitates a brand even when the URL
looks unrelated). Chrome already shows punycode for some mixed-script domains and has "Did you mean…" warnings
for some popular sites; our difference is the Indonesian brand list, Bahasa explanations, and combining it with
page signals. For the backtest, generate typo variants with the open-source tool **dnstwist**.
