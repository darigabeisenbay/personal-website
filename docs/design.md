# Software design – personal website of Dariga

Inputs: [brief](brief.md), [requirements](requirements.md). Diagrams (editable Mermaid source) are in [`docs/diagrams/`](diagrams/).

## 1. Sitemap

```
/                      language chooser (KK · RU · EN), remembers the last choice
├── /kk/  /ru/  /en/   identical structure in every language
│   ├── index.html       Home – intro, photo, "blueprint" hero, quick links
│   ├── education.html   KBTU + major + year · school No. 40 · achievements (Altyn Belgi, UNT certificate + photo) · 5 completed subjects
│   ├── projects.html    WeatherBot · Smart Campus · CurrencyConverter (no link) · this website
│   ├── life.html        hobbies (reading, architectural drawing) · volunteering · mentoring at KBTU
│   ├── plans.html       study in Europe · career in big tech · next steps
│   ├── contact.html     LinkedIn, GitHub, contact form, privacy statement
│   └── 404.html         localized "page not found"
├── contact.php          form endpoint (POST only) → redirect back to /<lang>/contact.html?status=…
├── 404.html             language-neutral fallback (links to all three)
├── assets/              css, js, img (shared by all languages)
└── private-data/        messages.jsonl, rate-limit files, secret (HTTP access denied by .htaccess)
```

Navigation: the header on every page has the six main pages and a KK / RU / EN switch that points to the **same** page in the
other language (FR-03). On small screens the menu collapses into a button-operated disclosure menu. The footer repeats the
links and the privacy note link. The current page is marked with `aria-current="page"`.

## 2. Architecture

The site is a **static site generated at build time** plus one small PHP endpoint.

| Component | Responsibility | Technology |
|---|---|---|
| `content/kk.json`, `ru.json`, `en.json` | All visible text and metadata of one language (same keys in every file) | JSON (UTF-8) |
| `src/build.mjs` | Reads the content files + templates and writes `dist/<lang>/<page>.html`; fails the build if a key is missing in any language | Node 22, no dependencies (runs only on the developer's machine) |
| `src/templates.mjs` → `src/lib/`, `src/partials/`, `src/pages/` | Thin entry point re-exporting `renderPage()`; `lib/html.mjs` (escaping), `partials/` (layout, header, footer, nav, drawings, picture), `pages/` (one module per page) – split during refactoring E05 | JavaScript template literals |
| `assets/css/site.css` | Design tokens (colours, spacing), layout, components, animations, reduced-motion rules | plain CSS (custom properties, `@property`, grid) |
| `assets/js/motion.js` | Decorative motion layer loaded with `defer`, skipped entirely with `prefers-reduced-motion`; every element it creates is `aria-hidden` | vanilla JS, < 6 KB |
| `assets/js/site.js` | Progressive enhancement only: mobile menu, scroll reveals, pointer-light effect, client-side form validation with localized messages, remembering the language | vanilla JS, < 10 KB |
| `php/contact.php` | Validates the form server-side, anti-spam (honeypot, signed time token, rate limit), stores the message, redirects with a status | PHP 8, no framework, no database |
| `.htaccess` (root + private-data) | HTTPS redirect, security headers, custom 404, deny access to `private-data/` | Apache |

Build: `node src/build.mjs` → `dist/` (copy of assets + generated HTML + PHP + .htaccess). Deploy = upload the contents of `dist/`
to InfinityFree `htdocs/`.

### Language-switching mechanism
Every page exists as a real HTML file per language: `/kk/projects.html`, `/ru/projects.html`, `/en/projects.html`.
`<html lang>` is `kk`, `ru` or `en`; each page has a translated `<title>`, meta description and `<link rel="alternate" hreflang>`
to its two siblings. The switch is a list of normal links, so it works without JavaScript and keeps the visitor on the same page.
The root page `/` offers the three languages; when JavaScript is available it also remembers the last choice in `localStorage`
(no cookie) and shows "continue in …".

### Storage approach
- **Content**: version-controlled JSON files – content is separated from presentation (templates/CSS).
- **Messages**: `private-data/messages.jsonl`, one JSON object per line (time, lang, name, contact, message). File locking with
  `flock`; rotated at 1 MB, at most 5 archived files. The folder has its own `.htaccess` with `Require all denied`.
- **Rate limit**: `private-data/rl-<sha256(ip or IPv6 /64 + secret)>.json` (IP only as salted hash), max. 3 messages per 10 minutes
  (1 without the JS token), plus a site-wide limit of 30 messages per hour; files older than a day are removed. Cross-site posts
  (`Sec-Fetch-Site: cross-site` or a foreign `Origin`) are rejected.
- **Secret** for signing the form's time token: generated on first request with `random_bytes(32)` into `private-data/secret.php`
  – never in the repository.
- No database, no cookies, no third-party services or trackers.

## 3. Design decisions and trade-offs

| # | Decision | Alternatives | Why | Trade-off accepted |
|---|---|---|---|---|
| D1 | Generate one static HTML file per page and language at build time | Client-side i18n (one HTML + JS swaps texts); PHP templates on the server | Works without JS, each language has its own URL, correct `lang` and metadata for search engines and screen readers, nothing to execute on the server, fast | Needs a build step and 21 generated files; content changes require a rebuild |
| D2 | Contact messages stored in a private file by a small PHP script | Third-party form service (Formspree etc.); MySQL database of InfinityFree; `mailto:` link | No visitor data sent to a third party, no account or key, no e-mail address published; InfinityFree has no `mail()` | Owner reads messages via the File Manager/FTP; spam protection must be written by hand |
| D3 | Plain CSS with custom properties, no CSS framework | Tailwind, Bootstrap | Small payload (performance budget), full control over the creative animations, no build pipeline for CSS | More hand-written CSS to maintain |
| D4 | System font stack (no web fonts) | Google Fonts | No third-party requests (privacy, NFR-04), no layout shift, guaranteed Kazakh glyphs | Less typographic personality → compensated by colour and drawings |
| D6 | Advanced effects in a separate deferred `motion.js` instead of growing `site.js` | One script; a library such as GSAP | Core behaviour (menu, form) stays small and testable; motion can fail or be skipped without affecting use; no third-party code | Two requests instead of one (both cached, versioned) |
| D5 | Inline SVG line drawings animated with CSS (`stroke-dashoffset`) and `@property`-animated gradients | Canvas/WebGL, Lottie, GIF/video | Tiny, crisp at any size, stylable, can be stopped with `prefers-reduced-motion` | Hand-made drawings are simpler than illustrations |

## 4. Reuse and licences
No third-party code ships with the website. Reused tools (development only): Node.js (MIT), PHP (PHP License 3.01),
Playwright (Apache-2.0, tests), Mermaid CLI (MIT, diagrams). Photographs: owned by Dariga (see [content inventory](content-inventory.md)).
The website code is licensed MIT; the personal content and photos are © Dariga, all rights reserved (see `LICENSE`).

## 5. Wireframes
Low-fidelity wireframes for desktop (1280 px) and mobile (375 px): [`docs/wireframes/`](wireframes/).
