// Root language chooser (/index.html): all three languages on one page.
import { esc } from '../lib/html.mjs';
import { LANGS, fullUrl, pageUrl } from '../lib/site.mjs';
import { ICONS, backdrop, blueprint } from '../partials/drawings.mjs';
import { documentShell, hreflangLinks, multilingualSkipLink } from '../partials/layout.mjs';

/** The same text in every language, each part with its own lang attribute. */
function inAllLangs(all, text, sep) {
  return LANGS.map((l) => `<span lang="${l}">${esc(text(all[l]))}</span>`).join(` <span aria-hidden="true">${sep}</span> `);
}

/** Root language chooser (/index.html). */
export function renderRootIndex(all, site) {
  const buttons = LANGS.map((l) => `<li><a class="lang-btn card" href="${pageUrl(l, 'index')}" lang="${l}" hreflang="${l}"><span class="lang-btn-name">${esc(all[l].root.button)}</span><span class="lang-btn-code" aria-hidden="true">${esc(all[l].lang.short)}</span></a></li>`).join('\n');
  const cont = LANGS.map((l) => `<a class="btn btn-ghost" href="${pageUrl(l, 'index')}" lang="${l}" hreflang="${l}" data-continue="${l}" hidden>${esc(all[l].root.continue)}${ICONS.arrow}</a>`).join('\n');
  const body = `${multilingualSkipLink(all)}
${backdrop()}
<main id="main" tabindex="-1" class="main chooser">
${blueprint('root', 'bp-root')}
<h1 class="gradient-text">${inAllLangs(all, (x) => x.common.siteName, '·')}</h1>
<p class="lead">${inAllLangs(all, (x) => x.root.choose, '/')}</p>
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
    alternates: hreflangLinks(site, 'index', '/'),
    canonical: site ? fullUrl(site, '/') : '',
    bodyAttrs: ' data-page="root"',
    body,
  });
}
