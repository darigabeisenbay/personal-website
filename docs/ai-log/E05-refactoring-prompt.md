You are refactoring the personal website in /home/claude/tsis/repo (read AGENTS.md, docs/requirements.md NFR-06/NFR-07 and docs/design.md first).

## Goals (behaviour must not change except where stated)
1. **Maintainability (NFR-07):** `src/templates.mjs` (≈480 lines) mixes the page layout, the header/footer, the SVG drawings
   and six page functions. Split it into small modules with one responsibility each, e.g.
   `src/lib/html.mjs` (esc, attrs, helpers), `src/partials/layout.mjs` (document shell, head/meta/hreflang),
   `src/partials/header.mjs`, `src/partials/footer.mjs`, `src/partials/drawings.mjs` (inline SVGs),
   `src/pages/*.mjs` (one file per page) and keep `src/templates.mjs` as a thin re-export so build.mjs keeps working.
   Remove dead code and duplicated markup you find; keep escaping everywhere.
2. **Performance (NFR-06):** images are JPEG only. Add WebP versions (Python Pillow is available: `PIL.Image.save(..., 'WEBP',
   quality=80)`; also a 320-px-wide variant of each) and serve them with `<picture>` + `srcset`/`sizes`, keeping the JPEG as
   fallback and keeping `width`/`height`, alt texts and lazy loading as they are. Put a small reproducible script
   `src/images.py` that generates the variants from the two source JPEGs in assets/img/ (do not modify the source JPEGs;
   strip metadata).
3. **Layout bug from T-03:** the decorative hero drawing sits 2 px past the left edge on Home at 320/375 px. Fix it in CSS.
4. Update README.md/AGENTS.md where the structure changed.

## Verification (all must pass)
`node src/build.mjs`, `npm test`, `php -l php/contact.php`, and the full `python3 tests/e2e/run_e2e.py`. Compare the generated
HTML before and after the split for the text content: run a script that strips tags from every dist page before and after
and confirm the visible text is identical (except the new <picture>/<source> markup). Do not change tests unless the markup
change requires it (explain if so). Do not run git.

Reply with: new file structure (with line counts), what you removed as dead/duplicate, image sizes before/after, the
text-equality check result, test results, and any risks.
