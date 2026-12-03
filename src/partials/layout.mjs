// Document shell (<head> with meta, hreflang, canonical) and the page frame around <main>.
import { esc } from '../lib/html.mjs';
import { ASSET, LANGS, PAGE_KEY, fullUrl, pageUrl } from '../lib/site.mjs';
import { backdrop } from './drawings.mjs';
import { footer } from './footer.mjs';
import { header } from './header.mjs';

/** Complete HTML document. `alternates` is a ready-made block of <link> lines (or ''). */
export function documentShell({ lang, title, description, alternates = '', canonical = '', robots = '', bodyAttrs, body }) {
  return `<!DOCTYPE html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${robots ? `<meta name="robots" content="${esc(robots)}">\n` : ''}<meta name="color-scheme" content="light">
<meta name="theme-color" content="#f4ecdf">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}${alternates}<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/css/site.css?v=${esc(ASSET.v)}">
<script src="/assets/js/site.js?v=${esc(ASSET.v)}"></script>
<script src="/assets/js/motion.js?v=${esc(ASSET.v)}" defer></script>
</head>
<body${bodyAttrs}>
${body}
</body>
</html>
`;
}

/** hreflang alternates for kk/ru/en (`page` in each language) plus x-default (`defaultPath`). */
export function hreflangLinks(site, page, defaultPath) {
  return LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(fullUrl(site, pageUrl(l, page)))}">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${esc(fullUrl(site, defaultPath))}">\n`;
}

/** Skip link with the label in all three languages (language-neutral root pages). */
export function multilingualSkipLink(all) {
  return `<a class="skip-link" href="#main">${LANGS.map((l) => `<span lang="${l}">${esc(all[l].common.skip)}</span>`).join(' / ')}</a>`;
}

/** One page of one language: skip link, backdrop, header, <main>, footer. The localized 404 is noindex. */
export function layout(c, page, main) {
  const lang = c.lang.code;
  const t = c[PAGE_KEY[page]];
  const site = c.__site;
  const isError = page === '404';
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
    alternates: isError ? '' : hreflangLinks(site, page, page === 'index' ? '/' : pageUrl('en', page)),
    canonical: isError || !site ? '' : fullUrl(site, pageUrl(lang, page)),
    robots: isError ? 'noindex' : '',
    bodyAttrs: ` data-lang="${lang}" data-page="${page}"`,
    body,
  });
}
