// Projects: one card per project with tech stack; repository link only where content provides a URL.
import { esc, listItems } from '../lib/html.mjs';
import { externalLink } from '../partials/links.mjs';
import { pageHead } from '../partials/page-head.mjs';

const ORDER = ['weatherbot', 'smartcampus', 'currency', 'website'];

export function projects(c) {
  const t = c.projects;
  const cards = ORDER.map((k) => {
    const p = t.items[k];
    // CurrencyConverter must never be linked (its repository contains an API key) - it gets a "not public" badge.
    let link = '';
    if (p.url) link = `<p class="project-link">${externalLink(c, p.url, t.repoLink, 'btn btn-ghost')}</p>`;
    else if (k === 'currency') link = `<p class="project-link"><span class="badge">${esc(t.notPublic)}</span></p>`;
    return `<article class="card project reveal" id="project-${k}">
<h2>${esc(p.name)}</h2>
<p>${esc(p.text)}</p>
<h3 class="stack-label">${esc(t.stackLabel)}</h3>
<ul class="tags">${listItems(p.stack)}</ul>
${link}
</article>`;
  }).join('\n');
  return `${pageHead(t, 'proj')}
<div class="cards cards-2">
${cards}
</div>`;
}
