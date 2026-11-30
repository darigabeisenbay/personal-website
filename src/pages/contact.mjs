// Contact: profile links, privacy note and the contact form (works without JS, see php/contact.php).
import { esc } from '../lib/html.mjs';
import { ICONS } from '../partials/drawings.mjs';
import { externalLink } from '../partials/links.mjs';
import { pageHead } from '../partials/page-head.mjs';

/** Labelled form field with hint and (initially hidden) error; `control(attrs)` renders the input/textarea. */
function field(id, label, hint, error, control) {
  return `<div class="field">
<label for="f-${id}">${esc(label)}</label>
<p class="hint" id="f-${id}-hint">${esc(hint)}</p>
${control(`id="f-${id}" name="${id}" aria-describedby="f-${id}-hint" data-error="${esc(error)}"`)}
<p class="field-error" id="f-${id}-error" hidden></p>
</div>`;
}

export function contact(c) {
  const t = c.contact;
  const status = Object.entries(t.status);
  // site.js reads the localized status texts from data-status-* ...
  const statusAttrs = status.map(([k, v]) => ` data-status-${k}="${esc(v)}"`).join('');
  // ... and without JS contact.php redirects to ?status=<code>#status-<code>; CSS shows only the :target message.
  const statusMsgs = status
    .map(([k, v]) => `<p class="form-status-msg ${k === 'sent' ? 'is-success' : 'is-error'}" id="status-${k}">${esc(v)}</p>`).join('');
  return `${pageHead(t, 'contact')}
<div class="contact-grid">
<div class="contact-side">
<section class="card reveal" aria-labelledby="profiles-title">
<h2 id="profiles-title">${esc(t.profilesTitle)}</h2>
<ul class="profile-links">
<li>${externalLink(c, t.linkedin.url, t.linkedin.label, 'profile')}</li>
<li>${externalLink(c, t.github.url, t.github.label, 'profile')}</li>
</ul>
</section>
<section class="card reveal" id="privacy" aria-labelledby="privacy-title">
<h2 id="privacy-title">${esc(t.privacyTitle)}</h2>
${t.privacy.map((p) => `<p>${esc(p)}</p>`).join('\n')}
</section>
</div>
<section class="card form-card" id="form" aria-labelledby="form-title">
<h2 id="form-title">${esc(t.formTitle)}</h2>
<div id="form-status" class="form-status" role="status" aria-live="polite" aria-atomic="true"${statusAttrs}>${statusMsgs}</div>
<p class="hint">${esc(t.requiredNote)}</p>
<form id="contact-form" class="contact-form" action="/contact.php" method="post" accept-charset="UTF-8" data-error-summary="${esc(t.errors.summary)}">
<input type="hidden" name="lang" value="${esc(c.lang.code)}">
<input type="hidden" name="ts" id="f-ts" value="">
${field('name', t.nameLabel, t.nameHint, t.errors.name, (a) => `<input ${a} type="text" autocomplete="name" required minlength="2" maxlength="60">`)}
${field('contact', t.contactLabel, t.contactHint, t.errors.contact, (a) => `<input ${a} type="text" inputmode="email" autocomplete="email" spellcheck="false" autocapitalize="off" required minlength="3" maxlength="100" pattern="@[A-Za-z0-9_]{5,32}|[^\\s@]+@[^\\s@]+\\.[^\\s@]+">`)}
${field('message', t.messageLabel, t.messageHint, t.errors.message, (a) => `<textarea ${a} rows="7" required minlength="10" maxlength="1000"></textarea>`)}
<div class="hp" aria-hidden="true"><label for="f-website">${esc(t.honeypotLabel)}</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
<button class="btn btn-primary" type="submit">${esc(t.submit)}${ICONS.arrow}</button>
</form>
</section>
</div>`;
}
