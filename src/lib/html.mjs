// Small HTML helpers shared by all templates. Every value that ends up in the markup goes through esc().

/** Escape text for HTML element content and attribute values. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Attribute string from an object, in insertion order, each with a leading space.
 * `true` renders a boolean attribute, `false` / `null` / `undefined` are left out, everything else is escaped.
 */
export function attrs(obj) {
  return Object.entries(obj)
    .filter(([, v]) => v !== false && v !== null && v !== undefined)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join('');
}

/** `<li>` elements with escaped text, no separator (used for tag lists and checklists). */
export function listItems(items) {
  return items.map((x) => `<li>${esc(x)}</li>`).join('');
}
