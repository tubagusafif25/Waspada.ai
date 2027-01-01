# JanganAsalKlik — red flags and lookalike-URL detection

**This file is the single source for flags and verdicts.** If another doc disagrees, this one wins. (Decided 28 Dec 2026.)

Weights: 🔴 strong · 🟠 medium · ⚪ weak (shown as extra detail, never changes the verdict)

## Verdict rules
Check from top to bottom and stop at the first match.

| Verdict | Rule |
|---|---|
| **Bahaya** | At least one 🔴 from L1/L2, **or** at least three 🟠 with two or more from L1/L2 |
| **Hati-hati** | Any other 🔴 or 🟠 |
| **Aman** | We recognise the site (see below), all local checks finished, and there is no 🔴 or 🟠 |
| **Belum dikenal** (grey, not a safety verdict) | Everything else: no 🔴 or 🟠, but the site is not on our list or a check failed |

- **L3 (the LLM) can raise a verdict to Hati-hati, never higher on its own, and can never lower one.** The page text is
  written by the site owner, who could plant instructions to the AI in it.
- **The L2 model score counts as one 🟠** when it is above its threshold. It never gives Bahaya alone, because a score
  can't be explained to the user.
- Low confidence is never shown as Aman. An AI flag with low confidence counts as ⚪.
- Belum dikenal text: "Kami belum mengenal situs ini. Tidak ada tanda bahaya yang kami temukan, tapi tetap periksa sebelum
  bayar atau login." If a check failed, say which one.
- Platforms where anyone can publish (site builders, form, blog and file hosts, short links) are never recognised, including
  `docs.google.com` and `sites.google.com`. Their Belum dikenal text is: "Siapa saja bisa membuat halaman di sini. Pastikan
  kamu kenal pembuatnya sebelum bayar, login, atau isi data."

### Which sites we recognise (1 Jan 2027)
Popular or old is never enough: many gambling sites are both.

