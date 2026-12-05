# Content inventory, privacy and ethics

## 1. Content inventory (all three languages)
Every item exists in `content/kk.json`, `content/ru.json` and `content/en.json` under the same key; the build fails if a key is missing.

| Page | Content item | KK | RU | EN | Source / owner | Classification |
|---|---|---|---|---|---|---|
| all | Navigation labels, buttons, footer, skip link, language names | ✓ | ✓ | ✓ | written for the site | public |
| all | Page titles + meta descriptions | ✓ | ✓ | ✓ | written for the site | public |
| Home | First name, short introduction, KBTU, major, year | ✓ | ✓ | ✓ | owner (brief) | public |
| Home | Photo `dariga-kbtu.jpg` (selfie in KBTU polo) | alt ✓ | alt ✓ | alt ✓ | owner's own photo, © Dariga | public (owner consent) |
| Education | KBTU, major, 3rd year | ✓ | ✓ | ✓ | owner | public |
| Education | School No. 40, Almaty Region, 2024, Altyn Belgi | ✓ | ✓ | ✓ | owner | public |
| Education | UNT certificate: 133 points, JUZ40, 50,000 ₸ + photo `ent-award.jpg` | ✓ | ✓ | ✓ | owner; photo owned by Dariga; certificate design © JUZ40 (shown only as part of a personal photo) | public at owner's explicit request – see 3.1 |
| Education | 5 completed subjects with descriptions | ✓ | ✓ | ✓ | owner | public (no course grades) |
| Projects | WeatherBot, Smart Campus, CurrencyConverter (+ GitHub links; CurrencyConverter linked at the owner's request 2026-12-05) | ✓ | ✓ | ✓ | owner's public GitHub repositories, checked 2026-11-30 | public |
| Life | Reading, architectural drawing, volunteering, mentoring at KBTU | ✓ | ✓ | ✓ | owner | public |
| Plans | Study in Europe, big-tech career | ✓ | ✓ | ✓ | owner | public |
| Contact | LinkedIn URL (tracking parameters removed), GitHub URL | ✓ | ✓ | ✓ | owner | public |
| Contact | Form labels, validation and status messages, privacy statement | ✓ | ✓ | ✓ | written for the site | public |
| all | Blueprint drawings, icons | – | – | – | drawn for this site as inline SVG (no external icons or logos) | public |

## 2. Personal details – public / private / omitted

| Detail | Decision | Reason |
|---|---|---|
| First name (Dariga) | Public | needed to identify the site owner |
| Surname | Omitted from page text | appears only inside the LinkedIn/GitHub URLs and the certificate in the photo, which the owner already publishes |
| University, major, year | Public | required content |
| High school number, region, graduation year, gold medal | Public | required content; the school is not a home address |
| UNT score 133 (award certificate) | Public at owner's request | see 3.1 |
| Course grades, GPA, transcripts, diplomas, ID numbers | Omitted | prohibited by the course brief |
| Phone, home address, personal e-mail, date of birth | Omitted | prohibited / unnecessary – contact via form, LinkedIn, GitHub |
| Faces of other people in the award photo, signature of the certificate signer | Omitted (blurred) | no permission from those people; the other person in the photo was not asked yet → blurred |
| Photo metadata (EXIF, location) | Omitted | stripped on export; checked by a test |
| Visitors' messages | Private | stored in `private-data/` (HTTP access denied); visitor IP only as a salted hash |

## 3. Privacy and ethical risk assessment

| Risk | Assessment | Measures |
|---|---|---|
| **Oversharing** | A personal website is public and permanent (archives, search engines). Location details, schedules or documents could be combined by strangers. | Only the facts in the brief; no phone/address/e-mail; school given as "No. 40, Almaty Region" only; no documents; photos checked for background details and EXIF. |
| **Third parties in photos** | The award photo shows another person, bystanders and a signer's signature. | All blurred; if the other person agrees, the unblurred version can be used later (written permission kept by the owner). |
| **Copyright** | Photos are the owner's; the certificate design belongs to JUZ40; the course slides and sample websites (Mihail Eric, Lex Fridman, Karpathy) were only studied, not copied. No third-party icons, fonts or images are used. | Every asset listed in §1 with its owner; code MIT, content © Dariga. |
| **False claims** | AI-generated text tends to embellish ("expert", "award-winning", invented skills or dates). | Brief = single source of truth; AGENTS.md forbids invented facts; every sentence reviewed by the owner; a test searches for forbidden words such as "expert", "fluent", "award-winning". |
| **Bias in generated text** | Generated texts may be stereotyped (e.g. gendered wording, over-modest or over-promotional tone) or translate unevenly (Kazakh weaker than English). | Neutral first-person tone; same structure and meaning in all three languages; Kazakh and Russian reviewed by the owner (native speaker). |
| **Account security** | Hosting (InfinityFree), GitHub, LinkedIn and the AI tool accounts could be taken over; leaked API keys in public repositories (found: CurrencyConverter contains a hard-coded key). | Unique passwords + 2FA on GitHub, e-mail and LinkedIn; InfinityFree password not shared or stored in the repo; no secrets in the repo (test); owner advised to revoke the CurrencyConverter key and remove it from the history; the repository is linked at her request (2026-12-05) |
| **Visitors' data** | The form collects a name and a contact address. | Only necessary fields; privacy statement next to the form in 3 languages; no cookies, no trackers; messages not published; deletion on request. |

### 3.1 Note on the UNT score
The course brief forbids publishing *grades*. The owner explicitly asked to show the UNT certificate photo. It is treated as a
public award (a certificate from an education centre, already presented publicly at an event), not as a course grade or
transcript; no university grades are shown. If the teacher considers it a grade, it can be removed by deleting one block in
`content/*.json` (`education.award`) – documented as a known decision.

## 4. Contact method
Contact form (name, contact address of the visitor's choice, message) + LinkedIn + GitHub. No personal e-mail or phone number is
published. Privacy statement shown under the form and on the contact page in KK, RU and EN.
