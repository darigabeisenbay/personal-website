# Requirements – personal website of Dariga (TSIS #01)

> Source of facts and constraints: [`docs/brief.md`](brief.md). This document adds no personal facts; every content item below refers to a row of the brief's "Owner facts" table. Brief sections are written as [B: …].

## 1. Target audience and goals

| # | Group | Goals on the site | Key content [B] |
|---|---|---|---|
| A1 | **Course teacher / assessors (KBTU, Software Engineering)** | Check that the assignment constraints are met: KK/RU/EN completeness, responsive layout, accessibility, HTTPS hosting, documented workflow | Whole site, repository, README.md, AGENTS.md, `docs/` |
| A2 | **Recruiters / big-tech hiring staff** | Quickly see who Dariga is, her skills from her courses and projects, and how to reach her | Projects, completed subjects, LinkedIn/GitHub, contact form [B: Projects, Contacts, Plans] |
| A3 | **European university admissions staff** | Check education, academic results and motivation | KBTU, major, year, Altyn Belgi, UNT certificate, plans [B: University, High school, Exam award, Plans] |
| A4 | **Fellow students, mentees and volunteer coordinators** | Learn about her mentoring and volunteering, and get in touch | Extracurricular, hobbies, contact form [B: Extracurricular, Hobbies] |
| A5 | **The owner (Dariga)** | Present herself truthfully and creatively, read incoming messages, and keep the site easy to update | Content files, stored messages, style wish [B: Style wish] |

## 2. Scope, constraints, exclusions, risks

### 2.1 In scope
- Static multilingual site (KK, RU, EN) with these sections: Home/hero, About (education, completed subjects, hobbies, extracurricular, plans), Achievements (Altyn Belgi + UNT certificate with photo), Projects (WeatherBot, Smart Campus, CurrencyConverter **without link**, this website), Contact (LinkedIn, GitHub, form).
- "Blueprint & colour" visual concept with animations that respect `prefers-reduced-motion` [B: Design concept].
- PHP 8 contact-form endpoint that validates input and stores messages server-side [B: Contacts, Hosting].
- Repository with meaningful commits, README.md, AGENTS.md and the documentation of the workflow [B: Assignment constraints].

### 2.2 Constraints
| ID | Constraint | Source |
|---|---|---|
| C-01 | Hosting: InfinityFree free plan, free subdomain over HTTPS; static files + PHP 8 + Apache `.htaccess`; **no Node.js at runtime**; **no PHP `mail()`** | [B: Hosting] |
| C-02 | Zero budget – nothing may be bought (no paid domain, fonts, plug-ins or APIs) | [B: Hosting] |
| C-03 | Complete KK/RU/EN versions of all essential content, navigation, buttons, validation messages and metadata; correct `lang`; UTF-8 | [B: Assignment constraints] |
| C-04 | Only truthful facts from the brief; no private identifiers, home address, phone number, grades or documents | [B: lines 3–4, 14] |
| C-05 | No authentication of any kind (no cosmetic login) | [B: Assignment constraints] |
| C-06 | ~~CurrencyConverter repo must not be linked until the hard-coded API key is removed/rotated~~ – changed 2026-12-05: linked at the owner's request; owner advised to revoke the key | [B: Projects (c)] |
| C-07 | Build tools (if any) may run only on the developer's machine; the deployed output is plain HTML/CSS/JS/PHP | C-01 |

### 2.3 Exclusions (deliberately NOT built)
| Excluded | Reason |
|---|---|
| Login, user accounts, admin panel | Out of scope / C-05; the owner reads messages via the InfinityFree file manager / FTP |
| E-mail notifications for new messages | `mail()` is unavailable; paid SMTP services violate C-02 |
| Database-driven CMS, blog, comments | Not required; adds attack surface and maintenance |
| Server-side JavaScript (Node, SSR frameworks) | C-01 |
| Third-party analytics, trackers, ad scripts, cookie banners | Privacy (NFR-04); not needed |
| Downloadable CV, grades, certificates as documents | C-04 |
| Paid custom domain | C-02 |

