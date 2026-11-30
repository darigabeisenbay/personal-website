// Site footer: page links + privacy link, language links, copyright line.
import { esc } from '../lib/html.mjs';
import { pageUrl } from '../lib/site.mjs';
import { langLinks, pageLinks } from './nav.mjs';

export function footer(c, page) {
  const langs = langLinks(c, page, (o) => esc(o.lang.name)).join(' <span aria-hidden="true">·</span> ');
  return `<footer class="site-footer">
<div class="footer-inner">
<p class="footer-brand">${esc(c.common.footerText)}</p>
<nav aria-label="${esc(c.common.footerNavLabel)}"><ul class="footer-links">${pageLinks(c, page)}<li><a href="${pageUrl(c.lang.code, 'contact')}#privacy">${esc(c.common.privacy)}</a></li></ul></nav>
<p class="footer-langs">${langs}</p>
<p class="footer-rights">© ${esc(c.__year)} ${esc(c.common.siteName)}. ${esc(c.common.rights)}</p>
</div>
</footer>`;
}
