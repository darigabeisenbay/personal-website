# Project brief – personal website of Dariga (TSIS #01, Software Engineering, KBTU)

This file is the single source of truth for facts and constraints. Every agent and every page must use
ONLY the facts below. Do not invent achievements, grades, dates, employers, skills or quotes.

## Assignment constraints (from the course brief)
- Original personal website built through a documented vibe-coding workflow (requirements → design → code → test → review → launch).
- Complete Kazakh, Russian and English versions of all essential content, navigation, buttons, validation messages and page metadata.
  Language switch available on every main page; correct `lang` attribute; UTF-8.
- Works on desktop and mobile. Accessible navigation, meaningful page titles, alternative text.
- Hosting: InfinityFree free hosting + free InfinityFree subdomain over HTTPS (PHP 8 + Apache .htaccess available, no Node on server,
  PHP mail() not available on the free plan). Nothing may be bought.
- Any CSS framework is allowed, but none is required.
- No private identifiers, home address, phone number, course grades or documents. Truthful information only.
- Authentication is optional and NOT in scope (no cosmetic login).
- Animations are encouraged.
- Repository with meaningful commits, README.md and AGENTS.md.

## Owner facts (provided by the owner on 2026-11-30)
| Topic | Fact |
|---|---|
| Name on site | Дариға (KK) / Дарига (RU) / Dariga (EN). Surname is not written in page text; it appears only inside the public LinkedIn/GitHub URLs and printed on the UNT certificate in `ent-award.jpg` (owner's decision 2026-11-30 – she published this photo deliberately; review R-10). |
| University | KBTU – Kazakh-British Technical University (Almaty) |
| Major | Computer Systems and Software (EN) / Вычислительная техника и программное обеспечение (RU) / Есептеу техникасы және бағдарламалық қамтамасыз ету (KK) |
| Year | 3rd year (entered 2024) |
| High school | Secondary school No. 40, Almaty Region; graduated 2024 with the gold medal "Altyn Belgi" |
| Exam award | Certificate (50,000 ₸) from the JUZ40 education centre for scoring 133 points on the UNT (ЕНТ/ҰБТ) in the informatics–mathematics profile. Owner explicitly wants this shown with the photo. |
| Completed subjects | 1) Principles of Programming – first programming course, basics of programming in C++. 2) Object-Oriented Programming – OOP from zero up to system design of projects, finished with a project that consolidated everything. 3) Databases – working with databases from basic queries to complex topics such as transactions. 4) Web Programming – both frontend and backend; a good start for a full-stack path. 5) Algorithms and Data Structures – one of the hardest courses: efficiency, solving different problem types and reducing running time. |
| Hobbies | Reading books; drawing architectural buildings |
| Extracurricular | Volunteers in various social projects in free time; currently a mentor at KBTU |
| Projects | (a) WeatherBot – Telegram bot, Python, aiogram 3, aiohttp, OpenWeatherMap API: current weather by city, 5-day forecast, weather by geolocation, quick city selection; Docker/docker-compose. https://github.com/darigabeisenbay/WeatherBot (b) Smart Campus – Room Availability Checker: Node.js, no npm dependencies, deterministic booking rules with reason codes, node:test tests, optional LLM "explain" feature with server-side validation. https://github.com/darigabeisenbay/smartCampus (c) CurrencyConverter – Java console app (Maven, OkHttp, org.json) using the Open Exchange Rates API. https://github.com/darigabeisenbay/CurrencyConverter – linked at the owner's request (2026-12-05); its source contained a hard-coded API key, the owner was advised to revoke it. (The former 4th card "This website" was removed at the owner's request.) |
| Plans | Continue studying in her field abroad in Europe (already preparing the documents); build a career in a big-tech company. |
| Contacts | LinkedIn https://www.linkedin.com/in/dariga-beisenbay-650831403 (tracking parameters removed); GitHub https://github.com/darigabeisenbay ; plus an on-site contact form (messages stored server-side, read by the owner). |
| Photos | assets/img/dariga-kbtu.jpg (selfie in KBTU polo – owner's own photo); assets/img/ent-award.jpg (owner with the UNT certificate; the other person's face, bystanders and the signer's signature are blurred; EXIF removed). |
| Style wish | "As creative as possible": bright colours, slightly unusual colour animations. |

## Design concept (chosen)
Version 1 (2026-11-30): "Blueprint & colour" – deep navy blueprint with bright violet/coral/sun/cyan gradients.
**Version 2 (2026-12-03, owner feedback):** the owner asked for a more beautiful interface, **no blue**, a **beige** palette and
more advanced animation. New concept "Architect's sketchbook": warm cream paper with pencil grid and paper grain, sepia/terracotta
ink drawings that draw themselves, watercolour washes (terracotta, gold, rose, sage) that slowly morph, serif headings,
polaroid photo with tape. Advanced motion (motion.js, skipped with `prefers-reduced-motion`): word-by-word title reveal,
inked heading underlines, scroll progress line, parallax washes, custom cursor ring, magnetic buttons, 3D card tilt with sheen,
marquee of subjects and interests, cross-page View Transitions.
