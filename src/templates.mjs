// Page templates for the static site generator.
// Every piece of text comes from content/<lang>.json and is escaped with esc() / attr().
// Templates contain markup only – no personal facts and no translatable text.

export const LANGS = ['kk', 'ru', 'en'];
export const PAGES = ['index', 'education', 'projects', 'life', 'plans', 'contact'];

// Content key of each generated page.
const PAGE_KEY = {
  index: 'home',
  education: 'education',
  projects: 'projects',
  life: 'life',
  plans: 'plans',
  contact: 'contact',
  404: 'notFound',
};

/** Escape text for HTML element content and attribute values. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Root-relative URL of a page in a language. */
export function pageUrl(lang, page) {
  return `/${lang}/${page}.html`;
}

/** Absolute URL if SITE_URL is configured, otherwise root-relative. */
function fullUrl(site, path) {
  return site ? site.replace(/\/+$/, '') + path : path;
}

// ---------------------------------------------------------------- small parts

function externalLink(c, href, text, cls = '') {
  return `<a class="ext${cls ? ' ' + cls : ''}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}<span class="visually-hidden"> ${esc(c.common.newTab)}</span>${ICONS.external}</a>`;
}

const ICONS = {
  external:
    '<svg class="icon-ext" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="14" height="14"><path d="M6 3H3v10h10v-3M9 2h5v5M14 2 7 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow:
    '<svg class="icon-arrow" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="16" height="16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  book:
    '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path d="M6 10c7-3 13-2 18 3 5-5 11-6 18-3v28c-7-3-13-2-18 3-5-5-11-6-18-3z M24 13v28" /></svg>',
  drawing:
    '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path d="M8 40h32M12 40V22l12-10 12 10v18M20 40V30h8v10M24 4v4M18 22h12" /></svg>',
  hands:
    '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path d="M24 40S8 30 8 18a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 12-16 22-16 22z" /></svg>',
  mentor:
    '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path d="M24 6l20 9-20 9-20-9zM12 19v10c0 4 6 7 12 7s12-3 12-7V19M44 15v12" /></svg>',
  medal:
    '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path d="M16 4l8 14 8-14M18 4h12" /><circle cx="24" cy="30" r="12" /><path d="M24 22l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z" /></svg>',
  globe:
    '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" /><path d="M6 24h36M24 6c6 6 6 30 0 36M24 6c-6 6-6 30 0 36" /></svg>',
  tower:
    '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path d="M10 44V14h12v30M22 44V4h16v40M6 44h36M14 20h4M14 27h4M14 34h4M27 10h6M27 17h6M27 24h6M27 31h6" /></svg>',
};

/**
 * Inline SVG architectural line drawing (decorative).
 * Every stroke has pathLength="1" so CSS can draw it with stroke-dasharray/dashoffset.
 */
function blueprint(id, cls = '') {
  const g = `bp-grad-${id}`;
  const lines = [
    // ground + steps
    'M20 330H460',
    'M96 330V318H384V330',
    'M108 318V306H372V318',
    // entablature + pediment
    'M124 170H356V150H124Z',
    'M112 150L240 84L368 150Z',
    'M144 144L240 96L336 144',
    // columns
    'M140 306V170M160 306V170',
    'M190 306V170M210 306V170',
    'M270 306V170M290 306V170',
    'M320 306V170M340 306V170',
    // capitals and bases
    'M134 176H166M184 176H216M264 176H296M314 176H346',
    'M134 300H166M184 300H216M264 300H296M314 300H346',
    // arch with keystone
    'M222 306V236A18 18 0 0 1 258 236V306',
    'M234 218L240 214L246 218',
  ];
  const construction = [
    'M240 60V346',
    'M96 344H384M96 338V350M384 338V350',
    'M60 330V84M54 330H66M54 84H66',
    'M430 40v40M430 40l-6 12M430 40l6 12',
  ];
  const strokes = lines.map((d, i) => `<path class="bp-line" data-i="${i}" pathLength="1" d="${d}"/>`).join('');
  const helpers = construction.map((d) => `<path class="bp-help" pathLength="1" d="${d}"/>`).join('');
  return `<svg class="blueprint${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid meet">
<defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="480" y2="360"><stop class="s1" offset="0"/><stop class="s2" offset="0.35"/><stop class="s3" offset="0.7"/><stop class="s4" offset="1"/></linearGradient></defs>
<circle class="bp-help" pathLength="1" cx="240" cy="236" r="62"/><circle class="bp-help" pathLength="1" cx="240" cy="122" r="12"/>${helpers}
<g class="bp-strokes" stroke="url(#${g})">${strokes}<circle class="bp-line" data-i="14" pathLength="1" cx="240" cy="122" r="12"/></g>
</svg>`;
}

