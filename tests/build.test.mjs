// Build smoke tests (node:test, no dependencies). Run with: npm test
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareKeys, loadContent } from '../src/build.mjs';
import { esc, LANGS, PAGES } from '../src/templates.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const LANG_PAGES = [...PAGES, '404'];

let buildResult;
const html = {};

before(async () => {
  buildResult = spawnSync(process.execPath, [join(ROOT, 'src', 'build.mjs')], { cwd: ROOT, encoding: 'utf8' });
  for (const l of LANGS) {
    for (const p of LANG_PAGES) {
      const f = join(DIST, l, `${p}.html`);
      if (existsSync(f)) html[`${l}/${p}`] = await readFile(f, 'utf8');
    }
  }
  for (const p of ['index', '404']) {
    const f = join(DIST, `${p}.html`);
    if (existsSync(f)) html[p] = await readFile(f, 'utf8');
  }
});

test('build exits with code 0', () => {
  assert.equal(buildResult.status, 0, buildResult.stderr);
});

test('all 21 language pages and the 2 root pages exist', () => {
  let count = 0;
  for (const l of LANGS) {
    for (const p of LANG_PAGES) {
      assert.ok(existsSync(join(DIST, l, `${p}.html`)), `missing dist/${l}/${p}.html`);
      count++;
    }
  }
  assert.equal(count, 21);
  for (const f of ['index.html', '404.html', 'contact.php', '.htaccess', 'private-data/.htaccess', 'assets/css/site.css', 'assets/js/site.js']) {
    assert.ok(existsSync(join(DIST, f)), `missing dist/${f}`);
  }
});

test('every language page has the correct <html lang> and hreflang alternates', () => {
  for (const l of LANGS) {
    for (const p of LANG_PAGES) {
      const h = html[`${l}/${p}`];
      assert.match(h, new RegExp(`<html lang="${l}">`), `${l}/${p}: wrong lang`);
      assert.match(h, /<meta charset="utf-8">/);
      if (p !== '404') {
        for (const o of LANGS) assert.ok(h.includes(`hreflang="${o}" href="`), `${l}/${p}: missing hreflang ${o}`);
      }
    }
  }
});

test('language switch links to the same page in every language', () => {
  for (const l of LANGS) {
    for (const p of PAGES) {
      const h = html[`${l}/${p}`];
      for (const o of LANGS) assert.ok(h.includes(`href="/${o}/${p}.html" lang="${o}"`), `${l}/${p}: no switch link to ${o}`);
    }
  }
});

test('content files have no missing or extra keys', async () => {
  const contents = await loadContent();
  assert.deepEqual(compareKeys(contents), []);
});

test('key check detects missing and extra keys', () => {
  const problems = compareKeys({
    kk: { a: 'x', b: { c: 'y' } },
    ru: { a: 'x', b: {} },
    en: { a: 'x', b: { c: 'y', d: 'z' } },
  });
  assert.ok(problems.some((p) => p.startsWith('ru: missing key "b.c"')));
  assert.ok(problems.some((p) => p.includes('missing key "b.d"')));
});

test('projects link to the three GitHub repositories (CurrencyConverter linked by owner decision 2026-12-05)', () => {
  for (const l of LANGS) {
    const h = html[`${l}/projects`];
    for (const repo of ['WeatherBot', 'smartCampus', 'CurrencyConverter']) {
      assert.match(h, new RegExp(`href="https://github\\.com/darigabeisenbay/${repo}"`), `${l}: ${repo} link missing`);
    }
  }
});

test('WeatherBot and Smart Campus link to their repositories', () => {
  for (const l of LANGS) {
    const h = html[`${l}/projects`];
    assert.ok(h.includes('href="https://github.com/darigabeisenbay/WeatherBot"'));
    assert.ok(h.includes('href="https://github.com/darigabeisenbay/smartCampus"'));
  }
});

