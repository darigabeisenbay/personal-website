// Site header: logo, disclosure menu button, main navigation and KK / RU / EN switch.
import { esc } from '../lib/html.mjs';
import { pageUrl } from '../lib/site.mjs';
import { ICONS } from './drawings.mjs';
import { langLinks, pageLinks } from './nav.mjs';

/** Language switch: visible short code is part of the accessible name (WCAG 2.5.3, review R-08) + full name. */
function langSwitch(c, page) {
  const items = langLinks(c, page, (o) => `<span>${esc(o.lang.short)}</span><span class="visually-hidden" lang="${esc(o.lang.code)}"> – ${esc(o.lang.name)}</span>`)
    .map((a) => `<li>${a}</li>`).join('');
  return `<nav class="lang-switch" aria-label="${esc(c.common.langLabel)}"><ul>${items}</ul></nav>`;
}

export function header(c, page) {
  return `<header class="site-header">
<div class="header-inner">
<a class="logo" href="${pageUrl(c.lang.code, 'index')}" aria-label="${esc(c.common.homeLinkLabel)}">${ICONS.logo}<span>${esc(c.common.siteName)}</span></a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" hidden><span class="menu-icon" aria-hidden="true"></span>${esc(c.common.menu)}</button>
<nav id="site-nav" class="site-nav" aria-label="${esc(c.common.navLabel)}"><ul>${pageLinks(c, page)}</ul></nav>
${langSwitch(c, page)}
</div>
</header>`;
}
