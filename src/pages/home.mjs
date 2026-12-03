// Home: hero with photo and drawing, cards to three sections, plans strip.
import { esc, listItems } from '../lib/html.mjs';
import { pageUrl } from '../lib/site.mjs';
import { blueprint } from '../partials/drawings.mjs';
import { arrowLink } from '../partials/links.mjs';
import { picture } from '../partials/picture.mjs';

export function home(c) {
  const t = c.home;
  const lang = c.lang.code;
  const cards = ['education', 'projects', 'life'].map((p, i) => `<article class="card reveal tilt-${i}">
<h3>${esc(c.nav[p])}</h3>
<p>${esc(t.cards[p].text)}</p>
${arrowLink('card-link', pageUrl(lang, p), t.cards[p].link)}
</article>`).join('\n');
  return `<section class="hero" aria-labelledby="hero-title">
<div class="hero-text">
<p class="kicker">${esc(t.kicker)}</p>
<h1 id="hero-title" class="gradient-text">${esc(t.h1)}</h1>
<p class="intro">${esc(t.intro)}</p>
<ul class="tags">${listItems(t.tags)}</ul>
<p>${esc(t.lead)}</p>
<p class="cta">${arrowLink('btn btn-primary', pageUrl(lang, 'projects'), t.ctaProjects)} <a class="btn btn-ghost" href="${pageUrl(lang, 'contact')}">${esc(t.ctaContact)}</a></p>
</div>
<div class="hero-art">
${blueprint('hero', 'bp-hero')}
<div class="photo-frame">${picture('dariga-kbtu', { alt: t.photoAlt, fetchpriority: 'high', decoding: 'async' })}</div>
</div>
</section>
<div class="marquee" aria-hidden="true"><div class="marquee-track">${[0, 1].map(() => t.marquee.map((m) => `<span>${esc(m)}</span>`).join('')).join('')}</div></div>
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
${arrowLink('btn btn-ghost', pageUrl(lang, 'plans'), t.plansLink)}
</section>`;
}
