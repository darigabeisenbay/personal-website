#!/usr/bin/env node
// Static site build: content/*.json + src/templates.mjs -> dist/
// Usage: node src/build.mjs            (optional env SITE_URL=https://example.infinityfreeapp.com for absolute hreflang/canonical)
// Exits with code 1 if the language files do not have identical key structures.

import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LANGS, PAGES, renderPage, renderRootIndex, renderRoot404 } from './templates.mjs';
import { ASSET } from './lib/site.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

/** Describe the shape of a JSON value as a set of key paths ("a.b[0].c"). */
export function keyPaths(value, prefix = '', out = new Map()) {
  if (Array.isArray(value)) {
    out.set(prefix, `array(${value.length})`);
    value.forEach((v, i) => keyPaths(v, `${prefix}[${i}]`, out));
  } else if (value !== null && typeof value === 'object') {
    out.set(prefix || '(root)', 'object');
    for (const k of Object.keys(value)) keyPaths(value[k], prefix ? `${prefix}.${k}` : k, out);
  } else {
    out.set(prefix, typeof value);
  }
  return out;
}

/**
 * Compare the key structure of all languages against each other.
 * Returns a list of human-readable problems (empty list = OK).
 */
export function compareKeys(contents) {
  const problems = [];
  const langs = Object.keys(contents);
  const maps = Object.fromEntries(langs.map((l) => [l, keyPaths(contents[l])]));
  const all = new Set(langs.flatMap((l) => [...maps[l].keys()]));
  for (const path of all) {
    const types = langs.map((l) => maps[l].get(path));
    langs.forEach((l, i) => {
      if (types[i] === undefined) {
        const has = langs.filter((_, j) => types[j] !== undefined).join(', ');
        problems.push(`${l}: missing key "${path}" (present in ${has})`);
      }
    });
    const present = types.filter((t) => t !== undefined);
    if (present.length === langs.length && new Set(present).size > 1) {
      problems.push(`type/length mismatch at "${path}": ${langs.map((l, i) => `${l}=${types[i]}`).join(', ')}`);
    }
  }
  // Empty strings count as missing translations.
  for (const l of langs) {
    for (const [path, type] of maps[l]) {
      if (type === 'string' && getPath(contents[l], path).trim() === '') problems.push(`${l}: empty text at "${path}"`);
    }
  }
  return problems;
}

function getPath(obj, path) {
  return path.split(/\.|\[(\d+)\]/).filter((p) => p !== undefined && p !== '').reduce((o, k) => o?.[k], obj);
}

export async function loadContent(dir = join(ROOT, 'content')) {
  const contents = {};
  for (const l of LANGS) {
    const raw = await readFile(join(dir, `${l}.json`), 'utf8');
    try {
      contents[l] = JSON.parse(raw);
    } catch (e) {
      throw new Error(`content/${l}.json is not valid JSON: ${e.message}`);
    }
    if (contents[l]?.lang?.code !== l) throw new Error(`content/${l}.json: lang.code must be "${l}"`);
  }
  return contents;
}

async function write(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data, 'utf8');
}

export async function build({ quiet = false } = {}) {
  const contents = await loadContent();
  const problems = compareKeys(contents);
  if (problems.length) {
    const err = new Error(`Content key check failed:\n  - ${problems.join('\n  - ')}`);
    err.code = 'KEYS';
    throw err;
  }

  const site = (process.env.SITE_URL || '').trim();
  if (!site) {
    console.warn('warning: SITE_URL is not set – hreflang links are relative and no canonical link is written. ' +
      'For the release build run: SITE_URL=https://<subdomain> node src/build.mjs');
  }
  ASSET.v = createHash('sha256')
    .update(await readFile(join(ROOT, 'assets/css/site.css')))
    .update(await readFile(join(ROOT, 'assets/js/site.js')))
    .update(await readFile(join(ROOT, 'assets/js/motion.js')))
    .digest('hex').slice(0, 10);
  const year = new Date().getFullYear();
  for (const l of LANGS) {
    Object.defineProperty(contents[l], '__all', { value: contents, enumerable: false });
    Object.defineProperty(contents[l], '__site', { value: site, enumerable: false });
    Object.defineProperty(contents[l], '__year', { value: year, enumerable: false });
  }

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  const files = [];
  for (const l of LANGS) {
    for (const p of [...PAGES, '404']) {
      const out = join(DIST, l, `${p}.html`);
      await write(out, renderPage(contents[l], p));
      files.push(out);
    }
  }
  await write(join(DIST, 'index.html'), renderRootIndex(contents, site));
  await write(join(DIST, '404.html'), renderRoot404(contents));
  files.push(join(DIST, 'index.html'), join(DIST, '404.html'));

  await cp(join(ROOT, 'assets'), join(DIST, 'assets'), { recursive: true });
  await cp(join(ROOT, 'php', 'contact.php'), join(DIST, 'contact.php'));
  await cp(join(ROOT, 'php', 'htaccess-root.txt'), join(DIST, '.htaccess'));
  await mkdir(join(DIST, 'private-data'), { recursive: true });
  await cp(join(ROOT, 'php', 'htaccess-private.txt'), join(DIST, 'private-data', '.htaccess'));

  if (!quiet) console.log(`Built ${files.length} HTML pages into ${DIST}`);
  return { files, dist: DIST };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  build().catch((e) => {
    console.error(e.code === 'KEYS' ? e.message : e.stack || e);
    process.exit(1);
  });
}

export { ROOT, DIST };
