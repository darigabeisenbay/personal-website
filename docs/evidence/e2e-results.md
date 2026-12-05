# End-to-end test results

- Suite: `tests/e2e/run_e2e.py` (Python + Playwright/Chromium)
- Base URL: `http://127.0.0.1:8090` (local (php -S, no .htaccess))
- Run: 2026-12-05T16:53:31+00:00, 88.7 s
- Summary: PASS 7

| ID | Title | Covers | Result | Observation |
|---|---|---|---|---|
| T-01 | Navigation: every main page links to every other main page (header + footer), aria-current, click-through | FR-02, FR-05, AC-11 | **PASS** | 18 pages x 6 links in header and footer present; 90 click-throughs landed on the right page with aria-current="page" on the active link |
| T-02 | Language switch keeps the same page; lang attribute, translated title/description, hreflang alternates | FR-03, FR-04, AC-03, AC-04 | **PASS** | 21 pages: correct lang, title = content file, meta description; 18 main pages: hreflang kk/ru/en/x-default (3 noindex 404 pages: none, by design); 36 switch clicks kept the same page and changed lang + navigation language |
| T-03 | Responsive layout at 320/375/768/1280 px: no horizontal scroll, no element outside the viewport | NFR-01, AC-11 | **PASS** | 92 page/width combinations (23 pages x 4 widths): scrollWidth == viewport width, no content element beyond the viewport edge \| note: decorative aria-hidden graphics extend past the edge and are clipped by body overflow-x:hidden (not scrollable): 204 case(s), e.g. 1280px en/index.html: div.marquee-track [70..4649] |
| T-06 | Internal link checker: every href/src on every page resolves with HTTP 200 (fragments exist) | FR-02, FR-03, FR-05, FR-14, NFR-07 | **PASS** | 29 unique internal URLs (pages, CSS, JS, images, favicon) from 23 pages all returned 200; all #fragments exist on the target page |
| T-07 | External links: target=_blank with rel=noopener noreferrer + hidden 'new tab' text | FR-07, FR-12, AC-02, NFR-03 | **PASS** | 15 external links (LinkedIn, GitHub, WeatherBot, Smart Campus) all have target=_blank, rel="noopener noreferrer" and a hidden new-tab notice |
| T-12 | Accessibility structure on every page: one h1, no skipped heading levels, img alt, labels, landmarks | NFR-03, AC-05, AC-10 | **PASS** | 23 pages: exactly one h1, heading order without skips, 6 images all with non-empty alt, 12 form controls all labelled, header/nav/main/footer on the 21 language pages (root chooser and root 404 are a single main landmark with no content outside it) |
| T-14 | Text contrast >= 4.5:1 (3:1 for large text) for all visible text nodes against the nearest solid background | NFR-03 | **PASS** | 1935 visible text nodes on 23 pages at 1280 and 375 px (mobile menu open) all pass; worst 4.6:1 = 'Сәлем, мен Дариғамын' (#9c5a1c on #f4ecdf, 70.1px, large, gradient text) on /kk/index.html @1280px |
