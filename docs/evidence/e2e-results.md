# End-to-end test results

- Suite: `tests/e2e/run_e2e.py` (Python + Playwright/Chromium)
- Base URL: `http://127.0.0.1:8090` (local (php -S, no .htaccess))
- Run: 2026-12-03T18:49:24+00:00, 30.8 s
- Summary: PASS 3

| ID | Title | Covers | Result | Observation |
|---|---|---|---|---|
| T-03 | Responsive layout at 320/375/768/1280 px: no horizontal scroll, no element outside the viewport | NFR-01, AC-11 | **PASS** | 92 page/width combinations (23 pages x 4 widths): scrollWidth == viewport width, no content element beyond the viewport edge \| note: decorative aria-hidden graphics extend past the edge and are clipped by body overflow-x:hidden (not scrollable): 204 case(s), e.g. 1280px en/index.html: div.marquee-track [70..4649] |
| T-14 | Text contrast >= 4.5:1 (3:1 for large text) for all visible text nodes against the nearest solid background | NFR-03 | **PASS** | 2001 visible text nodes on 23 pages at 1280 and 375 px (mobile menu open) all pass; worst 4.6:1 = 'Сәлем, мен Дариғамын' (#9c5a1c on #f4ecdf, 70.1px, large, gradient text) on /kk/index.html @1280px |
| T-16 | prefers-reduced-motion: reduce -> no running animations, drawings and content fully visible | FR-13, AC-13, NFR-03 | **PASS** | 23 pages with reduced motion: document.getAnimations() has no running/pending animation (also after scroll + pointer move), all .reveal blocks opaque, all line drawings complete (control: 43 animations run on /en/index.html without the setting) |