### 2.4 Risks
| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | Stored messages become publicly readable (wrong path or missing `.htaccess` rule) → leak of visitors' data | Medium | High | Store outside the public web root if possible, otherwise in a folder with `Require all denied`; test with a direct URL request (NFR-05) |
| R-02 | Contact form is flooded with spam/bots | High | Medium | Honeypot field, minimal fill time, per-IP rate limit, length limits (FR-09) |
| R-03 | InfinityFree limitations (anti-bot JS challenge, file-write/inode limits, `.htaccess` directives ignored, downtime, account suspension) break the form or the site | Medium | High | Test the form on the real host in Iteration 1; keep a static fallback (LinkedIn/GitHub links always work); keep the full site in Git for redeploy |
| R-04 | Translations in KK or RU are incomplete or of low quality (machine-sounding, wrong terms) | Medium | High | Single content source per language, key-completeness check, review by the owner (native speaker) – NFR-08 |
| R-05 | Bright colours and animations reduce contrast or cause motion discomfort → WCAG failure | High | Medium | Contrast-checked palette, text on solid backgrounds, `prefers-reduced-motion`, no flashing > 3/s (NFR-03) |
| R-06 | Accidental publication of private data (surname outside URLs, EXIF, unblurred faces, API key) | Low | High | Content checklist against the brief before each deploy; EXIF check of images; no CurrencyConverter link (FR-07) |
| R-07 | Heavy images/animations make the site slow on mobile | Medium | Medium | Performance budget (NFR-06), responsive WebP/AVIF images, lazy loading, CSS-first animation |
| R-08 | Scope creep from the "as creative as possible" wish delays the MVP | Medium | Medium | MoSCoW backlog; creative extras are Should/Could, only after the MVP is deployed |
| R-09 | AI-generated code/text introduces invented facts or insecure code | Medium | High | Brief as single source of truth; human review of every change; security tests in Iteration 2 |

## 3. Requirements

### 3.1 Functional requirements
| ID | Requirement | Verification |
|---|---|---|
| FR-01 | The site provides Home, About, Projects, Achievements and Contact content (as pages or sections) with the facts from [B: Owner facts] only. | Content review: every statement traced to a row of the brief |
| FR-02 | Every main page is available in Kazakh, Russian and English, each at its own URL. | Open each page in all 3 languages; check list of URLs |
| FR-03 | A language switch (KK / RU / EN) is present on every main page and leads to the **same** page in the chosen language. | Manual click-through on every page; automated link check |
| FR-04 | Each language version sets the correct `<html lang>` (`kk`, `ru`, `en`), a translated `<title>` and meta description, and `hreflang` alternates. | HTML inspection / validator script |
| FR-05 | Navigation (header menu, mobile menu, footer) links to all main sections and highlights the current one. | Manual test on desktop and mobile widths |
| FR-06 | The About section lists university, major, year, high school + Altyn Belgi, the five completed subjects with descriptions, hobbies, extracurricular activities and plans. | Content checklist vs. brief |
| FR-07 | The Projects section shows WeatherBot, Smart Campus and CurrencyConverter, each with tech stack and GitHub link (changed 2026-12-05 by the owner: CurrencyConverter linked, "this website" card removed). | Content review; search built HTML for `CurrencyConverter` repo URL (must be absent) |
| FR-08 | The Achievements section shows the UNT certificate (133 points, JUZ40, 50,000 ₸) together with `ent-award.jpg`, and the Altyn Belgi medal. | Visual check; image + caption present in 3 languages |
| FR-09 | The contact form (name, e-mail/contact, message) submits to a PHP endpoint that validates input server-side, rejects spam (honeypot, min. fill time, rate limit) and stores valid messages server-side. | Submit valid, invalid, honeypot-filled and repeated messages on the live host; inspect stored file |
| FR-10 | Form validation messages and success/error feedback are shown in the page's language, both client-side and server-side. | Submit invalid data in each language |
| FR-11 | The form works without JavaScript (normal POST + redirect/result page) and is enhanced with JS when available. | Test with JS disabled |
| FR-12 | Contact section shows LinkedIn and GitHub links exactly as in the brief; external links open safely (`rel="noopener"`). | Link check, HTML inspection |
| FR-13 | Decorative "blueprint" line drawings and colour-gradient animations are shown, and replaced by static versions when `prefers-reduced-motion: reduce` is set. | Toggle the OS/devtools reduced-motion setting |
| FR-14 | A custom 404 page exists in all three languages with a link back home. | Request a non-existent URL |