// ---------------------------------------------------------------- layout

function header(c, page) {
  const lang = c.lang.code;
  const navItems = PAGES.map((p) => {
    const current = p === page ? ' aria-current="page"' : '';
    return `<li><a href="${pageUrl(lang, p)}"${current}>${esc(c.nav[p])}</a></li>`;
  }).join('');
  return `<header class="site-header">
<div class="header-inner">
<a class="logo" href="${pageUrl(lang, 'index')}" aria-label="${esc(c.common.homeLinkLabel)}"><svg class="logo-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32" width="32" height="32"><path d="M4 28h24M7 28V14L16 6l9 8v14M13 28v-7a3 3 0 0 1 6 0v7"/></svg><span>${esc(c.common.siteName)}</span></a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" hidden><span class="menu-icon" aria-hidden="true"></span>${esc(c.common.menu)}</button>
<nav id="site-nav" class="site-nav" aria-label="${esc(c.common.navLabel)}"><ul>${navItems}</ul></nav>
${langSwitch(c, page, 'lang-switch')}
</div>
</header>`;
}

function langSwitch(c, page, cls) {
  const items = LANGS.map((l) => {
    const other = c.__all[l];
    const current = l === c.lang.code ? ' aria-current="true"' : '';
    return `<li><a href="${pageUrl(l, page)}" lang="${l}" hreflang="${l}"${current}><span aria-hidden="true">${esc(other.lang.short)}</span><span class="visually-hidden">${esc(other.lang.name)}</span></a></li>`;
  }).join('');
  return `<nav class="${cls}" aria-label="${esc(c.common.langLabel)}"><ul>${items}</ul></nav>`;
}

function footer(c, page) {
  const lang = c.lang.code;
  const links = PAGES.map((p) => `<li><a href="${pageUrl(lang, p)}"${p === page ? ' aria-current="page"' : ''}>${esc(c.nav[p])}</a></li>`).join('');
  const langs = LANGS.map((l) => {
    const o = c.__all[l];
    return `<a href="${pageUrl(l, page)}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(o.lang.name)}</a>`;
  }).join(' <span aria-hidden="true">·</span> ');
  return `<footer class="site-footer">
<div class="footer-inner">
<p class="footer-brand">${esc(c.common.footerText)}</p>
<nav aria-label="${esc(c.common.footerNavLabel)}"><ul class="footer-links">${links}<li><a href="${pageUrl(lang, 'contact')}#privacy">${esc(c.common.privacy)}</a></li></ul></nav>
<p class="footer-langs">${langs}</p>
<p class="footer-rights">© ${c.__year} ${esc(c.common.siteName)}. ${esc(c.common.rights)}</p>
</div>
</footer>`;
}

function backdrop() {
  return '<div class="backdrop" aria-hidden="true"><div class="aurora a1"></div><div class="aurora a2"></div><div class="aurora a3"></div><div class="grid-paper"></div><div class="pointer-light"></div></div>';
}

