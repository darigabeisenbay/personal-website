// Decorative inline SVGs: small icons and the architectural "blueprint" line drawing.
// All of them are aria-hidden; they contain no text.

export const ICONS = {
  external:
    '<svg class="icon-ext" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="14" height="14"><path d="M6 3H3v10h10v-3M9 2h5v5M14 2 7 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow:
    '<svg class="icon-arrow" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="16" height="16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  logo:
    '<svg class="logo-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32" width="32" height="32"><path d="M4 28h24M7 28V14L16 6l9 8v14M13 28v-7a3 3 0 0 1 6 0v7"/></svg>',
  book: icon('<path d="M6 10c7-3 13-2 18 3 5-5 11-6 18-3v28c-7-3-13-2-18 3-5-5-11-6-18-3z M24 13v28" />'),
  drawing: icon('<path d="M8 40h32M12 40V22l12-10 12 10v18M20 40V30h8v10M24 4v4M18 22h12" />'),
  hands: icon('<path d="M24 40S8 30 8 18a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 12-16 22-16 22z" />'),
  mentor: icon('<path d="M24 6l20 9-20 9-20-9zM12 19v10c0 4 6 7 12 7s12-3 12-7V19M44 15v12" />'),
  medal: icon('<path d="M16 4l8 14 8-14M18 4h12" /><circle cx="24" cy="30" r="12" /><path d="M24 22l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z" />'),
  globe: icon('<circle cx="24" cy="24" r="18" /><path d="M6 24h36M24 6c6 6 6 30 0 36M24 6c-6 6-6 30 0 36" />'),
  tower: icon('<path d="M10 44V14h12v30M22 44V4h16v40M6 44h36M14 20h4M14 27h4M14 34h4M27 10h6M27 17h6M27 24h6M27 31h6" />'),
};

/** 48x48 line icon (stroke styled in CSS). */
function icon(shapes) {
  return `<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48">${shapes}</svg>`;
}

// Strokes of the building, in drawing order (data-i drives the animation delay in CSS).
const BLUEPRINT_LINES = [
  // ground + steps
  'M20 330H460',
  'M96 330V318H384V330',
  'M108 318V306H372V318',
  // entablature + pediment
  'M124 170H356V150H124Z',
  'M112 150L240 84L368 150Z',
  'M144 144L240 96L336 144',
  // columns
  'M140 306V170M160 306V170',
  'M190 306V170M210 306V170',
  'M270 306V170M290 306V170',
  'M320 306V170M340 306V170',
  // capitals and bases
  'M134 176H166M184 176H216M264 176H296M314 176H346',
  'M134 300H166M184 300H216M264 300H296M314 300H346',
  // arch with keystone
  'M222 306V236A18 18 0 0 1 258 236V306',
  'M234 218L240 214L246 218',
];

// Thin construction / dimension lines.
const BLUEPRINT_HELPERS = [
  'M240 60V346',
  'M96 344H384M96 338V350M384 338V350',
  'M60 330V84M54 330H66M54 84H66',
  'M430 40v40M430 40l-6 12M430 40l6 12',
];

/**
 * Inline SVG architectural line drawing (decorative).
 * Every stroke has pathLength="1" so CSS can draw it with stroke-dasharray/dashoffset.
 * `id` must be unique per page (it names the gradient).
 */
export function blueprint(id, cls = '') {
  const g = `bp-grad-${id}`;
  const strokes = BLUEPRINT_LINES.map((d, i) => `<path class="bp-line" data-i="${i}" pathLength="1" d="${d}"/>`).join('');
  const helpers = BLUEPRINT_HELPERS.map((d) => `<path class="bp-help" pathLength="1" d="${d}"/>`).join('');
  return `<svg class="blueprint${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid meet">
<defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="480" y2="360"><stop class="s1" offset="0"/><stop class="s2" offset="0.35"/><stop class="s3" offset="0.7"/><stop class="s4" offset="1"/></linearGradient></defs>
<circle class="bp-help" pathLength="1" cx="240" cy="236" r="62"/><circle class="bp-help" pathLength="1" cx="240" cy="122" r="12"/>${helpers}
<g class="bp-strokes" stroke="url(#${g})">${strokes}<circle class="bp-line" data-i="${BLUEPRINT_LINES.length}" pathLength="1" cx="240" cy="122" r="12"/></g>
</svg>`;
}

/** Fixed decorative background layers (watercolour washes, pencil grid, paper grain, pointer light). */
export function backdrop() {
  return '<div class="backdrop" aria-hidden="true"><div class="washes"><div class="aurora a1"></div><div class="aurora a2"></div><div class="aurora a3"></div></div><div class="grid-paper"></div><div class="grain"></div><div class="pointer-light"></div></div>';
}
