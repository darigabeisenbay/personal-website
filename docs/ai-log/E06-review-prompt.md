You are an independent code reviewer. STRICTLY READ-ONLY: do not create, edit or delete any file in /home/claude/tsis/repo,
do not run git, no network, no installs. You may read files, run `node src/build.mjs` into a COPY of the repo under /tmp/review/,
run `npm test`, `php -l`, `php -S` on a port other than 8099, curl and small Node/PHP/Python experiments under /tmp.

Repository: /home/claude/tsis/repo – a static 3-language (KK/RU/EN) personal website + one PHP endpoint, to be hosted on
InfinityFree (Apache, PHP 8, .htaccess, no mail()). Read first: AGENTS.md, README.md, docs/requirements.md (FR/NFR/AC),
docs/design.md, docs/content-inventory.md, docs/brief.md (the only allowed source of personal facts).

Review the code against:
1. **Requirements** – every FR/NFR/AC: is it implemented? Any content that is NOT supported by docs/brief.md (invented or
   embellished facts) or any translation that changes the meaning between KK/RU/EN?
2. **Security** – php/contact.php (input validation, token/HMAC, timing-safe comparison, rate limiting, file locking, path
   handling, header injection, log injection, DoS/size limits, error disclosure), .htaccess files (HTTPS redirect, headers, CSP,
   private-data protection), secrets in the repo, XSS in the generated HTML and in site.js.
3. **Accessibility** – WCAG 2.2 AA issues in templates/CSS/JS (focus order, aria usage, live regions, motion, language of parts,
   e.g. Kazakh words inside English text without lang attributes).
4. **Maintainability** – structure, duplication, naming, tests, docs accuracy (do README/AGENTS.md match the code?).

Give 8–12 findings. For each: ID (R-01…), category, severity (High/Medium/Low/Info), file:line, the problem, a concrete
scenario or evidence (what you ran and saw, or "not verified"), the suggested fix, and your confidence. Finish with a short
list of things you checked that are fine.
