# AGENTS.md – rules for AI agents and contributors

## Scope
Personal website of Dariga (TSIS #01, KBTU): a static site generated at build time in Kazakh, Russian and English plus one
PHP 8 contact-form endpoint, hosted on InfinityFree (static files + PHP + `.htaccess`, no Node at runtime, no `mail()`).
The specification lives in `docs/` – read [`docs/brief.md`](docs/brief.md) (the **only** source of personal facts),
[`docs/requirements.md`](docs/requirements.md), [`docs/design.md`](docs/design.md) and
[`docs/content-inventory.md`](docs/content-inventory.md) before changing anything. Do not edit `docs/` or `assets/img/`
unless the owner asks for it.

## Commands
```bash
npm run build                   # node src/build.mjs -> dist/ (fails on missing/extra content keys)
npm test                        # node --test "tests/**/*.test.mjs"
php -l php/contact.php          # PHP syntax check
php -S localhost:8000 -t dist   # local preview incl. form
```
All three must pass before a change is finished.

## Conventions
- **Content only in `content/*.json`.** Templates (`src/templates.mjs`), CSS and JS contain no visible text. JS reads its
  messages from `data-*` attributes rendered by the build.
- **Same keys in all three languages.** Every key exists in `kk.json`, `ru.json` and `en.json` with the same structure; the
  build fails otherwise. No fallback text in another language. Kazakh uses the proper letters ә ғ қ ң ө ұ ү һ і.
- **No invented facts.** Use only the facts in the brief; no embellishment ("expert", "passionate", "award-winning"),
  no invented skills, dates, numbers, employers or quotes. Same meaning and structure in all languages; first person.
- **Escaping.** Every text goes through `esc()` in the templates; PHP never echoes user input.
- **Accessibility (WCAG 2.2 AA).** One `h1` per page, logical headings, landmarks, skip link, visible `:focus-visible`,
  labels + hints for every field, errors via `aria-invalid` / `aria-describedby`, text contrast ≥ 4.5:1, touch targets
  ≥ 24 px, meaningful `alt` texts, external links with `target="_blank" rel="noopener noreferrer"` and a visually hidden
  "(opens in a new tab)" text. Every animation must stop under `prefers-reduced-motion: reduce`.
- **No third-party requests.** System font stack, no CDN, no web fonts, no external images or scripts. CSP is `'self'` only
  (no inline scripts or `style` attributes).
- **Progressive enhancement.** Everything works without JavaScript; `site.js` stays below 10 KB.
- Images: JPEG with `width`/`height`; `loading="lazy"` on all images except the hero photo.

## Acceptance criteria (summary)
Full list: [`docs/requirements.md`](docs/requirements.md) (FR-01…FR-14, NFR-01…NFR-10, AC-01…AC-16).
- All pages exist in KK/RU/EN, the switch leads to the same page, correct `lang`, title, description, hreflang (AC-03/04).
- Projects: WeatherBot and Smart Campus linked, CurrencyConverter without link, this website (AC-01/02).
- Education: KBTU, major, 3rd year, school No. 40 + Altyn Belgi, UNT certificate with photo and alt text (AC-05).
- Contact form: localized validation and status, works without JS, honeypot + token + rate limit, private storage (AC-06–09).
- Keyboard, mobile 320–1920 px without horizontal scroll, reduced motion, HTTPS redirect (AC-10–15).

## Do not
- commit secrets, `private-data/` contents, `secret.php`, stored messages or hosting passwords;
- add trackers, analytics, cookies, ads, third-party fonts/scripts/CDNs or frameworks/dependencies;
- link the CurrencyConverter repository (it contains a hard-coded API key) – describe it without a link;
- publish grades, GPA, transcripts, documents, phone number, address, personal e-mail, date of birth or the surname
  outside the LinkedIn/GitHub URLs;
- use PHP `mail()` or anything that needs Node.js on the server;
- add a login or any cosmetic authentication.