### 3.2 Non-functional requirements
| ID | Area | Requirement (measurable) | Verification |
|---|---|---|---|
| NFR-01 | Responsiveness | Layout works without horizontal scrolling or overlapping from 320 px to 1920 px wide; touch targets ≥ 24×24 CSS px (WCAG 2.5.8). | Devtools at 320/375/768/1280/1920 px + one real phone |
| NFR-02 | Usability | A first-time visitor finds the contact form and a project link in ≤ 2 clicks from Home; at least one other person (not the owner) completes the tasks "find her university", "switch to Kazakh" and "send a message" without help. | Moderated user test with ≥ 1 other person on a phone, task success and remarks recorded |
| NFR-03 | Accessibility | Target **WCAG 2.2 AA**: text contrast ≥ 4.5:1 (≥ 3:1 large text/UI), full keyboard operation with visible focus, skip link, landmarks, logical headings, meaningful `alt` text, labelled form fields with announced errors, no content flashing > 3 times/s. | automated accessibility script in `tests/` (0 violations) + Lighthouse Accessibility ≥ 95 in Chrome DevTools on the live site + manual keyboard pass; screen-reader spot check if available |
| NFR-04 | Privacy | No private data from C-04 on the site; no third-party trackers/cookies; images without EXIF; form stores only the submitted fields + timestamp (IP stored only hashed for rate limiting); a short privacy note in 3 languages near the form. | Content checklist; EXIF check of every image (script); browser network tab shows no third-party requests |
| NFR-05 | Security | HTTPS enforced (HTTP → HTTPS redirect); message storage not reachable via URL (returns 403/404); all output escaped; CSRF token on the form; input length limits; security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`) via `.htaccess` where the host allows; no secrets in the repository. | Request storage URL directly; securityheaders.com / curl header check; `git grep` for keys; XSS payload in form |
| NFR-06 | Performance | Budget per page on mobile (Lighthouse, simulated 4G): Performance score ≥ 90, LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms; transfer size ≤ 1 MB incl. images (HTML+CSS+JS ≤ 150 KB compressed, JS ≤ 50 KB); images in WebP/AVIF with `width`/`height`. | Lighthouse mobile run on the live site for Home of each language; record results |
| NFR-07 | Maintainability | Content for each language is kept in one structured place (e.g. one file per language) separate from layout; no duplicated layout code across languages; README describes how to edit content and deploy; HTML passes the W3C validator with 0 errors. | Code review; W3C validator; a teacher/peer changes one text following the README |
| NFR-08 | Multilingual quality | 100 % of content keys exist in KK, RU and EN (no fallback text in another language); correct Kazakh letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і) render in the chosen fonts; terminology reviewed by the owner. | Automated key-completeness check; visual check of KK pages; owner sign-off |
| NFR-09 | Compatibility | Works in the latest two versions of Chrome, Firefox, Safari (incl. iOS) and Edge. | Manual smoke test |
| NFR-10 | Hosting compliance | Deployed output contains only static files and PHP 8; no Node.js, no `mail()`, no paid services. | Inspect deployed file list; `grep -r "mail(" ` returns nothing |

## 4. User stories and acceptance criteria

| ID | User story | Acceptance criteria (Given / When / Then) | Related |
|---|---|---|---|
| US-01 | As a **recruiter**, I want to see Dariga's projects with their tech stacks and links, so that I can judge her practical skills. | **AC-01** Given I am on the Projects section in any language, When it loads, Then I see WeatherBot, Smart Campus and CurrencyConverter, each with its tech stack. <br>**AC-02** Given I view a project card, When I look for the repository link, Then WeatherBot, Smart Campus and CurrencyConverter each link to their GitHub repository (changed 2026-12-05 by the owner). | FR-07 |
| US-02 | As a **Kazakh-speaking visitor**, I want to switch the whole site to Kazakh, so that I can read everything in my language. | **AC-03** Given I am on any main page in EN or RU, When I choose "KK" in the language switch, Then the same page opens in Kazakh with `lang="kk"` and a Kazakh title. <br>**AC-04** Given the page is in Kazakh, When I read navigation, buttons, form labels and validation messages, Then none of them are in another language. | FR-02–04, FR-10, NFR-08 |
| US-03 | As an **admissions officer**, I want to see her education and awards, so that I can assess her academic background. | **AC-05** Given I open the About/Achievements section, When it loads, Then I see KBTU, the major, 3rd year, school No. 40 with Altyn Belgi, and the UNT certificate (133 points) with its photo and alt text. | FR-06, FR-08 |
| US-04 | As a **visitor**, I want to send Dariga a message through the site, so that I can contact her without knowing her e-mail. | **AC-06** Given I filled in all fields validly, When I submit the form, Then I see a success message in the page language and the message is stored on the server. <br>**AC-07** Given I left the message empty or entered an invalid e-mail, When I submit, Then the form is not stored and an error in the page language is shown next to the field and announced to screen readers. | FR-09–11 |
| US-05 | As the **owner**, I want spam and abuse to be blocked and stored messages to be private, so that only real messages reach me and visitors' data is safe. | **AC-08** Given a bot fills the hidden honeypot field or sends more than the allowed number of messages per hour, When it submits, Then nothing is stored. <br>**AC-09** Given messages are stored, When anyone requests the storage file by URL, Then the server responds 403 or 404. | FR-09, NFR-05 |
| US-06 | As a **keyboard or screen-reader user**, I want to navigate the site without a mouse, so that I can access all content. | **AC-10** Given I use only the Tab key, When I move through any page, Then a skip link comes first, every interactive element is reachable in logical order and has a visible focus indicator. | NFR-03 |
| US-07 | As a **mobile visitor**, I want the site to be fast and readable on my phone, so that I don't have to zoom or wait. | **AC-11** Given a 375 px wide screen, When I open any page, Then there is no horizontal scrolling and the menu is usable by touch. <br>**AC-12** Given a Lighthouse mobile run on the live Home page, When the report finishes, Then Performance ≥ 90 and LCP ≤ 2.5 s. | NFR-01, NFR-06 |
| US-08 | As a **motion-sensitive visitor**, I want animations to stop when I prefer reduced motion, so that the site doesn't make me feel unwell. | **AC-13** Given `prefers-reduced-motion: reduce` is set, When I open any page, Then line-drawing and gradient animations are not played and all content is still visible. | FR-13, NFR-03 |
| US-09 | As a **teacher**, I want to see the documented workflow and the live site over HTTPS, so that I can grade the assignment. | **AC-14** Given the repository, When I open it, Then README.md, AGENTS.md and `docs/` (brief, requirements, design, test and review notes) exist and commits are meaningful. <br>**AC-15** Given I open the site via `http://`, When the page loads, Then I am redirected to `https://`. | NFR-05, NFR-07 |
| US-10 | As a **fellow student or volunteer coordinator**, I want to read about her mentoring, volunteering and hobbies, so that I know her beyond grades. | **AC-16** Given I open the About section in any language, When it loads, Then volunteering, mentoring at KBTU, reading and drawing architectural buildings are described. | FR-06 |

