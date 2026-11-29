I reproduced the T-11 failure and fixed it. `npm test` (20/20), `php -l php/contact.php` (no syntax errors) and `python3 tests/e2e/run_e2e.py --only T-08,T-09,T-10,T-11,T-12,T-14` (6/6) all pass now. No tests were changed and git was not run.

**Reproduction:** after `node src/build.mjs`, `run_e2e.py --only T-11` failed for kk, ru and en. Each message was stored and the redirect had `?status=sent`, but `#form-status` text was `''`.

**Root cause:** The contact pages are static HTML, so the server returns the same bytes no matter what `?status=` says. Only `site.js` read the query string and wrote the message into `#form-status`, which was otherwise empty. With JavaScript off nothing filled the box, and the `.form-status:empty { display: none }` rule hid it. Without JavaScript the URL fragment is the only part of the URL the page can react to (through CSS `:target`), and the fragment was always the fixed `#form`.

**Fix:** pre-render all five messages and let the fragment pick one.
- `php/contact.php`, `redirect_status()`: the redirect now ends in `#status-<code>` instead of `#form`:
  `header('Location: /' . $lang . '/contact.html?status=' . $status . '#status-' . $status, true, 303);`
  `?status=` stays, so `site.js` keeps working. `$status` is always one of our fixed codes, never user input. I updated the doc comment too.
- `src/templates.mjs`, `contact()`: `#form-status` (still `role="status" aria-live="polite"`, `data-status-*` attributes unchanged) now contains one `<p class="form-status-msg is-success|is-error" id="status-<key>">` per entry of `t.status`. The texts still come only from `content/*.json` and go through `esc()`.
- `assets/css/site.css`, after the `.form-status.is-error` rule:
  - `.form-status-msg:not(:target) { display: none; }` hides every message except the one the fragment names.
  - `.form-status:has(> .form-status-msg):not(:has(> .form-status-msg:target)) { display: none; }` hides the box when no message is targeted.
  - Two `:has(... :target)` rules give the box the success or error colours.
  - `scroll-margin-top: 8rem` on the messages keeps the form heading in view when the page scrolls to the fragment.
- `assets/js/site.js` is unchanged. With JS on it still sets `status.textContent`, which replaces the five fallback paragraphs with one message in the live region, so it is still announced.

**Test results:** `npm test` 20/20; T-08, T-09, T-10, T-12, T-14 pass (lowest contrast 5.77:1); T-11 passes in all three languages, e.g. `kk: status=sent, stored=1, visible='Рахмет! Хабарламаңыз жіберілді…'`. A separate Playwright check (port 8097, stopped) covered JS off and on: plain `contact.html` keeps the box hidden; `?status=limit#status-limit` shows exactly one localized error message.

**Side effects:** redirect URLs now end in `#status-<code>`; `docs/diagrams/sequence-contact.mmd` still shows `#form` (not edited – docs/ off-limits). With JS off the page scrolls to the message. No-JS version needs CSS `:has()` (current Chromium, Safari, Firefox); without it the targeted message shows in neutral colour. If CSS doesn't load, all five messages appear as plain text. Contact pages ~0.5 KB bigger. `docs/evidence/e2e-results.*` not regenerated.

Files changed: php/contact.php, src/templates.mjs, assets/css/site.css, dist/ (rebuilt).
