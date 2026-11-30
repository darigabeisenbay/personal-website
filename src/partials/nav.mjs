// Navigation lists shared by the header and the footer.
import { attrs, esc } from '../lib/html.mjs';
import { LANGS, PAGES, pageUrl } from '../lib/site.mjs';

/** `<li>` links to the six main pages in the current language; the current page gets aria-current="page". */
export function pageLinks(c, page) {
  return PAGES.map((p) => `<li><a href="${pageUrl(c.lang.code, p)}"${p === page ? ' aria-current="page"' : ''}>${esc(c.nav[p])}</a></li>`).join('');
}

/**
 * Links to the same page in every language, each rendered by `label(content of that language)`.
 * The current language gets aria-current="true".
 */
export function langLinks(c, page, label) {
  return LANGS.map((l) => `<a${attrs({ href: pageUrl(l, page), lang: l, hreflang: l, 'aria-current': l === c.lang.code && 'true' })}>${label(c.__all[l])}</a>`);
}
