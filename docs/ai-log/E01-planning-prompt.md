You are the requirements analyst for a student's personal website (course: Software Engineering, KBTU, TSIS #01).

Context (read first): /home/claude/tsis/repo/docs/brief.md – the only allowed source of facts and constraints.

Task: write /home/claude/tsis/repo/docs/requirements.md in English (Markdown) containing:
1. Target audience (at least 3 groups) and their goals.
2. Scope, constraints, exclusions (what is deliberately NOT built), and a risk list (risk, likelihood, impact, mitigation) with at least 6 risks.
3. At least 10 functional requirements FR-01… and at least 8 non-functional requirements NFR-01… The NFRs must cover responsiveness,
   usability, accessibility (WCAG 2.2 AA target), privacy, security, performance (give a measurable budget), maintainability and
   multilingual quality. Each requirement must be testable (state how it will be verified).
4. At least 8 user stories US-01… ("As a …, I want …, so that …"), each with 1–2 acceptance criteria AC-01… in Given / When / Then form.
   Acceptance-criterion IDs must be unique across the document and stable (they will be used in a traceability table).
5. A prioritised product backlog (MoSCoW + story points) and a plan with two iterations:
   Iteration 1 = MVP (all Must items deployable), Iteration 2 = quality, accessibility, review fixes and launch.
6. A table of the five teacher-supervision checkpoints (Requirements, Design, Prototype, Quality, Launch) with columns
   "Checkpoint | Evidence to show | Teacher feedback | What changed" – leave the last two columns as "to be filled by the student".

Rules: do not invent any personal facts; reference the brief. Keep it concise (tables preferred). Hosting is InfinityFree
(static files + PHP 8, no Node at runtime, no PHP mail()). No login. Do not edit any other file.
When finished, reply with a short summary: counts of FR/NFR/US/AC, the riskiest assumption, and anything you were unsure about.
