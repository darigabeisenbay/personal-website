I did everything in `docs/ai-log/E05-refactoring-prompt.md` in /home/claude/tsis/repo, and every check passes. The build, `npm test` (20/20), `php -l` and the full e2e suite (PASS 19, FAIL 0, N/A 1, SKIP 3) are all clean, and the visible text of all 23 pages is unchanged. I didn't run git, didn't touch tests or `docs/` (apart from the files the e2e suite writes itself), and left port 8099 alone.

**New file structure (lines)**
```
src/templates.mjs            23  thin entry point: renderPage() + re-exports (esc, LANGS, PAGES, pageUrl, renderRootIndex, renderRoot404) – build.mjs and tests unchanged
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
- **Nav and language lists:** the header and footer each built their own page-link list and language-link list; they now share one helper for each.
- **hreflang block:** it was written out twice (layout and root chooser); now one `hreflangLinks()`.
- **Repeated markup:**
  - The 3-language skip link was duplicated in the two root pages.
  - The 404 drawing block was duplicated in the two 404 pages.
  - The "text + arrow icon" link was repeated 6 times.
  - The `<li>` list mapping was repeated 3 times.
  - The 8 icon SVG wrappers were near-identical (now one `icon()` helper).
  - Life and Plans had copy-pasted card sections.
- **Unused parameters and options:**
  - `langSwitch`'s `cls` argument always received the same value.
  - `field()`'s `name` argument always equalled `id`.
  - `renderPage`'s `opts.noindex` only repeated the 404 check that `layout()` already does.
  - `externalLink`'s optional class always received a value.
- **Hard-coded values:** the inline logo SVG moved into ICONS, and the blueprint's magic `data-i="14"` is now derived from the line count.
- **Escaping:** `esc()` is now also applied to lang, robots, the year and internal hrefs. The output is identical.

**Images** (the two source JPEGs are byte-identical, checked with md5; the output carries no EXIF, ICC or XMP; re-running the script produces identical files)

| image | JPEG before | WebP | 320 px WebP | 320 px JPEG |
|---|---|---|---|---|
| dariga-kbtu (640×800) | 63,284 B | 35,650 B | 11,542 B | 20,360 B |
| ent-award (620×910) | 101,613 B | 67,742 B | 25,034 B | 34,075 B |

- Both photos are now served as `<picture>` with WebP and JPEG `srcset`/`sizes` and the JPEG as fallback. `width`/`height`, alt texts, `fetchpriority`/`decoding` and the lazy loading are unchanged.
- In Chromium, a 320-px screen loads the 320-px WebP files; at DPR 2 it loads the full-size WebP.
- Both photos together went from 164.9 KB to 103.4 KB at full size, or 36.6 KB with the 320-px versions.

**Layout fix (CSS):** in the one-column layout (≤760 px), `.bp-hero` no longer has its `-8%` left margin. The hero drawing now starts at x = 20 px at 320 and 375 px instead of past the left edge. I also added `picture { display: block; }`.

**Docs:** README.md now shows the new structure and has an Images section explaining `python3 src/images.py` and how to add a photo. AGENTS.md has the new template-structure and image rules and the images command.

**Text-equality check:** the HTML of all 23 pages is byte-identical before and after, except the two `<img>` lines that became `<picture>` (on the home and education pages). My tag-stripping comparison script found **0 differences** across 23 pages (23,857 characters of visible text), with alt texts also equal. A build with `SITE_URL` set still produces correct absolute canonical and hreflang links.

**Test results:** T-03 passes at 320/375/768/1280 px. The suite no longer reports decorative graphics going past the viewport edge.

**Risks and notes**
1. The e2e run rewrote `docs/evidence/e2e-results.{json,md}` and the screenshots, as it always does. The old report was from a partial 6-test run; it now holds the full run.
2. The generated `.webp` and `-320` files are in `assets/img/` and need to be committed and uploaded. If a photo changes, the script and the `IMAGES` list in `src/partials/picture.mjs` must be kept in sync by hand.
3. The `sizes` values are estimates of the rendered widths (they never ask for a smaller image than needed). If the CSS for the photos changes, they need updating.
4. The change only affects screens up to 760 px wide; the two-column hero is unchanged.
5. I couldn't do a byte-for-byte comparison of the `SITE_URL` build against the old code, because the old `templates.mjs` was overwritten and I didn't use git. That code path was carried over verbatim and the output looks correct.

Scratch scripts (text check, `currentSrc` check) and the "before" copy of `dist` are in `/tmp/e05/`, outside the repo.
