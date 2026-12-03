I did the E06 independent review as `docs/ai-log/E06-review-prompt.md` asks. Nothing in `/home/claude/tsis/repo` was changed and I did not run git. The build and experiments ran in a copy at `/tmp/review/repo`: `node src/build.mjs` passed, `npm test` passed 20 of 20, and `php -l` found no errors. I served the copy's `dist` with `php -S 127.0.0.1:8097` and used curl and Playwright/Chromium. The helper scripts are in `/tmp/review/scripts/`.

Two problems are confirmed in a browser: after a form tab has been open more than 90 minutes, sending always fails as spam (R-01), and on a phone the "sent" confirmation lands about 1,240 px below the visible screen (R-02).

## Findings

**R-01 · Correctness / form · Medium**
- **Where:** `assets/js/site.js:163-168` together with `php/contact.php:23` and `:83`.
- **Problem:** if the token is older than 90 minutes, the script fetches a new one and calls `form.submit()` right away. The new token is under 3 seconds old (`TOKEN_MIN_AGE`), so `check_token` returns `'bad'` and the server answers `status=spam`. Anyone who leaves the contact tab open for 90 minutes or more can never send a message, and the message they typed is lost.
- **Evidence:** in Playwright I installed a fake clock, filled the form, moved the clock forward 1 h 31 min and submitted. The page went to `/en/contact.html?status=spam#status-spam`. With curl, a token fetched and posted at once also gave `status=spam`; the same token after 4 s gave `sent`.
- **Fix:** fetch a fresh token in the background, for example every 60 minutes or on `visibilitychange`. If a fetch is needed at submit time, wait at least 3.1 s before `form.submit()`.
- **Confidence:** High.

**R-02 · Accessibility / FR-10 · Medium**
- **Where:** `assets/js/site.js:93-100` and `src/pages/contact.mjs:42`.
- **Problem:** with JavaScript on, the script replaces the content of `#form-status` with `textContent` while the page loads. This deletes the `#status-sent` element that the redirect's `#status-…` fragment points to, so the browser does not scroll to it. Focus stays on `<body>`. Text already in a `role="status"` region when the page loads is usually not read by screen readers (WCAG 4.1.3). Sighted mobile users see no confirmation, and screen-reader users probably hear none.
- **Evidence:** at 375 px, `/en/contact.html?status=sent#status-sent` gave `scrollY=0`, the status box top at 1237 px, focus on BODY, and `#status-sent` no longer existed. I did not check with a real screen reader.
- **Fix:** keep the per-status `<p>` elements and toggle them instead of replacing them. Give the status box `tabindex="-1"` and call `focus()` plus `scrollIntoView()` on it, or insert the text after a short delay so it is announced.
- **Confidence:** High for the visibility problem, Medium for screen readers.

**R-03 · Security / DoS · Medium**
- **Where:** `php/contact.php:28`, `:128-131` and `:158-178`.
- **Problem:**
  - Message storage is capped at 1 MB. A maximum-size Cyrillic message takes about 2,300 bytes, so the file holds about 455 messages.
  - The limit of 3 messages per 10 minutes per IP allows 432 a day, so one IP can fill the file in about 25 hours. Anyone with rotating IPs or an IPv6 /64 block (limits apply per full address) can fill it in minutes. After that every real visitor gets "error".
  - Each new IP also creates an `rl-*.json` file that is never deleted. InfinityFree limits the number of files per account; I did not verify that limit.
- **Evidence:** the 455-message figure is computed from a real JSON line. Writing works as shown in R-01.
- **Fix:**
  - Group IPv6 addresses by /64 for the rate limit.
  - Add a site-wide cap (for example N messages per hour).
  - Clean up old `rl-*` files, or keep all counters in one locked file.
  - When the file is full, start a new file (rotate) instead of refusing messages.
- **Confidence:** Medium-High.

**R-04 · Security / NFR-05 · Medium**
- **Where:** `php/contact.php:66-70` and `:237-242`; `README.md:167-168`.
- **Problem:**
  - The token is optional. A POST without `ts` skips both the HMAC check and the 3-second minimum, so a token that is "too fast" is punished but having no token is not.
  - There is no Origin, Referer or `Sec-Fetch-Site` check. Any other website can make its visitors' browsers auto-submit to `/contact.php` with no token. Each visitor's IP then gets one free message, which spreads the spam over many IPs and feeds R-03.
  - NFR-05's "CSRF token on the form" is therefore not really met.
