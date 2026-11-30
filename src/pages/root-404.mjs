// Language-neutral fallback 404 (/404.html): the message in all three languages.
import { esc } from '../lib/html.mjs';
import { LANGS, pageUrl } from '../lib/site.mjs';
import { backdrop } from '../partials/drawings.mjs';
import { documentShell, multilingualSkipLink } from '../partials/layout.mjs';
import { notFoundArt } from '../partials/page-head.mjs';

/** Language-neutral 404 (/404.html), served by ErrorDocument for any missing URL. */
export function renderRoot404(all) {
  const blocks = LANGS.map((l) => `<p lang="${l}">${esc(all[l].root.notFound)} <a href="${pageUrl(l, 'index')}" hreflang="${l}">${esc(all[l].root.notFoundLink)}</a></p>`).join('\n');
  const body = `${multilingualSkipLink(all)}
${backdrop()}
<main id="main" tabindex="-1" class="main chooser">
<section class="not-found">
${notFoundArt()}
<h1 class="nf-code gradient-text">404</h1>
${blocks}
</section>
</main>`;
  return documentShell({
    lang: 'en',
    title: `404 – ${LANGS.map((l) => all[l].notFound.h1).join(' · ')}`,
    description: LANGS.map((l) => all[l].notFound.description).join(' '),
    robots: 'noindex',
    bodyAttrs: ' data-page="root-404"',
    body,
  });
}
