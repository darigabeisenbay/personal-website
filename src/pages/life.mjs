// Life: hobbies (reading, drawing) and community (volunteering, mentoring).
import { esc } from '../lib/html.mjs';
import { ICONS } from '../partials/drawings.mjs';
import { pageHead } from '../partials/page-head.mjs';

function iconCard(item, icon) {
  return `<article class="card reveal icon-card">${ICONS[icon]}<h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></article>`;
}

/** Section with a heading and two icon cards. */
function pair(id, title, cards) {
  return `<section class="section" aria-labelledby="${id}">
<h2 id="${id}">${esc(title)}</h2>
<div class="cards cards-2">
${cards.map(([item, icon]) => iconCard(item, icon)).join('\n')}
</div>
</section>`;
}

export function life(c) {
  const t = c.life;
  return `${pageHead(t, 'life')}
${pair('hobbies-title', t.hobbiesTitle, [[t.reading, 'book'], [t.drawing, 'drawing']])}
${pair('community-title', t.communityTitle, [[t.volunteering, 'hands'], [t.mentoring, 'mentor']])}`;
}
