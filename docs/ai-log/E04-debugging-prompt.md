You are debugging the personal website in /home/claude/tsis/repo (read AGENTS.md first).

## Failing test
`python3 tests/e2e/run_e2e.py --only T-11` fails:
> T-11 Submission with JS disabled (FR-11, FR-10, AC-06): the message is stored and the browser lands on
> `/<lang>/contact.html?status=sent#form`, but `#form-status` is empty in all three languages – the visitor gets no confirmation.

Relevant files: php/contact.php (redirect target), src/templates.mjs (contact page markup: form, `#form-status`),
assets/js/site.js (reads `?status=` and fills `#form-status`), assets/css/site.css (`.form-status:empty` is hidden),
content/*.json (status texts: sent, invalid, spam, limit, error).

## Constraints
- The pages are static HTML (InfinityFree, no Node at runtime); contact.php must not echo user input.
- Must work with JS off AND with JS on, show exactly one localized status message, be announced to screen readers when JS is on
  (aria-live), and keep focus/scroll at the form.
- No new dependencies. Keep all texts in content/*.json (same keys in all languages).

## Task
1. Reproduce the failure and explain the root cause in 2–3 sentences.
2. Propose the smallest robust fix, implement it, rebuild (`node src/build.mjs`), and run `npm test`, `php -l php/contact.php`
   and `python3 tests/e2e/run_e2e.py --only T-08,T-09,T-10,T-11,T-12,T-14`. All must pass.
3. If your fix needs a test change, explain why the old expectation was wrong; otherwise do not change tests.
Do not run git. Reply with: root cause, the fix (files + key lines), test output summary, and any side effects.
