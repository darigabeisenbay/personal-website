// Heading block of the inner pages: h1 + intro and a small blueprint drawing.
import { esc } from '../lib/html.mjs';
import { blueprint } from './drawings.mjs';

export function pageHead(t, id) {
  return `<header class="page-head">
<div class="page-head-text reveal">
<h1 class="gradient-text">${esc(t.h1)}</h1>
<p class="lead">${esc(t.intro)}</p>
</div>
<div class="page-head-art">${blueprint(id, 'bp-small')}</div>
</header>`;
}

/** Small drawing above the 404 heading (localized and root 404). */
export function notFoundArt() {
  return `<div class="nf-art">${blueprint('nf', 'bp-small')}</div>`;
}
