// Projects: one card per project with tech stack; repository link only where content provides a URL.
import { esc, listItems } from '../lib/html.mjs';
import { externalLink } from '../partials/links.mjs';
import { pageHead } from '../partials/page-head.mjs';

const ORDER = ['weatherbot', 'smartcampus', 'currency'];

export function projects(c) {
  const t = c.projects;
  const cards = ORDER.map((k) => {
    const p = t.items[k];
    const link = p.url ? `<p class="project-link">${externalLink(c, p.url, t.repoLink, 'btn btn-ghost')}</p>` : '';
    return `<article class="card project reveal" id="project-${k}">
<h2>${esc(p.name)}</h2>
<p>${esc(p.text)}</p>
<h3 class="stack-label">${esc(t.stackLabel)}</h3>
<ul class="tags">${listItems(p.stack)}</ul>
${link}
</article>`;
  }).join('\n');
  return `${pageHead(t, 'proj')}
<div class="cards cards-3">
${cards}
</div>`;
}
