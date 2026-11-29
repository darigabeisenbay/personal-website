# End-to-end test results

- Suite: `tests/e2e/run_e2e.py` (Python + Playwright/Chromium)
- Base URL: `http://127.0.0.1:8090` (local (php -S, no .htaccess))
- Run: 2026-11-29T20:57:50+00:00, 42.2 s
- Summary: PASS 6

| ID | Title | Covers | Result | Observation |
|---|---|---|---|---|
| T-08 | Contact form client-side validation in KK/RU/EN: localized messages, aria-invalid, aria-describedby, focus | FR-10, AC-04, AC-07, NFR-03 | **PASS** | KK/RU/EN: empty submit blocked, 3 fields aria-invalid=true with the exact localized error from content/*.json linked via aria-describedby, focus on first invalid field, localized summary in role=status; invalid e-mail blocked; error clears after correction |
| T-09 | Valid submission (JS on) in KK/RU/EN -> stored + localized success message | FR-09, FR-10, AC-06 | **PASS** | KK/RU/EN: redirect to ?status=sent, exact localized success text shown in role=status, exactly one record {time,lang,name,contact,message} stored per language |
| T-10 | Honeypot filled -> rejected (status=spam) and nothing stored | FR-09, AC-08 | **PASS** | KK/RU/EN: honeypot value -> status=spam with localized notice; messages.jsonl unchanged |
| T-11 | Submission with JavaScript disabled (no token) -> stored + localized result visible | FR-11, FR-10, AC-06 | **PASS** | KK/RU/EN without JS: native POST stored the message and the localized success text is visible; kk: status=sent, stored=1, visible='Рахмет! Хабарламаңыз жіберілді'; ru: status=sent, stored=1, visible='Спасибо! Ваше сообщение отправ'; en: status=sent, stored=1, visible='Thank you! Your message has be' |
| T-12 | Accessibility structure on every page: one h1, no skipped heading levels, img alt, labels, landmarks | NFR-03, AC-05, AC-10 | **PASS** | 23 pages: exactly one h1, heading order without skips, 6 images all with non-empty alt, 12 form controls all labelled, header/nav/main/footer on the 21 language pages (root chooser and root 404 are a single main landmark with no content outside it) |
| T-14 | Text contrast >= 4.5:1 (3:1 for large text) for all visible text nodes against the nearest solid background | NFR-03 | **PASS** | 1893 visible text nodes on 23 pages at 1280 and 375 px (mobile menu open) all pass; worst 5.77:1 = '02' (#ff5e7e on #111a3d, 32px, large) on /kk/education.html @1280px |