function documentShell({ lang, title, description, alternates, canonical, robots, bodyAttrs, body }) {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ''}<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b1026">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}${alternates}<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/css/site.css">
<script src="/assets/js/site.js"></script>
</head>
<body${bodyAttrs}>
${body}
</body>
</html>
`;
}

function layout(c, page, main, opts = {}) {
  const lang = c.lang.code;
  const key = PAGE_KEY[page];
  const t = c[key];
  const site = c.__site;
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(fullUrl(site, pageUrl(l, page)))}">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${esc(fullUrl(site, page === 'index' ? '/' : pageUrl('en', page)))}">\n`;
  const body = `<a class="skip-link" href="#main">${esc(c.common.skip)}</a>
${backdrop()}
${header(c, page)}
<main id="main" tabindex="-1" class="main page-${page}">
${main}
</main>
${footer(c, page)}`;
  return documentShell({
    lang,
    title: t.title,
    description: t.description,
    alternates: page === '404' ? '' : alternates,
    canonical: page === '404' || !site ? '' : fullUrl(site, pageUrl(lang, page)),
    robots: opts.noindex ? 'noindex' : '',
    bodyAttrs: ` data-lang="${lang}" data-page="${page}"`,
    body,
  });
}

function pageHead(t, id) {
  return `<header class="page-head">
<div class="page-head-text reveal">
<h1 class="gradient-text">${esc(t.h1)}</h1>
<p class="lead">${esc(t.intro)}</p>
</div>
<div class="page-head-art">${blueprint(id, 'bp-small')}</div>
</header>`;
}

// ---------------------------------------------------------------- pages

function home(c) {
  const t = c.home;
  const lang = c.lang.code;
  const tags = t.tags.map((x) => `<li>${esc(x)}</li>`).join('');
  const cards = ['education', 'projects', 'life'].map((p, i) => `<article class="card reveal tilt-${i}">
<h3>${esc(c.nav[p])}</h3>
<p>${esc(t.cards[p].text)}</p>
<a class="card-link" href="${pageUrl(lang, p)}">${esc(t.cards[p].link)}${ICONS.arrow}</a>
</article>`).join('\n');
  return `<section class="hero" aria-labelledby="hero-title">
<div class="hero-text">
<p class="kicker">${esc(t.kicker)}</p>
<h1 id="hero-title" class="gradient-text">${esc(t.h1)}</h1>
<p class="intro">${esc(t.intro)}</p>
<ul class="tags">${tags}</ul>
<p>${esc(t.lead)}</p>
<p class="cta"><a class="btn btn-primary" href="${pageUrl(lang, 'projects')}">${esc(t.ctaProjects)}${ICONS.arrow}</a> <a class="btn btn-ghost" href="${pageUrl(lang, 'contact')}">${esc(t.ctaContact)}</a></p>
</div>
<div class="hero-art">
${blueprint('hero', 'bp-hero')}
<div class="photo-frame"><img src="/assets/img/dariga-kbtu.jpg" width="640" height="800" alt="${esc(t.photoAlt)}" fetchpriority="high" decoding="async"></div>
</div>
</section>
<section class="section" aria-labelledby="sections-title">
<h2 id="sections-title">${esc(t.sectionsTitle)}</h2>
<div class="cards cards-3">
${cards}
</div>
</section>
<section class="strip card reveal" aria-labelledby="plans-strip-title">
<div>
<h2 id="plans-strip-title">${esc(t.plansTitle)}</h2>
<p class="strip-text">${esc(t.plansText)}</p>
</div>
<a class="btn btn-ghost" href="${pageUrl(lang, 'plans')}">${esc(t.plansLink)}${ICONS.arrow}</a>
</section>`;
}