- **Evidence:** a curl POST with no `ts` gave `status=sent`. A POST with `Origin: https://evil.example` was processed normally (it stopped only at the rate limit).
- **Fix:** reject requests where `Sec-Fetch-Site` is `cross-site`, or where Origin/Referer is present and its host is not `HTTP_HOST`. Treat a missing token at least as strictly as a bad one, and update the docs to match.
- **Confidence:** High.

**R-05 · Requirements AC-07 / FR-10 / FR-11 · Medium**
- **Where:** `php/contact.php:117-123` and `:229-234`; `assets/js/site.js:119-122`; `src/pages/contact.mjs:48`.
- **Problem:**
  - When the server rejects input, it only redirects with a generic `status=invalid`. Nothing marks which field was wrong and the typed text is gone.
  - The browser check and the server check also disagree. The page's own check accepts `дарига@почта.рф`, `a@b..c` and `a,b@c.d`, but PHP's `FILTER_VALIDATE_EMAIL` rejects all three.
  - So users with JS on can still lose their message, and with JS off AC-07 ("error … next to the field") is not met.
- **Evidence:** I ran both checks: `true`/`true`/`true` in the browser regex, `false`/`false`/`false` in PHP.
- **Fix:**
  - Make the browser and server checks the same (or let the server accept international addresses).
  - Redirect with field codes, for example `?status=invalid&f=contact`, and show the error next to that field.
  - Keep a draft of the message in sessionStorage in JS.
- **Confidence:** High.

**R-06 · Content truthfulness · Medium**
- **Where:** `content/en.json:116`, `content/ru.json:116`, `content/kk.json:116` (`projects.notPublic`).
- **Problem:** the badge says "Source not public yet" / «Исходный код пока не опубликован» / «әзірге жарияланбаған». The brief and the content inventory describe CurrencyConverter as one of the owner's public GitHub repositories. It is only left unlinked because of the API key. The text is false, and "yet" promises a publication that is not in the brief.
- **Fix:** use neutral wording in all three languages, for example "No repository link" / «Без ссылки на репозиторий» / «Репозиторийге сілтеме жоқ».
- **Confidence:** High.

**R-07 · Privacy text / NFR-04 · Low**
- **Where:** `content/*.json:227` (`contact.privacy[1]`).
- **Problem:** the text says the site uses "no cookies … no third-party services". On InfinityFree's free plan the host's anti-bot JavaScript challenge sets a `__test` cookie, and `requirements.md` R-03 mentions that challenge itself. The hosting company is also a third party that processes visitor data.
- **Evidence:** not verified (no network access).
- **Fix:** reword to "This site sets no cookies of its own and uses no analytics; the hosting provider may set a technical security cookie." Check on the live host.
- **Confidence:** Medium.

**R-08 · Accessibility, label in name (WCAG 2.5.3) · Low**
- **Where:** `src/partials/header.mjs:9`.
- **Problem:** the visible text "KK / RU / EN" is `aria-hidden`, so each link's accessible name is only "Қазақша / Русский / English". A voice-control user who says "click KK" gets no match.
- **Evidence:** seen in the generated `dist/ru/contact.html:26`.
- **Fix:** keep the visible code readable to assistive technology and add the full name as hidden text: `<span>KK</span><span class="visually-hidden"> – Қазақша</span>`.
- **Confidence:** High.

**R-09 · Accessibility, language of parts (WCAG 3.1.2) · Low**
- **Where:** RU content, for example `content/ru.json:49`, `:62` and `:67`; KK content for "big tech".
- **Problem:** Kazakh «Алтын белгі» (with the Kazakh letter і) appears in Russian text without `lang="kk"`; I counted 4 times in `dist/ru/education.html`. English "big tech" appears inside RU and KK sentences without `lang="en"`. The 3.1.2 exception for proper names covers the medal name but not "big tech". The templates cannot mark inline parts, because all text goes through `esc()`.
- **Fix:** support a small inline language markup in the content (for example `{kk:…}` rendered as `<span lang="kk">`), or translate "big tech" («крупные IT-компании» / «ірі IT-компаниялар»).
- **Confidence:** Medium.

