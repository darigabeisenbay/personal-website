I wrote `/home/claude/tsis/repo/docs/requirements.md` and edited no other file. I checked the counts and story-point totals with grep; nothing else was run or tested.

**Counts:**
- **Functional requirements:** 14 (FR-01 to FR-14).
- **Non-functional requirements:** 10 (NFR-01 to NFR-10). They cover everything you listed, plus browser compatibility and hosting compliance.
- **Performance budget (NFR-06):** Lighthouse mobile score at least 90, page load (LCP) at most 2.5 s, layout shift (CLS) at most 0.1, blocking time (TBT) at most 200 ms, at most 1 MB per page, JS at most 50 KB.
- **User stories:** 10 (US-01 to US-10).
- **Acceptance criteria:** 16 (AC-01 to AC-16), each ID used once.
- **Also included:** 5 audience groups, 9 risks, a 20-item backlog, a two-iteration plan and the 5-checkpoint table. Iteration 1 has 34 points (items 1–9, all Must); iteration 2 has 20, or 23 with the optional item 18.

**Riskiest assumption:** the PHP contact form will work on InfinityFree's free plan and keep messages private (R-01, R-03). I'm assuming the host lets PHP write files and actually applies the `.htaccess` deny rule. I'm also assuming its anti-bot check doesn't block form posts. And with no login and no `mail()`, the owner has to read messages through the InfinityFree file manager or FTP. This should be tested on the live host early in Iteration 1.

**Things I was unsure about:**
1. **How the owner reads messages.** The brief only says they are "read by the owner". File manager or FTP access is my assumption, and it is listed as an exclusion: no admin page.
2. **My own design choices, not from the brief:**
   - each language has its own web address
   - Achievements is a separate section
   - a localized 404 page
   - a privacy note by the form
   - IPs are stored only hashed, for rate limiting
   - the exact performance numbers
3. **MoSCoW conflict.** "Iteration 1 = all Must items" clashed with doing security hardening and the translation review in Iteration 2. I marked both as Should in Iteration 2. The basic security (server checks, honeypot, CSRF token, private storage) stays a Must in item 7. Change these back to Must if the teacher counts them as MVP.
4. **Rate-limit criterion.** AC-08 (the rate-limit check) is not in Iteration 1's exit criteria, because the full rate limit is part of Iteration 2's hardening.
