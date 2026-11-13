# Multilingual MarketBrain OS — design

Status: agreed with the founder in chat on 13 Nov 2026 ("start from stage 1 and work all through to stage 4").

## Why

Settings has had a Language dropdown that saves a value nothing reads: a user who picks French still gets
English everywhere, which reads as a broken feature. The founder wants the product usable by German, French,
Spanish, Chinese and Italian speakers: both the AI's analyses and the interface itself.

## Decided by the founder

- **Languages:** English (default) plus German, French, Spanish, Chinese, Italian. Portuguese, Arabic and
  Hindi leave the dropdown (no RTL layout work).
- **Translation source:** Claude translates; translations go live as written, with no human review step.
- **First visit:** detect the visitor's preferred language from the *browser* (not IP), and if it is one of
  the five, show a small non-blocking bar offering to switch ("Diese Seite auf Deutsch ansehen?" /
  "Keep English"). The choice is remembered; a language switcher is always available.
- **Public site:** each language has its own address (`/de/pricing`, `/fr/…`), so search engines index
  every language. No silent IP-based redirect.
- **Signed-in users:** the Settings language drives both the interface and the language of AI output.
- **Order:** four stages, each shipped when finished. No deadline.

## Stages

1. **AI output in the chosen language.** The Settings dropdown offers the six languages, stored as a code
   (`en de fr es zh it`; legacy stored names like "Spanish"/"German" still read correctly). Every analysis
   the signed-in user runs comes back in that language. The free public scorer is untouched until stage 3.
2. **The signed-in app.** Every screen, dialog, toast, error, the PDF/CSV export labels, and the 22 emails.
3. **The public site.** Language-prefixed routes, the suggestion bar, a header switcher, `hreflang` +
   `lang` attributes, translated prerendered pages and sitemap; the public scorer answers in the page language.
4. **Documentation hub and legal pages.** Privacy and Terms are translated with a line stating that the
   English version is the legally binding one.

## Constraints

- **Values the app matches on stay English** in AI output, whatever the language: AngleMiner `type` (the 8
  labels) and hook `channel` (Ads/Organic/Funnel), TestLab `label`/`winnerLabel`, Conversion Doctor
  `severity` and `priority`. User-supplied text quoted back (TestLab `text`, Conversion Doctor `original`)
  stays verbatim. The UI translates the *display* of the fixed values in stage 2.
- **The honesty rules hold in every language.** `copy.test` bans prediction claims ("projected winner" etc.);
  it must check the translations too.
- No new paid services; no change to token costs.
- Repo is public: no secrets, no private GTM/study material in translation files.

## Known gaps

- **Chinese PDF export.** `services/pdfReport.ts` uses jsPDF's built-in WinAnsi fonts; CJK text is stripped
  by `sanitizeForPdf`, so a Chinese report exports as an empty PDF (German/French/Spanish/Italian are fine).
  Fixing it means embedding a CJK TrueType font, and full CJK fonts are ~10 MB. To be solved separately
  (subset font served on demand, or a different PDF path for `zh`). TXT/CSV exports are unaffected.
  Headings in Chinese text exports are already recognised (CJK heading rule in `textToBlocks`).

## Builder's calls (Claude), open to the founder's veto

- **i18n mechanism:** a small in-house `t()` with one dictionary per language, English as the typed source
  of keys, non-English dictionaries lazy-loaded. No i18n dependency. A build test fails on any key missing
  from a language.
- **Chinese** means Simplified Chinese (`zh`, `zh-Hans`).
- **Numbers, dates, currency** use the active locale via `Intl`.
- **Brand and product names** (MarketBrain OS, AngleMiner X, TestLab Pro, Conversion Doctor Elite…) are not
  translated.
- **Analyses already saved** stay in the language they were produced in.
