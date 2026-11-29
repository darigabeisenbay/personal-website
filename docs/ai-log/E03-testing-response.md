I wrote the end-to-end suite and ran it locally against dist/ (fresh `node src/build.mjs`). There are 23 tests: 18 pass, 1 fails because of a real defect, 1 is N/A on the local server and 3 are deployed-only and were skipped. One full run takes about 3 minutes and exits with code 1 because of that failure. I did not change any site code and did not run git. I did not touch the PHP server on port 8099.

**Defect (T-11):** with JavaScript turned off, a valid message in KK, RU or EN is stored and the browser is redirected to `/<lang>/contact.html?status=sent#form`, but the visitor sees no confirmation. The status text is only written into the empty `#form-status` box by `site.js` (and `.form-status:empty` is hidden), so every result (sent, invalid, spam, limit, error) is invisible without JS. This breaks FR-11 / FR-10 for no-JS users; AC-06's success message is shown only when JS is on. A possible fix is to render the five status messages into the page and show the right one without JS, e.g. by having contact.php redirect to an anchor and using CSS `:target`, or by generating per-status pages at build time.

**Files**
- `tests/e2e/run_e2e.py` – the suite. Usage: `python3 tests/e2e/run_e2e.py [BASE_URL]` (or set `BASE_URL`). Options: `--skip-submissions`, `--only T-01,T-14`, `--docroot`.
- `docs/evidence/e2e-results.json`, `docs/evidence/e2e-results.md`
- `docs/evidence/screenshots/` – 9 full-page screenshots.

**How it runs**
- With no BASE_URL it starts `php -S 127.0.0.1:8090 -t dist` itself and stops it at the end. Expected texts are taken from `content/*.json`.
- In local mode it copies `dist/private-data/` before the run and puts it back afterwards, so test messages are never left in dist/ and never deployed.
- It deletes the rate-limit files before each test submission so the 3-per-10-minutes limit doesn't block the suite.
- On the deployed site a rate-limited submission is reported as "not verified", not as a failure.

**Results** (see docs/evidence/e2e-results.md): T-01…T-10 PASS, T-11 FAIL, T-12…T-17 PASS, T-18 N/A locally, T-19 PASS, T-20…T-22 SKIP (deployed-only), T-23 PASS.
Notable observations: T-03 the decorative hero drawing sits 2 px past the left edge on home at 320/375 px (clipped, not scrollable); T-14 worst contrast 5.77:1; T-15 smallest target 26.3 px; T-23 largest page 139 KB, JS 6.4 KB, no third-party requests.

**Test problems I fixed along the way (not site defects)**
- Contrast false failure on the gradient-filled "404" heading (gradient paints the text) – ignored.
- "Алтын белгі" inside Russian text wrongly flagged as non-Russian – check loosened.
- Language-switch loop checked the active language after leaving the page – reordered.
- hreflang not required on noindex 404 pages.
- Focus walk stopped early because header and footer links share hrefs – now counts elements.
- No-JS submit click timed out in Playwright's stability check – now submits with keyboard (still a native submission).

**Could not test offline**
- T-18, T-20, T-21, T-22 need Apache/.htaccess – run `python3 tests/e2e/run_e2e.py https://<subdomain>` once deployed.
- InfinityFree-only behaviour: gzip sizes, anti-bot JS challenge, rate limit.
- Lighthouse score, LCP, CLS, TBT (AC-12).
- Browsers other than Chromium, screen readers, real phones, the user test (NFR-02, NFR-09).

Running `node src/build.mjs` at the start wiped the old `dist/private-data/secret.php`; contact.php recreates it on the next request.
