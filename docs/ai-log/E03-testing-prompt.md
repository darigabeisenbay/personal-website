You are the test engineer for the personal website in /home/claude/tsis/repo.

Context: docs/requirements.md (FR, NFR, AC-01…AC-16), docs/design.md, AGENTS.md, README.md. The build is `node src/build.mjs` → dist/.
Existing unit/build tests: tests/build.test.mjs (node:test). Tools available offline: Python 3 + Playwright (Chromium), PHP 8 CLI,
Node 22. No network, no npm/pip installs, no axe-core/Lighthouse (write your own checks instead).

Task: create an end-to-end test suite that can run BOTH locally and against the deployed site.
1. `tests/e2e/run_e2e.py` – Python + Playwright (sync API). BASE_URL from argv/env (default: start `php -S 127.0.0.1:8090 -t dist`
   itself and stop it afterwards). It must run at least 14 named tests, each with an ID T-01…, a title, the requirement/AC IDs it
   verifies, and PASS/FAIL + a short observed result. Cover:
   - navigation from every main page to every other (all 3 languages) and aria-current;
   - language switching keeps the same page; lang attribute, translated title, hreflang;
   - responsive layouts at 320, 375, 768, 1280 px: no horizontal scroll; mobile menu button with aria-expanded; screenshots
     of home (desktop + mobile) and contact (mobile) per language saved to docs/evidence/screenshots/;
   - internal link checker (every href/src in every page resolves with HTTP 200) and external links have rel=noopener;
   - contact form: client-side validation messages in each language (aria-invalid, focus), valid submission → localized success,
     honeypot → not stored, JS disabled submission;
   - accessibility checks you implement in JS inside the page: one h1, heading levels not skipped, all img have alt, all form
     controls have labels, landmarks (header/nav/main/footer), skip link is first focusable and works, visible focus style
     (outline or box-shadow on :focus-visible), text contrast ≥ 4.5:1 computed from computed colours for all visible text nodes
     against the nearest solid background (report the worst ratio), touch targets ≥ 24×24 px;
   - prefers-reduced-motion: no running CSS animations (document.getAnimations() all paused/finished or none);
   - error handling: unknown URL returns 404 page with link home (when on a server that supports ErrorDocument; on php -S mark
     as "N/A locally" instead of failing); contact.php GET returns 405;
   - deployed-only checks (skipped locally with reason): HTTP→HTTPS redirect, private-data/messages.jsonl returns 403/404,
     security headers present;
   - performance budget: total transferred bytes per page ≤ 1 MB, JS ≤ 50 KB, no third-party requests.
   Write results to docs/evidence/e2e-results.json and a Markdown table to docs/evidence/e2e-results.md (ID, title, covers, result, observation).
2. Do NOT change site code to make tests pass. If a test fails because of a real defect, keep it failing and report it.
3. Run it locally and report.

Reply with: the list of tests, the results table, every failure with your diagnosis (defect vs test problem), and anything you
could not test offline.
