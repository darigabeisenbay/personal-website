# Agentic code review – decisions (E06)

Reviewer: a separate Claude agent (Claude Opus 5.5), started read-only with the prompt in
[`ai-log/E06-review-prompt.md`](ai-log/E06-review-prompt.md); full answer in [`ai-log/E06-review-response.md`](ai-log/E06-review-response.md).
Each important finding was re-checked by me before deciding (commands/tests in the "Verification" column).
Regression tests: `python3 tests/e2e/review_regressions.py` → [`evidence/review-regressions.json`](evidence/review-regressions.json).

| ID | Finding (short) | My verification | Decision | What was done / why |
|---|---|---|---|---|
| R-01 | Token refetched at submit is < 3 s old → message rejected as spam after the tab was open > 90 min | curl: token posted immediately → `status=spam` (reproduced) | **Accepted** | site.js refreshes the token every hour and on tab return; if a refetch is needed at submit it waits until the token is 3.1 s old. RR-01 PASS |
| R-02 | With JS on, the status `<p>` was replaced → no scroll to the message on phones, focus stays on body | Playwright 375 px: box at 1237 px, focus BODY (reproduced) | **Accepted** | JS keeps the pre-rendered message, shows it, focuses the box (`tabindex=-1`) and scrolls it into view. RR-02 PASS (box in viewport, focused) |
| R-03 | Storage DoS: 1 MB file full → all later messages fail; per-IP limit only; rl files never deleted | Calculation checked (≈455 long messages) | **Accepted** | Site-wide limit 30/h, IPv6 grouped by /64, rl files deleted after 1 day, messages file rotated at 1 MB (max. 5 archives) |
| R-04 | Missing token not punished; no Origin/Sec-Fetch-Site check → other sites can make visitors post | curl with `Origin: evil` + no token → `status=sent` (reproduced) | **Corrected** | Accepted the cross-site check (RR-04a: rejected). **Not** accepted "treat a missing token like a bad one": it would break the required no-JavaScript form (FR-11, test T-11). Instead posts without a token keep the stricter limit (1 per 10 min) plus the new site-wide limit (RR-04b) |
| R-05 | Browser e-mail check accepts addresses PHP rejects; server error not tied to a field | browser regex vs `FILTER_VALIDATE_EMAIL` on 3 samples: true/false mismatch (reproduced) | **Accepted (partly)** | Client check now mirrors PHP (RR-05: 5/5 identical), so JS users can no longer lose a message this way. Field codes in the redirect + sessionStorage draft not done (low value once both checks agree; noted as limitation for no-JS users) |
| R-06 | "Source not public yet" is false – the repo is public, only unlinked | Checked brief + GitHub API listing | **Accepted** | Neutral text in KK/RU/EN: «Репозиторийге сілтеме жоқ» / «Без ссылки на репозиторий» / "No repository link" |
| R-07 | Privacy text says "no cookies", but InfinityFree's anti-bot check may set one | Not verifiable offline; plausible from host docs | **Accepted** | Text now says the site sets no cookies of its own; the host may set a technical security cookie (3 languages). To confirm on the live host |
| R-08 | Visible "KK/RU/EN" was aria-hidden → voice-control "click KK" fails (WCAG 2.5.3) | Read generated HTML | **Accepted** | Short code is now part of the accessible name + full language name with its own `lang` |
| R-09 | Language of parts: "Алтын белгі" and "big tech" inside RU/KK text without `lang` | Read content | **Corrected** | "big tech" translated («крупная IT-компания» / «ірі IT-компания» / "a big tech company") instead of adding inline-markup syntax to all content (more complexity than value). «Алтын белгі» kept: it is the proper name of the award, covered by the WCAG 3.1.2 exception |
| R-10 | Rules say "no surname", but the certificate photo shows it | Looked at the photo | **Accepted** | Recorded as the owner's deliberate decision in brief.md and AGENTS.md (she chose to publish the photo); page text still has no surname |
| R-11 | Release build without SITE_URL; CSS/JS cached 7 days without versioning; webp not cached | Read build + .htaccess | **Accepted** | Build warns when SITE_URL is empty; `site.css?v=<hash>`/`site.js?v=<hash>`; cache rule covers webp/png/jpeg |
| R-12 | EXIF test missing; no axe scan; design.md outdated | Checked tests/ | **Accepted / Rejected** | Accepted: EXIF test added to `npm test` (21/21), design.md updated. **Rejected: adding axe-core** – no network/package installs in this environment and the course forbids paid tools; covered instead by the own accessibility checks T-12…T-16 and a Lighthouse accessibility run in Chrome DevTools on the live site |

Summary: 12 findings → 9 accepted (R-01, R-02, R-03, R-05 partly, R-06, R-07, R-08, R-10, R-11), 2 corrected (R-04, R-09),
1 rejected part (R-12 axe-core). No finding was unsupported; R-07 remains to be confirmed on the live host.