| Group | How we know | Flags that still count |
|---|---|---|
| Checked by hand | `brands.json`, each opened by a person | 1, 1b, 1c |
| Institutions | `.go.id`, `.mil.id`, `.ac.id`, `.sch.id`, `.desa.id`. PANDI gives these only to real institutions ([policy 9.0](https://pandi.id/public/files/2024/10/kebijakan-pendaftaran-nama-domain-versi-9-0-bilingual-new-1729151599.pdf), 8.3 to 8.11) | Those, plus 9, 12 and 23, because such sites do get hacked |
| Licensed lenders | The domain is on the OJK list | Same |
| Official list | `official.json`, made by `tools/official.ts` | Same |

**A site gets on the official list only if all of these hold:** Wikidata names it as an official website; Chrome's public data
has it among the million most visited; the name matches the address; and it is not on the phishing, Satgas PASTI or Komdigi
list. `data/official-hand.txt` adds sites Wikidata misses, each opened first. Lenders whose licence was withdrawn stay out.

**Sensitive form**, used below, means a form that asks for a password, OTP, PIN, card number or NIK, or a payment step.

## A. Address and domain (L1, fast, no AI)
| # | Flag | Weight | Example |
|---|---|---|---|
| 1 | On the Satgas PASTI illegal list, listed by Safe Browsing, Web Risk or OpenPhish, or a user report that a person has reviewed | 🔴 | — |
| 1c | On the public Phishing.Database list, bundled as hashes. It has mistakes and hacked but honest shops, so alone it isn't proof. Popular and recognised sites are taken out first | 🔴 with a sensitive form, loan form, APK, brand claim or lookalike address; else 🟠 | — |
| 1b | Blocked by Komdigi (TrustPositif). The list covers many kinds of site and gives no reason, so being on it doesn't prove a scam | 🟠 with a sensitive form, loan form or shop; else ⚪ | — |
| 2 | Lookalike of an official site (see below) | 🔴 lookalike characters, or a sensitive form; else 🟠 | `bcа.co.id`, `shoppe.co.id` |
| 3 | Brand name in a subdomain while the real domain is different | 🔴 | `bca.co.id.verifikasi-akun.xyz` |
| 3b | Bait in the address: "dana kaget", "klaim hadiah", fake WhatsApp groups, "aktifkan paylater", free game items. Repeated letters and digits used as letters are undone first | 🟠 | `klaiim-h4diah.duckdns.org` |
| 4 | New domain: < 30 days 🟠; < 7 days with a sensitive form 🔴 | 🟠/🔴 | "dibuat 3 hari lalu" |
| 5 | Short link or multi-hop redirect. *Not in the first version: needs an extra permission* | ⚪ | bit.ly → 3 domains |
| 6 | Cheap TLD (`.xyz`, `.top`, `.click`) | ⚪ | real UMKM also use `.shop` |
| 7 | No HTTPS, or a brand-new certificate | ⚪ | — |

## B. Page content (L2 feature model + L3 LLM)
| # | Flag | Weight |
|---|---|---|
| 8 | Asks for OTP, PIN or card number | 🔴 with flag 2, 3, 3b, 4 or 10; else ⚪. A password field alone is never a flag |
| 9 | A sensitive form submits to a different domain | 🔴 with flag 2, 3, 3b, 4 or 10; else 🟠. No flag for known payment and login providers |
| 10 | Page presents itself as a known brand (title, main heading or login form), but the domain isn't the brand's | 🔴 with a sensitive form; else 🟠. A brand listed only as a payment or delivery option doesn't count |
| 11 | Tells the user to install an APK | 🔴 with flag 2, 3, 3b, 4, 10 or 18; else 🟠 |
| 12 | Payment only by transfer to a personal account | 🟠 |
| 12b | WhatsApp is the only contact | ⚪ (normal for small UMKM shops) |
| 13 | Unrealistic price (≈90%+ discount) | 🟠 |
| 14 | Urgency/threat words: "sisa 2 jam", "akun diblokir", "kamu menang hadiah". A plain sale countdown doesn't count: real shops use them | 🟠 |
| 15 | Unproven claims: "Resmi 100%", "Terdaftar OJK". An OJK claim is 🟠 only together with flag 18, else ⚪, because OJK also supervises companies that aren't on our lender list | 🟠 |
| 16 | Technical tricks: hidden iframes, right-click blocked, cloned page | 🟠 |
| 17 | A shop or lender with no company address, contact or S&K at all | 🟠 |
| 23 | Online gambling: three different gambling terms with one in the title, or a gambling word in the address (`togel`, `slot88`, `…4d`). News about gambling doesn't count | 🟠 |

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
| Typosquatting | `shoppe.co.id`, `bcaa.co.id` | Damerau–Levenshtein distance 1 to an official domain. Two was wrong too often: `peradaban.id` became "pegadaian" |
| Brand + extra words | `bca-promo.com` | Brand token present but domain not on the allowlist |
| Brand in front of the real domain | `login.dana.akun-x.my.id` | Brand as a whole word, next to a word such as login, klaim or resmi |
| TLD swap | `tokopedia.co` | Same name, different suffix from the list |

Steps:
1. **Allowlist** JSON bundled in the extension: ~200 most-impersonated Indonesian brands (banks, e-wallets,
   marketplaces, couriers, government, telcos), each with official domains and name tokens.
2. Extract the registrable domain with the Public Suffix List (`bca.co.id.login-aman.xyz` → `login-aman.xyz`).
3. Normalise: punycode → Unicode, confusables → skeleton, strip hyphens.
4. Compare: same skeleton but different string → 🔴 homoglyph; distance 1, or a brand token on a non-official
   domain → 🔴 with a sensitive form, else 🟠.
5. Avoid false alarms: official domains/subdomains are allowlisted; short brands (bri, ovo) match only as whole
   tokens and need a page signal (form/logo).

UI card (popup): "Alamat mirip situs resmi" — show the opened address with the odd character highlighted,
the official address under it, and a "Buka situs resmi" button.

### Measured on 1 Jan 2027 (`node tests/address-rules.ts`)
Address only, without the phishing list. The bait words were chosen from this same list, so new scams will be caught less often.

| Set | Flagged before | Flagged now |
|---|---|---|
| Phishing.Database, `.id` addresses (5,421) | 37 | 1,037 |
| Phishing.Database, Indonesian words (8,503) | 454 | 4,938 |
| Popular sites we don't recognise (about 134,000 sampled) | 111 | 60 |

Recognised among the 12,005 `.id` addresses in Chrome's top million: 398 before, 6,565 now.

Honesty notes: this part is rules (L1), not AI. AI helps on flag #10 (page imitates a brand even when the URL
looks unrelated). Chrome already shows punycode for some mixed-script domains and has "Did you mean…" warnings
for some popular sites; our difference is the Indonesian brand list, Bahasa explanations, and combining it with
page signals. For the backtest, generate typo variants with the open-source tool **dnstwist**.
