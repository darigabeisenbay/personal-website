// Link building blocks shared by several pages.
import { esc } from '../lib/html.mjs';
import { ICONS } from './drawings.mjs';

/** External link: new tab, rel="noopener noreferrer" and a visually hidden "(opens in a new tab)" text. */
export function externalLink(c, href, text, cls) {
  return `<a class="ext ${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}<span class="visually-hidden"> ${esc(c.common.newTab)}</span>${ICONS.external}</a>`;
}

/** Internal call-to-action / card link with the arrow icon. */
export function arrowLink(cls, href, text) {
  return `<a class="${cls}" href="${esc(href)}">${esc(text)}${ICONS.arrow}</a>`;
}
