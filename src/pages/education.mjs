// Education: university, school, achievements (Altyn Belgi, UNT certificate photo), completed subjects.
import { esc } from '../lib/html.mjs';
import { ICONS } from '../partials/drawings.mjs';
import { pageHead } from '../partials/page-head.mjs';
import { picture } from '../partials/picture.mjs';

export function education(c) {
  const t = c.education;
  const subjects = t.subjects.map((s, i) => `<li class="card subject reveal"><span class="subject-no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
<h3>${esc(s.name)}</h3>
<p>${esc(s.text)}</p></li>`).join('\n');
  return `${pageHead(t, 'edu')}
<div class="two-col">
<section class="card reveal" aria-labelledby="uni-title">
<h2 id="uni-title">${esc(t.universityTitle)}</h2>
<p class="big">${esc(t.universityName)}</p>
<dl class="facts">
<div><dt>${esc(t.majorLabel)}</dt><dd>${esc(t.major)}</dd></div>
<div><dt>${esc(t.yearLabel)}</dt><dd>${esc(t.year)}</dd></div>
</dl>
</section>
<section class="card reveal" aria-labelledby="school-title">
<h2 id="school-title">${esc(t.schoolTitle)}</h2>
<p>${esc(t.schoolText)}</p>
</section>
</div>
<section class="section" id="achievements" aria-labelledby="ach-title">
<h2 id="ach-title">${esc(t.achievementsTitle)}</h2>
<div class="achievements">
<article class="card reveal medal-card">
${ICONS.medal}
<h3>${esc(t.altynTitle)}</h3>
<p>${esc(t.altynText)}</p>
</article>
<article class="card reveal award-card">
<h3>${esc(t.awardTitle)}</h3>
<p>${esc(t.awardText)}</p>
<figure class="award-figure">
${picture('ent-award', { alt: t.awardAlt, loading: 'lazy', decoding: 'async' })}
<figcaption>${esc(t.awardCaption)}</figcaption>
</figure>
</article>
</div>
</section>
<section class="section" aria-labelledby="subjects-title">
<h2 id="subjects-title">${esc(t.subjectsTitle)}</h2>
<ol class="subjects cards">
${subjects}
</ol>
</section>`;
}