function education(c) {
  const t = c.education;
  const subjects = t.subjects.map((s, i) => `<li class="card subject reveal"><span class="subject-no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
<h3>${esc(s.name)}</h3>
<p>${esc(s.text)}</p></li>`).join('\n');
  return `${pageHead(t, 'edu')}
<div class="two-col">
<section class="card reveal" aria-labelledby="uni-title">
<h2 id="uni-title">${esc(t.universityTitle)}</h2>
<p class="big">${esc(t.universityName)}</p>
<dl class="facts">
<div><dt>${esc(t.majorLabel)}</dt><dd>${esc(t.major)}</dd></div>
<div><dt>${esc(t.yearLabel)}</dt><dd>${esc(t.year)}</dd></div>
</dl>
</section>
<section class="card reveal" aria-labelledby="school-title">
<h2 id="school-title">${esc(t.schoolTitle)}</h2>
<p>${esc(t.schoolText)}</p>
</section>
</div>
<section class="section" id="achievements" aria-labelledby="ach-title">
<h2 id="ach-title">${esc(t.achievementsTitle)}</h2>
<div class="achievements">
<article class="card reveal medal-card">
${ICONS.medal}
<h3>${esc(t.altynTitle)}</h3>
<p>${esc(t.altynText)}</p>
</article>
<article class="card reveal award-card">
<h3>${esc(t.awardTitle)}</h3>
<p>${esc(t.awardText)}</p>
<figure class="award-figure">
<img src="/assets/img/ent-award.jpg" width="620" height="910" alt="${esc(t.awardAlt)}" loading="lazy" decoding="async">
<figcaption>${esc(t.awardCaption)}</figcaption>
</figure>
</article>
</div>
</section>
<section class="section" aria-labelledby="subjects-title">
<h2 id="subjects-title">${esc(t.subjectsTitle)}</h2>
<ol class="subjects cards">
${subjects}
</ol>
</section>`;
}

function projects(c) {
  const t = c.projects;
  const order = ['weatherbot', 'smartcampus', 'currency', 'website'];
  const cards = order.map((k) => {
    const p = t.items[k];
    const stack = p.stack.map((s) => `<li>${esc(s)}</li>`).join('');
    let link;
    if (p.url) link = `<p class="project-link">${externalLink(c, p.url, t.repoLink, 'btn btn-ghost')}</p>`;
    else if (k === 'currency') link = `<p class="project-link"><span class="badge">${esc(t.notPublic)}</span></p>`;
    else link = '';
    return `<article class="card project reveal" id="project-${k}">
<h2>${esc(p.name)}</h2>
<p>${esc(p.text)}</p>
<h3 class="stack-label">${esc(t.stackLabel)}</h3>
<ul class="tags">${stack}</ul>
${link}
</article>`;
  }).join('\n');
  return `${pageHead(t, 'proj')}
<div class="cards cards-2">
${cards}
</div>`;
}

function life(c) {
  const t = c.life;
  const card = (item, icon) => `<article class="card reveal icon-card">${ICONS[icon]}<h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></article>`;
  return `${pageHead(t, 'life')}
<section class="section" aria-labelledby="hobbies-title">
<h2 id="hobbies-title">${esc(t.hobbiesTitle)}</h2>
<div class="cards cards-2">
${card(t.reading, 'book')}
${card(t.drawing, 'drawing')}
</div>
</section>
<section class="section" aria-labelledby="community-title">
<h2 id="community-title">${esc(t.communityTitle)}</h2>
<div class="cards cards-2">
${card(t.volunteering, 'hands')}
${card(t.mentoring, 'mentor')}
</div>
</section>`;
}

function plans(c) {
  const t = c.plans;
  const lang = c.lang.code;
  const next = t.next.map((x) => `<li>${esc(x)}</li>`).join('');
  return `${pageHead(t, 'plans')}
<div class="cards cards-2">
<section class="card reveal icon-card" aria-labelledby="europe-title">${ICONS.globe}<h2 id="europe-title">${esc(t.europe.title)}</h2><p>${esc(t.europe.text)}</p></section>
<section class="card reveal icon-card" aria-labelledby="career-title">${ICONS.tower}<h2 id="career-title">${esc(t.career.title)}</h2><p>${esc(t.career.text)}</p></section>
</div>
<section class="section card reveal" aria-labelledby="next-title">
<h2 id="next-title">${esc(t.nextTitle)}</h2>
<ul class="checklist">${next}</ul>
</section>
<section class="strip card reveal" aria-labelledby="plans-cta">
<h2 id="plans-cta" class="strip-text">${esc(t.ctaText)}</h2>
<a class="btn btn-primary" href="${pageUrl(lang, 'contact')}#form">${esc(t.ctaLink)}${ICONS.arrow}</a>
</section>`;
}

