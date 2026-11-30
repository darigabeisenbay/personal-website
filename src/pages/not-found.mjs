// Localized 404 page (/<lang>/404.html).
import { esc } from '../lib/html.mjs';
import { pageUrl } from '../lib/site.mjs';
import { arrowLink } from '../partials/links.mjs';
import { notFoundArt } from '../partials/page-head.mjs';

export function notFound(c) {
  const t = c.notFound;
  return `<section class="not-found">
${notFoundArt()}
<p class="nf-code" aria-hidden="true">404</p>
<h1 class="gradient-text">${esc(t.h1)}</h1>
<p class="lead">${esc(t.text)}</p>
<p>${arrowLink('btn btn-primary', pageUrl(c.lang.code, 'index'), t.homeLink)}</p>
</section>`;
}
