I wrote the end-to-end suite and ran it locally against dist/ (fresh `node src/build.mjs`). There are 23 tests: 18 pass, 1 fails because of a real defect, 1 is N/A on the local server and 3 are deployed-only and were skipped. One full run takes about 3 minutes and exits with code 1 because of that failure. I did not change any site code and did not run git. I did not touch the PHP server on port 8099.

**Defect (T-11):** with JavaScript turned off, a valid message in KK, RU or EN is stored and the browser is redirected to `/<lang>/contact.html?status=sent#form`, but the visitor sees no confirmation. The status text is only written into the empty `#form-status` box by `site.js` (and `.form-status:empty` is hidden), so every result (sent, invalid, spam, limit, error) is invisible without JS. This breaks FR-11 / FR-10 for no-JS users; AC-06's success message is shown only when JS is on. A possible fix is to render the five status messages into the page and show the right one without JS, e.g. by having contact.php redirect to an anchor and using CSS `:target`, or by generating per-status pages at build time.

**Files**
- `/home/claude/tsis/repo/tests/e2e/run_e2e.py` – the suite. Usage: `python3 tests/e2e/run_e2e.py [BASE_URL]` (or set `BASE_URL`). Options: `--skip-submissions` (no real messages, useful on the live site), `--only T-01,T-14`, `--docroot`.
- `/home/claude/tsis/repo/docs/evidence/e2e-results.json`
- `/home/claude/tsis/repo/docs/evidence/e2e-results.md`
- `/home/claude/tsis/repo/docs/evidence/screenshots/` – 9 full-page screenshots: `home-desktop-{kk,ru,en}.png`, `home-mobile-{kk,ru,en}.png`, `contact-mobile-{kk,ru,en}.png`.

**How it runs**
- With no BASE_URL it starts `php -S 127.0.0.1:8090 -t dist` itself and stops it at the end. Expected texts are taken from `content/*.json`.
- In local mode it copies `dist/private-data/` before the run and puts it back afterwards, so test messages are never left in dist/ and never deployed. I confirmed only `.htaccess` remains after a run.
- It also deletes the rate-limit files before each test submission so the 3-per-10-minutes limit doesn't block the suite.
- On the deployed site a rate-limited submission is reported as "not verified", not as a failure.

**Results**