function contact(c) {
  const t = c.contact;
  const lang = c.lang.code;
  const statusAttrs = Object.entries(t.status).map(([k, v]) => ` data-status-${k}="${esc(v)}"`).join('');
  // No-JS fallback: contact.php redirects to ?status=<code>#status-<code>; CSS shows only the :target message.
  const statusMsgs = Object.entries(t.status)
    .map(([k, v]) => `<p class="form-status-msg ${k === 'sent' ? 'is-success' : 'is-error'}" id="status-${k}">${esc(v)}</p>`).join('');
  const field = (id, name, label, hint, error, input) => `<div class="field">
<label for="f-${id}">${esc(label)}</label>
<p class="hint" id="f-${id}-hint">${esc(hint)}</p>
${input(`id="f-${id}" name="${name}" aria-describedby="f-${id}-hint" data-error="${esc(error)}"`)}
<p class="field-error" id="f-${id}-error" hidden></p>
</div>`;
  return `${pageHead(t, 'contact')}
<div class="contact-grid">
<div class="contact-side">
<section class="card reveal" aria-labelledby="profiles-title">
<h2 id="profiles-title">${esc(t.profilesTitle)}</h2>
<ul class="profile-links">
<li>${externalLink(c, t.linkedin.url, t.linkedin.label, 'profile')}</li>
<li>${externalLink(c, t.github.url, t.github.label, 'profile')}</li>
</ul>
</section>
<section class="card reveal" id="privacy" aria-labelledby="privacy-title">
<h2 id="privacy-title">${esc(t.privacyTitle)}</h2>
${t.privacy.map((p) => `<p>${esc(p)}</p>`).join('\n')}
</section>
</div>
<section class="card form-card" id="form" aria-labelledby="form-title">
<h2 id="form-title">${esc(t.formTitle)}</h2>
<div id="form-status" class="form-status" role="status" aria-live="polite" aria-atomic="true"${statusAttrs}>${statusMsgs}</div>
<p class="hint">${esc(t.requiredNote)}</p>
<form id="contact-form" class="contact-form" action="/contact.php" method="post" accept-charset="UTF-8" data-error-summary="${esc(t.errors.summary)}">
<input type="hidden" name="lang" value="${lang}">
<input type="hidden" name="ts" id="f-ts" value="">
${field('name', 'name', t.nameLabel, t.nameHint, t.errors.name, (a) => `<input ${a} type="text" autocomplete="name" required minlength="2" maxlength="60">`)}
${field('contact', 'contact', t.contactLabel, t.contactHint, t.errors.contact, (a) => `<input ${a} type="text" inputmode="email" autocomplete="email" spellcheck="false" autocapitalize="off" required minlength="3" maxlength="100" pattern="@[A-Za-z0-9_]{5,32}|[^\\s@]+@[^\\s@]+\\.[^\\s@]+">`)}
${field('message', 'message', t.messageLabel, t.messageHint, t.errors.message, (a) => `<textarea ${a} rows="7" required minlength="10" maxlength="1000"></textarea>`)}
<div class="hp" aria-hidden="true"><label for="f-website">${esc(t.honeypotLabel)}</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
<button class="btn btn-primary" type="submit">${esc(t.submit)}${ICONS.arrow}</button>
</form>
</section>
</div>`;
}