## 5. Product backlog and iteration plan

Story points (SP) use the Fibonacci scale (1, 2, 3, 5, 8).

| Rank | Item | Covers | MoSCoW | SP | Iteration |
|---|---|---|---|---|---|
| 1 | Project skeleton, folder structure, content files per language, deploy to InfinityFree over HTTPS | FR-02, NFR-07, NFR-10, AC-15 | Must | 3 | 1 |
| 2 | Layout, header/footer navigation, responsive grid | FR-05, NFR-01, AC-11 | Must | 5 | 1 |
| 3 | Language switch + `lang`/title/meta/hreflang per page | FR-03, FR-04, AC-03 | Must | 3 | 1 |
| 4 | Home + About content (KK/RU/EN) | FR-01, FR-06, AC-05, AC-16 | Must | 5 | 1 |
| 5 | Projects section with GitHub links | FR-07, AC-01, AC-02 | Must | 3 | 1 |
| 6 | Achievements with UNT photo + alt text | FR-08, AC-05 | Must | 2 | 1 |
| 7 | Contact links + PHP form with validation, storage, honeypot, CSRF, localized messages | FR-09–12, AC-06–AC-09 | Must | 8 | 1 |
| 8 | Basic accessibility: semantics, skip link, focus, labels, contrast | NFR-03, AC-10 | Must | 3 | 1 |
| 9 | README.md + AGENTS.md + meaningful commits | AC-14 | Must | 2 | 1 |
| 10 | Blueprint line-drawing + colour-gradient animations with reduced-motion fallback | FR-13, AC-13 | Should | 5 | 2 |
| 11 | Full WCAG 2.2 AA audit (axe, keyboard, screen reader) and fixes | NFR-03 | Should | 3 | 2 |
| 12 | Performance optimisation to budget (images, fonts, lazy loading) | NFR-06, AC-12 | Should | 3 | 2 |
| 13 | Security hardening: headers, rate limit, storage test, secrets check | NFR-05, AC-08, AC-09 | Should | 3 | 2 |
| 14 | Translation review by the owner + key-completeness check | NFR-08, AC-04 | Should | 2 | 2 |
| 15 | Localized 404 page | FR-14 | Should | 1 | 2 |
| 16 | Privacy note near the form | NFR-04 | Should | 1 | 2 |
| 17 | Usability test with ≥ 1 other person + cross-browser smoke test | NFR-02, NFR-09 | Should | 2 | 2 |
| 18 | Extra creative touches (e.g. animated section transitions, colour theme accents) | Style wish [B] | Could | 3 | 2 (if time) |
| 19 | Dark/light theme toggle | – | Won't (this release) | – | – |
| 20 | Admin page / e-mail notification for messages | – | Won't (C-01, C-05) | – | – |

