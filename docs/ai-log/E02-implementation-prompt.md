You are the implementer of a student's personal website. Generate the first complete, usable version.

## Context – read these files first (they are the specification)
- /home/claude/tsis/repo/docs/brief.md – ONLY allowed source of personal facts + constraints + design concept
- /home/claude/tsis/repo/docs/requirements.md – FR-01…FR-14, NFR-01…NFR-10, US/AC-01…AC-16
- /home/claude/tsis/repo/docs/design.md – sitemap, architecture, language switching, storage, decisions D1–D5
- /home/claude/tsis/repo/docs/content-inventory.md – what is public/private/omitted
- /home/claude/tsis/repo/docs/wireframes/*.png – low-fidelity layouts (desktop + mobile)

## Repository map (create what is missing; do not touch docs/ or assets/img/)
```
content/kk.json  content/ru.json  content/en.json   all texts, identical key structure
src/build.mjs     reads content + templates, writes dist/; exits 1 if any key is missing/extra in a language
src/templates.mjs layout, header (nav + KK/RU/EN switch to the SAME page), footer, one function per page, html escaping helper
assets/css/site.css
assets/js/site.js
assets/img/       existing photos: dariga-kbtu.jpg (640x800), ent-award.jpg (620x910) – also write WebP versions? NO: keep JPEG, add width/height + loading="lazy" except the hero image
php/contact.php   form endpoint
php/htaccess-root.txt   → copied to dist/.htaccess   (HTTPS redirect, security headers, ErrorDocument 404 /404.html, deny dotfiles)
php/htaccess-private.txt → copied to dist/private-data/.htaccess  (Require all denied; plus "Deny from all" fallback)
package.json      scripts: build, test (node --test "tests/**/*.test.mjs") – NO dependencies
README.md, AGENTS.md, LICENSE (MIT for code + note: personal content and photos © Dariga, all rights reserved)
```
Output of the build: dist/index.html (language chooser), dist/404.html, dist/{kk,ru,en}/{index,education,projects,life,plans,contact,404}.html,
dist/assets/**, dist/contact.php, dist/.htaccess, dist/private-data/.htaccess.

## Functional details
- Pages and content exactly as in design.md §1 and brief "Owner facts". First person ("I"). Use only the facts given; no
  embellishment words like "expert", "passionate leader", "award-winning", no invented skills, dates, numbers or employers.
- Projects: WeatherBot and Smart Campus link to their GitHub repos; CurrencyConverter has NO link (say "source not public yet");
  "This website" card. External links: target="_blank" rel="noopener noreferrer" and a visually hidden "(opens in a new tab)" text in the page language.
- Education page includes an "Achievements" section with Altyn Belgi and the UNT certificate + ent-award.jpg with good alt text
  (mention that other faces are blurred). Home uses dariga-kbtu.jpg.
- Contact page: LinkedIn + GitHub links, the form (name 2–60 chars, contact 3–100 chars = e-mail or @telegram handle, message 10–1000 chars),
  hidden honeypot field "website", hidden field "ts" (server-signed token – see PHP), hidden "lang"; privacy statement.
  Status via ?status=sent|invalid|spam|limit|error shown in an aria-live region in the page language.
- Client-side validation in site.js with localized messages read from data-* attributes rendered by the build (so JS has no texts
  of its own); errors linked with aria-describedby, aria-invalid, focus moves to the first invalid field. Form must still work with JS off.
- contact.php: POST only (405 otherwise); lang whitelist kk|ru|en; trim + length checks with mb_strlen; reject control chars;
  honeypot; token = base64(timestamp) + "." + HMAC-SHA256(timestamp, secret) where the secret is created with random_bytes(32)
  in private-data/secret.php on first use; the form page cannot run PHP (it is static), so the token must be fetched: add a tiny
  GET endpoint mode contact.php?token=1 returning JSON {"ts": token} with Cache-Control: no-store, which site.js puts into the
  hidden field; if the token is missing (JS off) accept the message but apply the stricter rate limit. Token age must be ≥ 3 s and ≤ 2 h.
  Rate limit: max 3 messages / 10 min per sha256(ip+secret), file private-data/rl-<hash>.json. Store messages as JSON lines in
  private-data/messages.jsonl with flock, cap file at 1 MB. Never echo user input. Redirect 303 to /<lang>/contact.html?status=…#form.
- Root index.html: language chooser with three big buttons + "continue in <last language>" from localStorage (wrapped in try/catch).
- 404: localized pages + a neutral root 404 with links to the three languages.

## Visual design ("Blueprint & colour", owner wants it as creative as possible)
- Deep navy background with a blueprint grid; bright accents violet #7C5CFF, coral #FF5E7E, sun #FFC93C, cyan #22D3EE.
- Hero: an inline SVG line drawing of a building/arch (architecture drawing) that draws itself (stroke-dasharray/dashoffset),
  stroke uses an animated gradient; slowly drifting colour "aurora" blobs; a soft pointer-following light on the grid (JS, optional).
- Cards with an animated conic-gradient border (@property --angle), scroll-reveal (IntersectionObserver), playful hover.
- System font stack only (no web fonts, no CDN, no third-party requests at all). Must render Kazakh letters ә ғ қ ң ө ұ ү һ і.
- WCAG 2.2 AA: contrast ≥ 4.5:1 for text, visible :focus-visible, skip link, landmarks, one h1 per page, labels, touch targets ≥ 24px,
  @media (prefers-reduced-motion: reduce) disables all animations and shows the drawing fully.
- Responsive 320–1920 px; mobile menu is a <button aria-expanded> disclosure; no horizontal scroll.

## Languages
Write natural, correct Kazakh (Cyrillic), Russian and English – same meaning and structure in all three. Kazakh must use the
proper letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і), not Russian substitutes. Use the official major names from the brief.
Translate everything: titles, meta descriptions, nav, buttons, alt texts, form labels, validation messages, status messages, 404.

## Engineering rules
- No dependencies, no CDN, no frameworks. Node 22 for the build only. PHP 8 compatible (no mail()).
- Escape all text when generating HTML. Keep site.js < 10 KB and site.css reasonable.
- AGENTS.md: scope, commands (build, test, php -l), conventions (content only in content/*.json, same keys, no invented facts,
  escaping, accessibility rules), acceptance criteria summary (link to docs/requirements.md), and "do not" list (no secrets, no
  trackers, no CurrencyConverter link, no grades/phone/address).
- README.md: what it is, structure, how to edit content, build, test, deploy to InfinityFree (upload dist/ contents to htdocs),
  how the owner reads messages, licence.
- Write at least a minimal test file tests/build.test.mjs (node:test) that runs the build and checks: all 21 pages exist, lang
  attributes, no missing keys, no "CurrencyConverter" GitHub URL.
- Run: node src/build.mjs, npm test, php -l php/contact.php. Fix errors until they pass.

Do not run git commands. When finished, reply with: list of files created, how you verified, any facts or translations you were
unsure about, and known gaps.
