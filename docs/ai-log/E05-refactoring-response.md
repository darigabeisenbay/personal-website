I did everything in `docs/ai-log/E05-refactoring-prompt.md` in /home/claude/tsis/repo, and every check passes. The build, `npm test` (20/20), `php -l` and the full e2e suite (PASS 19, FAIL 0, N/A 1, SKIP 3) are all clean, and the visible text of all 23 pages is unchanged. I didn't run git, didn't touch tests or `docs/` (apart from the files the e2e suite writes itself), and left port 8099 alone.

**New file structure (lines)**
```
src/templates.mjs            23  thin entry point: renderPage() + re-exports – build.mjs and tests unchanged
src/lib/html.mjs             27  esc(), attrs() (escapes every value), listItems()
src/lib/site.mjs             25  LANGS, PAGES, PAGE_KEY, pageUrl(), fullUrl()
src/partials/layout.mjs      64  documentShell(), hreflangLinks(), multilingualSkipLink(), layout()
src/partials/header.mjs      23  header + language switch
src/partials/footer.mjs      16
src/partials/nav.mjs         16  pageLinks()/langLinks(), shared by header and footer
src/partials/drawings.mjs    75  ICONS (incl. logo), blueprint(), backdrop()
src/partials/links.mjs       13  externalLink(), arrowLink()
src/partials/page-head.mjs   18  pageHead(), notFoundArt()
src/partials/picture.mjs     27  IMAGES (sizes) + picture()
src/pages/home 43, education 51, projects 28, life 25, plans 27, contact 55, not-found 16, root-index 38, root-404 28
src/images.py                51  WebP/320-px generator
```
All of `src` except `build.mjs` (132, unchanged) went from 482 lines to 689.

**Dead and duplicated code removed**
- Nav and language lists built separately in header and footer → one helper each.
- hreflang block written twice → one `hreflangLinks()`.
- Repeated markup: 3-language skip link (2 root pages), 404 drawing block (2 pages), "text + arrow" link (6×), `<li>` mapping (3×), 8 near-identical icon SVG wrappers (→ one `icon()`), copy-pasted card sections in Life and Plans.
- Unused parameters: `langSwitch`'s `cls`, `field()`'s `name` (always = id), `renderPage`'s `opts.noindex`, `externalLink`'s optional class.
- Hard-coded values: inline logo SVG moved into ICONS; blueprint's magic `data-i="14"` derived from the line count.
- `esc()` now also applied to lang, robots, the year and internal hrefs (output identical).

**Images** (source JPEGs unchanged, md5 checked; outputs carry no EXIF/ICC/XMP; script reproducible)

| image | JPEG before | WebP | 320 px WebP | 320 px JPEG |
|---|---|---|---|---|
| dariga-kbtu (640×800) | 63,284 B | 35,650 B | 11,542 B | 20,360 B |
| ent-award (620×910) | 101,613 B | 67,742 B | 25,034 B | 34,075 B |

Both photos served as `<picture>` with WebP and JPEG `srcset`/`sizes`, JPEG fallback; width/height, alt, fetchpriority/decoding and lazy loading unchanged. Both photos together 164.9 KB → 103.4 KB at full size, 36.6 KB with the 320-px versions.

**Layout fix (CSS):** at ≤760 px `.bp-hero` no longer has its `-8%` left margin; the hero drawing starts at x = 20 px at 320/375 px. Added `picture { display: block; }`.

**Docs:** README.md structure + Images section; AGENTS.md template-structure and image rules.

**Text-equality check:** all 23 pages byte-identical except the two `<img>` lines that became `<picture>`; tag-stripping comparison found 0 differences (23,857 characters of visible text), alt texts equal.

**Risks and notes:** e2e run rewrote docs/evidence; generated `.webp`/`-320` files must be committed and uploaded; IMAGES list and script kept in sync by hand; `sizes` values are estimates; change only affects ≤760 px; SITE_URL build not compared byte-for-byte with the old code.