| Iteration | Goal | Items | SP | Exit criterion |
|---|---|---|---|---|
| **1 – MVP** | All Must items (1–9) deployed and usable in KK/RU/EN on the live HTTPS subdomain | 1–9 | 34 | AC-01–AC-07, AC-10, AC-11, AC-14–AC-16 pass on the live site |
| **2 – Quality & launch** | Quality, accessibility, security, performance, review fixes from teacher checkpoints, final launch | 10–17 (+18 if time) | 20 (+3) | All AC-01–AC-16 pass; NFR verification results recorded; launch checkpoint approved |

## 6. Checkpoints and what changed after each review

| Checkpoint | Evidence | Feedback (source) | What changed |
|---|---|---|---|
| Requirements | `docs/requirements.md`, `docs/brief.md` | own review of the AI draft E01: 3 targets unrealistic or not measurable | NFR-02 (≥ 1 tester), NFR-03 (own checks + Lighthouse), NFR-04 (EXIF script) corrected |
| Design | sitemap, UML, wireframes, decisions D1–D6 | own check against the hosting limits (no Node, no `mail()`) | static generation per language + private PHP storage chosen (D1, D2) |
| Prototype | first AI version, tag `v0.1-ai-first` | E2E tests E03: no confirmation without JavaScript (T-11); 2 px overflow (T-03) | `:target` status fix (E04); refactoring with WebP images (E05) |
| Quality | test results, `docs/review-log.md` | independent read-only review E06: 12 findings; owner review: "more beautiful, beige, no blue, advanced animation" | 9 findings accepted, 2 corrected, 1 rejected; design v2 (E07) |
| Launch | live URL, live checks L-01 … L-12 | live checks (all PASS); owner review on 5 Dec: link CurrencyConverter, remove "This website" card and the Plans list | 6 pages rebuilt and re-uploaded, tests and requirements FR-07/AC-01/AC-02 updated |