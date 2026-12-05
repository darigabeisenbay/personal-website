**Hosting:** InfinityFree free plan, account `if0_43606586`, free subdomain **https://dariga-portfolio.infinityfree.io** (HTTPS certificate provided by InfinityFree for its subdomains). Nothing was bought.

**Steps that were performed (5 Dec 2026):**
1. Release build with absolute canonical/hreflang links: `SITE_URL=https://dariga-portfolio.infinityfree.io node src/build.mjs` (23 pages, assets with `?v=<hash>`).
2. `dist/` packed as `site.zip` (without dotfiles) and uploaded with the InfinityFree File Manager → *Upload & Unzip* into `/htdocs`.
3. `htdocs/.htaccess` (HTTPS redirect, CSP and security headers, custom 404, cache rules, dotfile and private-data denial) and `htdocs/private-data/.htaccess` (`Require all denied`) created in the File Manager editor with the content of `php/htaccess-root.txt` and `php/htaccess-private.txt`.
4. Live checks L-01 … L-12 run in Chrome against the public URL (below); one real test message was sent and found in `private-data/messages.jsonl`.
5. Owner change the same evening (CurrencyConverter linked, "This website" card and the Plans "Right now" list removed): rebuilt, the 6 changed pages uploaded as a zip with *Upload & Unzip*, checked live in all three languages (3 project cards, CurrencyConverter link present, no list on Plans).

**Problems met and how they were solved:** the new account's File Manager showed "FTP login failed" for about two days while InfinityFree had a control-panel incident; it started to work after the owner logged in again and the control panel's one-time e-mail-permission question was answered (owner chose *I Approve*). The browser had cached InfinityFree's placeholder page for `/` from before the upload – a reload shows the language chooser (the server returns the site, checked with a no-cache request). Automated Playwright tests from the build environment cannot reach the live host (no network access there and InfinityFree's anti-bot JavaScript check), so the live checks were run in a real Chrome instead.

| ID | Live check | Covers | Result | Observation |
|---|---|---|---|---|
| L-01 | All 23 pages load over HTTPS with correct `lang` and title | FR-02, FR-04, AC-03 | **PASS** | 23/23 HTTP 200, 0 wrong `lang` |
| L-02 | Language switch → same page | FR-03, AC-03 | **PASS** | 0 wrong links on 18 pages |
| L-03 | Internal links and assets | FR-02, FR-05 | **PASS** | 29/29 HTTP 200 |
| L-04 | HTTP → HTTPS | AC-15 | **PASS** | redirect to the same path over HTTPS |
| L-05 | Private data not reachable | AC-09 | **PASS** | messages.jsonl, secret.php → 403 |
| L-06 | Security headers | NFR-05 | **PASS** | CSP, HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy |
| L-07 | Localized 404 | FR-14 | **PASS** | /en/… → English 404, /kk/… → Kazakh 404, other → neutral 404 |
| L-08 | contact.php GET / token | FR-09 | **PASS** | 405; token JSON with no-store |
| L-09 | Kazakh validation messages | FR-10, AC-07 | **PASS** | 3 field errors, focus on first field |
| L-10 | Real message via the form | AC-06 | **PASS** | Kazakh confirmation, stored in private-data |
| L-11 | No third-party requests | NFR-04 | **PASS** | only the site's own origin |
| L-12 | Load performance (home, Chrome) | NFR-06, AC-12 | **PASS** | LCP 716 ms, CLS 0, 6 requests, JS 4.2 KB |

<figure><img src='{{REPO}}/docs/evidence/live/live-home-ru.jpg'><figcaption>Figure 10 – Live site, Russian home page (https://dariga-portfolio.infinityfree.io/ru/index.html).</figcaption></figure>

<figure><img src='{{REPO}}/docs/evidence/live/live-contact-kk-sent.jpg'><figcaption>Figure 11 – Live contact form in Kazakh after sending a real test message: localized confirmation, focused and in view.</figcaption></figure>

<figure><img src='{{REPO}}/docs/evidence/live/live-projects-en.jpg'><figcaption>Figure 12 – Live Projects page in English after the owner's change of 5 Dec (three projects, all linked to GitHub).</figcaption></figure>