| ID | Test | Covers | Result | Observation |
|---|---|---|---|---|
| T-01 | Navigation from every main page to every other, aria-current | FR-02, FR-05, AC-11 | PASS | 18 pages: header and footer each link all 6 pages; 90 click-throughs landed correctly with `aria-current="page"` |
| T-02 | Language switch keeps page; lang, title, description, hreflang | FR-03, FR-04, AC-03, AC-04 | PASS | 21 pages: correct lang, title matches content file; hreflang kk/ru/en/x-default on the 18 main pages (the 3 noindex 404 pages have none, by design); 36 switch clicks kept the same page |
| T-03 | No horizontal scroll at 320/375/768/1280 px | NFR-01, AC-11 | PASS | 92 page/width combinations OK. Note: the decorative hero drawing sits 2 px past the left edge on home at 320/375 px and is clipped (not scrollable) |
| T-04 | Mobile menu button, aria-expanded, Escape; no-JS menu | FR-05, AC-10, AC-11 | PASS | Button works in all 3 languages at 375 px; hidden at 1280 px; without JS all 6 links are visible |
| T-05 | Evidence screenshots | NFR-01, AC-11, C-03 | PASS | 9 saved |
| T-06 | Internal links resolve with 200, #fragments exist | FR-02/03/05/14, NFR-07 | PASS | 28 unique URLs, all 200 |
| T-07 | External links safe; CurrencyConverter not linked | FR-07, FR-12, AC-02 | PASS | 12 links, all `target=_blank rel="noopener noreferrer"` with hidden "new tab" text |
| T-08 | Client-side validation in KK/RU/EN | FR-10, AC-04, AC-07 | PASS | Exact localized errors, aria-invalid, aria-describedby, focus on first invalid field, localized summary in `role=status` |
| T-09 | Valid submission with JS → stored + localized success | FR-09, FR-10, AC-06 | PASS | One record stored per language, correct success text |
| T-10 | Honeypot → not stored | FR-09, AC-08 | PASS | `status=spam`, messages.jsonl unchanged |
| T-11 | Submission with JS disabled | FR-11, FR-10, AC-06 | **FAIL** | Stored and `?status=sent`, but `#form-status` is empty in all 3 languages |
| T-12 | One h1, no skipped headings, alt, labels, landmarks | NFR-03, AC-05, AC-10 | PASS | 23 pages, 6 images, 12 form controls |
| T-13 | Skip link first and works; visible focus style | NFR-03, AC-10 | PASS | 498 focus stops, all with a visible outline |
| T-14 | Text contrast ≥ 4.5:1 | NFR-03 | PASS | 1,893 text nodes at 1280 and 375 px; worst 5.77:1 (coral #ff5e7e on #111a3d, 32 px, kk/education) |
| T-15 | Touch targets ≥ 24×24 px | NFR-01, NFR-03 | PASS | 967 targets, smallest side 26.3 px; 6 links inside sentences exempt under WCAG 2.5.8 |
| T-16 | prefers-reduced-motion | FR-13, AC-13 | PASS | No running animations on any page (34 run without the setting), content and drawings fully shown |
| T-17 | 404 pages in KK/RU/EN + root, with home link | FR-14 | PASS | |
| T-18 | Unknown URL → custom 404 page | FR-14 | N/A | N/A locally: php -S shows its own 404 page |
| T-19 | contact.php GET → 405 | FR-09, NFR-05 | PASS | GET/PUT/DELETE → 405 with `Allow: POST`; `?token=1` → 200, no-store |
| T-20 | HTTP → HTTPS redirect | AC-15 | SKIP | deployed-only |
| T-21 | private-data/messages.jsonl etc. → 403/404 | AC-09, NFR-05 | SKIP | deployed-only |
| T-22 | Security headers | NFR-05 | SKIP | deployed-only |
| T-23 | Performance budget, no third-party requests | NFR-06, NFR-04 | PASS | 19 pages, largest /ru/education.html 139 KB uncompressed, JS 6.4 KB, no third-party requests |

**Test problems I fixed along the way (not site defects)**
- **Contrast false failure:** the checker treated the gradient behind the root 404 page's "404" heading as its background. That gradient paints the text itself, so it is now ignored.
- **Language check:** "Алтын белгі" inside the Russian descriptions was wrongly flagged as non-Russian; the check is now looser.
- **Language-switch loop:** after the first switch click the test had already left the original page, so the active-language check now runs before any click.
- **404 pages:** hreflang is not required on them, since they are noindex by design.
- **Focus walk:** it stopped early because header and footer links share the same hrefs; it now counts each element once.
- **No-JS submit:** clicking the button with JS disabled timed out in Playwright's stability check. The no-JS test now submits with the keyboard (focus the button, press Enter), which is still a real native form submission.

**Could not test offline**
- T-18, T-20, T-21 and T-22 need Apache and `.htaccess`. I checked that this code path runs by pointing the suite at php -S on a non-local IP (it fails there, as expected), but it has not run against the real site. Run `python3 tests/e2e/run_e2e.py https://<subdomain>` once deployed.
- Things that only happen on InfinityFree: gzip sizes, its anti-bot JS challenge, and the rate limit.
- The Lighthouse performance score, LCP, CLS and TBT (AC-12).
- Browsers other than Chromium, screen readers, real phones, and the user test (NFR-02, NFR-09).

The contrast check compares text against the nearest solid background as specified, not against the animated background colours behind it. It uses 3:1 for large text, per WCAG; every text node also clears 4.5:1 anyway.

Running `node src/build.mjs` at the start wiped the old `dist/private-data/secret.php`. contact.php recreates it on the next request.
