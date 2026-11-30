// Site structure: languages, pages and URLs.

export const LANGS = ['kk', 'ru', 'en'];
export const PAGES = ['index', 'education', 'projects', 'life', 'plans', 'contact'];

/** Content key (section of content/<lang>.json) of each generated page. */
export const PAGE_KEY = {
  index: 'home',
  education: 'education',
  projects: 'projects',
  life: 'life',
  plans: 'plans',
  contact: 'contact',
  404: 'notFound',
};

/** Root-relative URL of a page in a language. */
export function pageUrl(lang, page) {
  return `/${lang}/${page}.html`;
}

/** Absolute URL if SITE_URL is configured, otherwise root-relative. */
export function fullUrl(site, path) {
  return site ? site.replace(/\/+$/, '') + path : path;
}

/** Cache-busting version of site.css/site.js, set by build.mjs from a content hash (review R-11). */
export const ASSET = { v: 'dev' };