**R-10 · Docs vs. content (privacy) · Info**
- **Where:** `docs/brief.md:22`, `AGENTS.md:55`, `assets/img/ent-award*.{jpg,webp}`.
- **Problem:** the brief says the surname appears only inside the LinkedIn/GitHub URLs, and AGENTS.md forbids publishing it anywhere else. The award photo shows the full name "Бейсенбай Дариға" printed on the certificate (I looked at `ent-award-320.jpg`). Only `content-inventory.md:28` mentions this.
- **Fix:** either blur the name, or record the owner's decision in the brief and AGENTS.md so the rules agree.
- **Confidence:** High.

**R-11 · Maintainability / deploy · Low**
- **Where:** `README.md:139-152`, `php/htaccess-root.txt:57-62`, `src/build.mjs:99`.
- **Problem:**
  - Deploy step 1 (`npm test`) rebuilds `dist/` without `SITE_URL`. The deployed pages then have relative hreflang links and no canonical link, and any earlier `SITE_URL` build is overwritten.
  - `site.css` and `site.js` are cached for 7 days but their file names never change, while HTML is `no-cache`. After a redeploy, returning visitors can get new HTML with old CSS/JS.
  - `.webp` and `.png` files are not covered by the caching rule.
- **Fix:**
  - Document `SITE_URL=… npm run build` as the last step before upload, or have the build warn when it is empty.
  - Add a content hash or `?v=` to the asset URLs.
  - Add `webp` to the `FilesMatch` caching rule.
- **Confidence:** High.

**R-12 · Tests and docs accuracy · Low**
- **Where:** `docs/content-inventory.md:35`, `docs/requirements.md:84-85`, `docs/design.md:35`, `tests/`.
- **Problem:**
  - The inventory says EXIF removal is "checked by a test". No test does this (I checked by hand with Pillow: no EXIF in any image).
  - NFR-03 promises an automated accessibility script with 0 violations. The suite has only custom structure checks; there is no axe-type scan.
  - `npm test` never runs `contact.php`; its behaviour is covered only by the Playwright e2e suite, and that suite did not catch R-01 or R-02.
  - `design.md` still says `src/templates.mjs` holds the page layout and one function per page; since the refactor that code lives in `src/partials/` and `src/pages/`.
- **Fix:** add an EXIF test (for example parse the JPEG markers in Node), add axe-core to the e2e suite, add PHP behaviour tests (token age, refetch, missing token, oversize input), and update `design.md`.
- **Confidence:** High.

## Checked and fine
- **Text escaping:** every content value goes through `esc()`, including attribute values. The status texts come from `data-*` attributes and are set with `textContent`. I found no XSS path in the templates or in `site.js`.
- **PHP never echoes input:**
  - The redirect target uses the whitelisted `lang` and fixed status codes, so header injection is not possible.
  - Arrays and invalid UTF-8 are rejected.
  - Length limits are counted in characters.
  - Control characters and C1 characters are rejected (`\r\n` is normalised first).
  - `error_log` only writes fixed messages.
- **PHP tokens and file handling:** the token comparison uses `hash_equals` with strict base64 and `ctype_digit` checks, and future or expired times are rejected. The secret comes from `random_bytes`, is stored as `secret.php` (mode 0600) and never enters the repo. Messages are written as JSON lines with `flock` locks and fixed paths. Non-POST requests get 405.
- **Parallel first requests:** 8 simultaneous first token requests did not break secret creation.
- **`.htaccess`:**
  - HTTP is redirected to HTTPS.
  - `private-data/` is denied twice (its own `Require all denied` plus a rewrite rule in the root file), and dotfiles are denied.
  - The CSP is `'self'` only, with `frame-ancestors 'none'`. The generated pages have no inline scripts and no `style=` attributes.
  - HSTS, nosniff, Referrer-Policy and Permissions-Policy headers are set.
- **Translations:** all three languages have the same keys (the build enforces this). Facts match the brief: KBTU, the major, 3rd year, school No. 40, Altyn Belgi, UNT 133 / JUZ40 / 50,000 ₸, the five subjects, hobbies, volunteering and mentoring, plans. Comparing KK, RU and EN side by side, the only meaning problems are R-06 and R-09.
- **CurrencyConverter:** it is not linked anywhere (a test checks this). WeatherBot, Smart Campus, LinkedIn and GitHub URLs match the brief.
- **Images:** no EXIF in any of them. The alt texts match what the photos show.
- **Accessibility basics:** one `h1` per page, skip link, landmarks, `aria-current`, a labelled honeypot with `tabindex=-1`, the menu button's `aria-expanded` state and Escape key, and `prefers-reduced-motion` turning off all animations and transitions. `site.js` is 6.5 KB.
