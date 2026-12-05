# Dariga – personal website (KK · RU · EN)

**Live site:** https://dariga-portfolio.infinityfree.io · **Repository:** https://github.com/darigabeisenbay/personal-website · **Release:** `v1.0`


Personal website of Dariga, a 3rd-year Computer Systems and Software student at KBTU (Almaty), built for TSIS #01
(Software Engineering, KBTU) through a documented vibe-coding workflow. The design concept is **"Architect's sketchbook" (beige)**:
warm cream paper with a pencil grid, sepia architectural drawings that draw themselves and watercolour washes in terracotta, gold, rose and sage (no blue).

- Static HTML pages in **Kazakh, Russian and English** (one URL per page and language, correct `lang`, hreflang alternates)
- Pages: Home, Education (incl. achievements), Projects, Life, Plans, Contact, localized 404, root language chooser
- Contact form handled by a small **PHP 8** script that stores messages in a private file (no database, no `mail()`)
- No frameworks, no dependencies, no web fonts, no CDN, no trackers, no cookies
- Accessibility target WCAG 2.2 AA; every animation is switched off with `prefers-reduced-motion: reduce`

Specification and process documents: [`docs/`](docs/) – [brief](docs/brief.md), [requirements](docs/requirements.md),
[design](docs/design.md), [content inventory](docs/content-inventory.md), [AI log](docs/ai-log/).

## Structure

```
content/kk.json ru.json en.json   all texts of the site, one file per language, identical keys
src/build.mjs                     static site generator (Node 22, no dependencies) -> dist/
src/templates.mjs                 thin entry point: renderPage(), renderRootIndex(), renderRoot404(), re-exports
src/lib/html.mjs                  esc(), attrs(), listItems() – escaping helpers
src/lib/site.mjs                  LANGS, PAGES, page -> content key, pageUrl(), fullUrl()
src/partials/layout.mjs           document shell (<head>, meta, hreflang, canonical) and page frame
src/partials/header.mjs           logo, menu button, main navigation, language switch
src/partials/footer.mjs           footer links, language links, copyright
src/partials/nav.mjs              page and language link lists shared by header and footer
src/partials/drawings.mjs         inline SVGs: icons, blueprint drawing, backdrop
src/partials/links.mjs            external link (new tab) and arrow link
src/partials/page-head.mjs        h1 + intro + drawing of the inner pages, 404 drawing
src/partials/picture.mjs          <picture> with WebP srcset and JPEG fallback (image sizes)
src/pages/*.mjs                   one file per page: home, education, projects, life, plans, contact,
                                  not-found, root-index, root-404
src/images.py                     generates WebP + 320 px variants of the photos (Python 3 + Pillow)
assets/css/site.css               design tokens, layout, components, animations, reduced-motion rules
assets/js/site.js                 progressive enhancement (menu, reveal, pointer light, form validation, token)
assets/js/motion.js               decorative motion layer (title reveal, cursor, tilt, magnetic buttons, progress line); skipped with reduced motion
assets/img/                       photos: source JPEGs (EXIF removed) + generated *.webp, *-320.webp, *-320.jpg
php/contact.php                   form endpoint -> dist/contact.php
php/htaccess-root.txt             -> dist/.htaccess (HTTPS redirect, security headers, 404, dotfiles)
php/htaccess-private.txt          -> dist/private-data/.htaccess (deny all)
tests/build.test.mjs              node:test checks of the generated site
docs/                             brief, requirements, design, diagrams, wireframes, AI log
```

Build output (`dist/`, not committed): `index.html` (language chooser), `404.html`,
`{kk,ru,en}/{index,education,projects,life,plans,contact,404}.html`, `assets/`, `contact.php`, `.htaccess`,
`private-data/.htaccess`.

## Editing content

1. Change the text in `content/en.json`, `content/ru.json` **and** `content/kk.json` – the same key in all three files.
2. Run `npm run build`. The build stops with exit code 1 and lists the keys if a key is missing, extra, empty or has
   a different type/length in one of the languages.
3. Use only facts from [`docs/brief.md`](docs/brief.md). Text is escaped automatically – write plain text, not HTML.

Layout changes go into `src/partials/` (shared markup), `src/pages/` (one file per page) and `assets/css/site.css`
(styles). No text belongs in templates or JS.

## Images

The photos are served as `<picture>`: WebP (full size and 320 px wide) with the JPEG as fallback. After replacing or adding
a photo in `assets/img/`, regenerate the variants (needs Python 3 with Pillow; the source JPEGs are only read):

```bash
python3 src/images.py
```

A new photo also needs an entry in `SOURCES` (`src/images.py`) and `IMAGES` (`src/partials/picture.mjs`, size and `sizes`).

## Build, preview and test

Requirements: Node.js 22+ (build and tests only) and, for previewing the form, PHP 8.

```bash
npm run build                    # = node src/build.mjs  -> dist/
npm test                         # = node --test "tests/**/*.test.mjs" (runs the build itself)
php -l php/contact.php           # PHP syntax check
php -S localhost:8000 -t dist    # local preview incl. the contact form: http://localhost:8000/
```

Optional: `SITE_URL=https://your-subdomain.infinityfreeapp.com npm run build` makes the `hreflang`/`canonical` links absolute.
The local PHP server ignores `.htaccess`, so test HTTPS redirect, headers and the private-folder protection on the real host.

## Deploy to InfinityFree

1. `npm test` (builds `dist/` and checks it).
2. Open the InfinityFree File Manager (or connect via FTP, e.g. FileZilla) and go to `htdocs/`.
3. Upload the **contents** of `dist/` into `htdocs/` – including the hidden files `.htaccess` and `private-data/.htaccess`.
   Do not upload `content/`, `src/`, `docs/` or `tests/`.
4. Enable the free SSL certificate for the subdomain in the InfinityFree control panel, then check:
   - `http://…` redirects to `https://…`
   - `https://…/private-data/messages.jsonl` returns 403 (or 404)
   - send a test message in each language
5. When updating, upload the changed files again; never delete `htdocs/private-data/` (it holds the messages and the secret).

## Reading messages (owner)

Messages are stored on the server in `htdocs/private-data/messages.jsonl`, one JSON object per line:

```json
{"time":"2026-11-30T10:00:00+00:00","lang":"kk","name":"…","contact":"…","message":"…"}
```

Open or download the file with the InfinityFree File Manager or FTP. The file is capped at 1 MB – download it and delete
(or empty) it from time to time; when it is full, new messages are rejected with the "error" status.
Other files in that folder: `secret.php` (created automatically on the first request – never share it),
`rl-*.json` (rate-limit counters, can be deleted at any time). Delete a visitor's message on request.

Anti-spam: hidden honeypot field, signed time token (form must be open ≥ 3 s and ≤ 2 h), at most 3 messages per 10 minutes
per IP hash (1 message if the token is missing, e.g. with JavaScript turned off).

## Licence

Code (HTML templates, CSS, JavaScript, PHP, build scripts): MIT – see [`LICENSE`](LICENSE).
Personal content (texts in `content/`, the photos in `assets/img/`) © Dariga, all rights reserved.