function notFound(c) {
  const t = c.notFound;
  return `<section class="not-found">
<div class="nf-art">${blueprint('nf', 'bp-small')}</div>
<p class="nf-code" aria-hidden="true">404</p>
<h1 class="gradient-text">${esc(t.h1)}</h1>
<p class="lead">${esc(t.text)}</p>
<p><a class="btn btn-primary" href="${pageUrl(c.lang.code, 'index')}">${esc(t.homeLink)}${ICONS.arrow}</a></p>
</section>`;
}

const RENDER = { index: home, education, projects, life, plans, contact, 404: notFound };

/** Render one page of one language. */
export function renderPage(c, page) {
  return layout(c, page, RENDER[page](c), { noindex: page === '404' });
}

// ---------------------------------------------------------------- root pages (all languages)

/** Root language chooser (/index.html). */
export function renderRootIndex(all, site) {
  const names = LANGS.map((l) => `<span lang="${l}">${esc(all[l].common.siteName)}</span>`).join(' <span aria-hidden="true">·</span> ');
  const choose = LANGS.map((l) => `<span lang="${l}">${esc(all[l].root.choose)}</span>`).join(' <span aria-hidden="true">/</span> ');
  const buttons = LANGS.map((l) => `<li><a class="lang-btn card" href="${pageUrl(l, 'index')}" lang="${l}" hreflang="${l}"><span class="lang-btn-name">${esc(all[l].root.button)}</span><span class="lang-btn-code" aria-hidden="true">${esc(all[l].lang.short)}</span></a></li>`).join('\n');
  const cont = LANGS.map((l) => `<a class="btn btn-ghost" href="${pageUrl(l, 'index')}" lang="${l}" hreflang="${l}" data-continue="${l}" hidden>${esc(all[l].root.continue)}${ICONS.arrow}</a>`).join('\n');
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(fullUrl(site, pageUrl(l, 'index')))}">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${esc(fullUrl(site, '/'))}">\n`;
  const body = `<a class="skip-link" href="#main">${LANGS.map((l) => `<span lang="${l}">${esc(all[l].common.skip)}</span>`).join(' / ')}</a>
${backdrop()}
<main id="main" tabindex="-1" class="main chooser">
${blueprint('root', 'bp-root')}
<h1 class="gradient-text">${names}</h1>
<p class="lead">${choose}</p>
<ul class="lang-buttons">
${buttons}
</ul>
<p class="continue" data-continue-wrap>
${cont}
</p>
</main>`;
  return documentShell({
    lang: 'en',
    title: LANGS.map((l) => all[l].common.siteName).join(' · '),
    description: LANGS.map((l) => all[l].home.description).join(' '),
    alternates,
    canonical: site ? fullUrl(site, '/') : '',
    robots: '',
    bodyAttrs: ' data-page="root"',
    body,
  });
}

/** Language-neutral 404 (/404.html), served by ErrorDocument for any missing URL. */
export function renderRoot404(all) {
  const blocks = LANGS.map((l) => `<p lang="${l}">${esc(all[l].root.notFound)} <a href="${pageUrl(l, 'index')}" hreflang="${l}">${esc(all[l].root.notFoundLink)}</a></p>`).join('\n');
  const body = `<a class="skip-link" href="#main">${LANGS.map((l) => `<span lang="${l}">${esc(all[l].common.skip)}</span>`).join(' / ')}</a>
${backdrop()}
<main id="main" tabindex="-1" class="main chooser">
<section class="not-found">
<div class="nf-art">${blueprint('nf', 'bp-small')}</div>
<h1 class="nf-code gradient-text">404</h1>
${blocks}
</section>
</main>`;
  return documentShell({
    lang: 'en',
    title: `404 – ${LANGS.map((l) => all[l].notFound.h1).join(' · ')}`,
    description: LANGS.map((l) => all[l].notFound.description).join(' '),
    alternates: '',
    canonical: '',
    robots: 'noindex',
    bodyAttrs: ' data-page="root-404"',
    body,
  });
}
