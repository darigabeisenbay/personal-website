// Plans: study in Europe, career, next steps, call to action.
import { esc, listItems } from '../lib/html.mjs';
import { pageUrl } from '../lib/site.mjs';
import { ICONS } from '../partials/drawings.mjs';
import { arrowLink } from '../partials/links.mjs';
import { pageHead } from '../partials/page-head.mjs';

function goal(id, item, icon) {
  return `<section class="card reveal icon-card" aria-labelledby="${id}">${ICONS[icon]}<h2 id="${id}">${esc(item.title)}</h2><p>${esc(item.text)}</p></section>`;
}

export function plans(c) {
  const t = c.plans;
  return `${pageHead(t, 'plans')}
<div class="cards cards-2">
${goal('europe-title', t.europe, 'globe')}
${goal('career-title', t.career, 'tower')}
</div>
<section class="section card reveal" aria-labelledby="next-title">
<h2 id="next-title">${esc(t.nextTitle)}</h2>
<ul class="checklist">${listItems(t.next)}</ul>
</section>
<section class="strip card reveal" aria-labelledby="plans-cta">
<h2 id="plans-cta" class="strip-text">${esc(t.ctaText)}</h2>
${arrowLink('btn btn-primary', `${pageUrl(c.lang.code, 'contact')}#form`, t.ctaLink)}
</section>`;
}