test('exactly one h1 per page', () => {
  for (const [name, h] of Object.entries(html)) {
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${name}: h1 count`);
  }
});

test('images have alt text and dimensions; only the hero image is not lazy', () => {
  for (const [name, h] of Object.entries(html)) {
    for (const img of h.match(/<img [^>]*>/g) || []) {
      assert.match(img, / alt="[^"]{10,}"/, `${name}: img without meaningful alt`);
      assert.match(img, / width="\d+" height="\d+"/, `${name}: img without width/height`);
      if (img.includes('dariga-kbtu.jpg')) assert.doesNotMatch(img, /loading="lazy"/);
      else assert.match(img, /loading="lazy"/, `${name}: non-hero image not lazy`);
    }
  }
});

test('external links open safely and announce the new tab', () => {
  for (const [name, h] of Object.entries(html)) {
    for (const a of h.match(/<a [^>]*href="https?:[^>]*>.*?<\/a>/g) || []) {
      assert.match(a, /target="_blank"/, `${name}: ${a}`);
      assert.match(a, /rel="noopener noreferrer"/, `${name}: ${a}`);
      assert.match(a, /class="visually-hidden"/, `${name}: ${a}`);
    }
  }
});

test('no third-party requests: scripts, styles and images are local', () => {
  for (const [name, h] of Object.entries(html)) {
    for (const m of h.matchAll(/<(?:script|img)[^>]+src="([^"]+)"/g)) assert.ok(m[1].startsWith('/'), `${name}: ${m[1]}`);
    for (const m of h.matchAll(/<link[^>]+rel="(?:stylesheet|icon)"[^>]+href="([^"]+)"/g)) assert.ok(m[1].startsWith('/'), `${name}: ${m[1]}`);
  }
});

test('each page has a skip link, a main landmark and a translated title', () => {
  const titles = new Set();
  for (const l of LANGS) {
    for (const p of LANG_PAGES) {
      const h = html[`${l}/${p}`];
      assert.match(h, /class="skip-link" href="#main"/);
      assert.match(h, /<main id="main"/);
      titles.add(h.match(/<title>(.*?)<\/title>/)[1]);
    }
  }
  assert.equal(titles.size, 21, 'titles must differ between pages and languages');
});

test('contact form has the required fields and localized data attributes', () => {
  for (const l of LANGS) {
    const h = html[`${l}/contact`];
    for (const n of ['name', 'contact', 'message', 'website', 'ts', 'lang']) assert.match(h, new RegExp(`name="${n}"`), `${l}: field ${n}`);
    for (const s of ['sent', 'invalid', 'spam', 'limit', 'error']) assert.match(h, new RegExp(`data-status-${s}="[^"]+"`), `${l}: status ${s}`);
    assert.match(h, new RegExp(`name="lang" value="${l}"`));
    assert.match(h, /action="\/contact\.php" method="post"/);
  }
});

test('Kazakh pages use Kazakh-specific letters', () => {
  const text = Object.entries(html).filter(([k]) => k.startsWith('kk/')).map(([, v]) => v).join('');
  for (const ch of ['ә', 'ғ', 'қ', 'ң', 'ө', 'ұ', 'ү', 'і']) assert.ok(text.includes(ch), `missing ${ch}`);
});

test('no embellishment words or private data in the content', async () => {
  const raw = (await Promise.all(LANGS.map((l) => readFile(join(ROOT, 'content', `${l}.json`), 'utf8')))).join('\n');
  assert.doesNotMatch(raw, /\b(expert|award-winning|passionate|fluent|world-class|guru)\b/i);
  assert.doesNotMatch(raw, /\+7\s?\d|\b\d{3}[- ]\d{3}[- ]\d{2}[- ]\d{2}\b/, 'phone-like number found');
  assert.doesNotMatch(raw, /GPA|transcript/i);
});

test('contact.php uses no mail() and the private folder is denied', async () => {
  const php = await readFile(join(ROOT, 'php', 'contact.php'), 'utf8');
  assert.doesNotMatch(php, /\bmail\s*\(/);
  const priv = await readFile(join(DIST, 'private-data', '.htaccess'), 'utf8');
  assert.match(priv, /Require all denied/);
  assert.match(priv, /Deny from all/);
});

test('site.js stays below 10 KB', async () => {
  const js = await readFile(join(ROOT, 'assets', 'js', 'site.js'));
  assert.ok(js.length < 10 * 1024, `site.js is ${js.length} bytes`);
});

test('esc() escapes HTML special characters', () => {
  assert.equal(esc(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
});

test('dist contains no secrets or stored messages', async () => {
  const files = await readdir(join(DIST, 'private-data'));
  assert.deepEqual(files.sort(), ['.htaccess']);
});

// Review R-12: images must not carry EXIF/XMP metadata (location, device) – checks JPEG APP1 segments and WebP chunks.
test('images contain no EXIF/XMP metadata', async () => {
  const dir = join(ROOT, 'assets', 'img');
  const files = (await readdir(dir)).filter((f) => /\.(jpe?g|webp)$/i.test(f));
  assert.ok(files.length >= 2, 'expected images in assets/img');
  for (const f of files) {
    const b = await readFile(join(dir, f));
    if (/\.webp$/i.test(f)) {
      for (let i = 12; i + 8 <= b.length;) {
        const id = b.toString('ascii', i, i + 4);
        assert.ok(id !== 'EXIF' && id !== 'XMP ', `${f}: ${id} chunk found`);
        const size = b.readUInt32LE(i + 4);
        i += 8 + size + (size % 2);
      }
    } else {
      assert.equal(b.readUInt16BE(0), 0xffd8, `${f}: not a JPEG`);
      for (let i = 2; i + 4 <= b.length;) {
        const marker = b.readUInt16BE(i);
        if (marker === 0xffda) break; // start of scan – no more metadata segments
        const len = b.readUInt16BE(i + 2);
        if (marker === 0xffe1) assert.fail(`${f}: APP1 (EXIF/XMP) segment found`);
        i += 2 + len;
      }
    }
  }
});
