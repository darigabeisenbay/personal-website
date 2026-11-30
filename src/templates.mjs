// Public entry point of the templates (used by src/build.mjs and the tests).
// The markup lives in small modules: lib/ (helpers, site structure), partials/ (layout, header, footer, drawings,
// links, picture) and pages/ (one file per page). Every text comes from content/<lang>.json and is escaped with esc().
import { layout } from './partials/layout.mjs';
import { home } from './pages/home.mjs';
import { education } from './pages/education.mjs';
import { projects } from './pages/projects.mjs';
import { life } from './pages/life.mjs';
import { plans } from './pages/plans.mjs';
import { contact } from './pages/contact.mjs';
import { notFound } from './pages/not-found.mjs';

export { esc } from './lib/html.mjs';
export { LANGS, PAGES, pageUrl } from './lib/site.mjs';
export { renderRootIndex } from './pages/root-index.mjs';
export { renderRoot404 } from './pages/root-404.mjs';

const RENDER = { index: home, education, projects, life, plans, contact, 404: notFound };

/** Render one page (one of PAGES or '404') of one language. */
export function renderPage(c, page) {
  return layout(c, page, RENDER[page](c));
}
