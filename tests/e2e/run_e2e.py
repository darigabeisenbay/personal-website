#!/usr/bin/env python3
"""End-to-end test suite for Dariga's personal website (Python 3 + Playwright, sync API).

Usage
    python3 tests/e2e/run_e2e.py                       # builds nothing; serves ./dist with `php -S 127.0.0.1:8090`
    python3 tests/e2e/run_e2e.py https://example.infinityfreeapp.com
    BASE_URL=https://example.infinityfreeapp.com python3 tests/e2e/run_e2e.py

Options
    --skip-submissions   do not send real messages (useful against the live site)
    --docroot DIR        document root of a local server (default: dist) - used to verify stored messages

Run `npm run build` first when testing locally. Results are written to docs/evidence/e2e-results.json and
docs/evidence/e2e-results.md, screenshots to docs/evidence/screenshots/.

Local mode (localhost / 127.0.0.1):
  * the private-data/ folder of the docroot is snapshotted before the run and restored afterwards, so test messages
    and rate-limit files never end up in dist/ (and are never deployed);
  * rate-limit files (private-data/rl-*.json) are removed before every test submission, so the 3-per-10-minutes limit
    does not block the suite;
  * checks that need Apache/.htaccess (ErrorDocument, HTTPS redirect, private folder, headers) are N/A or SKIP.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / "docs" / "evidence"
SHOTS = EVIDENCE / "screenshots"
LANGS = ["kk", "ru", "en"]
PAGES = ["index", "education", "projects", "life", "plans", "contact"]
WIDTHS = [320, 375, 768, 1280]
LOCAL_PORT = 8090

# Expected texts come from the content files (single source of truth for every visible string).
CONTENT = {l: json.loads((ROOT / "content" / f"{l}.json").read_text(encoding="utf-8")) for l in LANGS}

# Rough script detection for "is this text in the page language?"
KK_ONLY = set("әғқңөұүһіӘҒҚҢӨҰҮҺІ")
CYR = re.compile(r"[\u0400-\u04FF]")


def text_in_lang(text: str, lang: str) -> bool:
    if lang == "en":
        return not CYR.search(text)
    return bool(CYR.search(text))  # kk/ru: Cyrillic (exact strings are compared with content/*.json where it matters)


# ----------------------------------------------------------------------------------------------- test registry

RESULTS: list[dict] = []
TESTS: list[tuple[str, str, str, callable]] = []


def test(tid: str, title: str, covers: str):
    def deco(fn):
        TESTS.append((tid, title, covers, fn))
        return fn
    return deco


class Outcome(Exception):
    """Raise to end a test with a non-PASS/FAIL result (N/A, SKIP)."""

    def __init__(self, result: str, observation: str):
        super().__init__(observation)
        self.result = result
        self.observation = observation


def check(cond: bool, problems: list, msg: str):
    if not cond:
        problems.append(msg)
    return cond


def summarize(problems: list, ok_text: str, limit: int = 6) -> tuple[str, str]:
    if not problems:
        return "PASS", ok_text
    more = f" (+{len(problems) - limit} more)" if len(problems) > limit else ""
    return "FAIL", f"{len(problems)} problem(s): " + "; ".join(problems[:limit]) + more


# ----------------------------------------------------------------------------------------------- context

class Ctx:
    def __init__(self, base: str, local: bool, docroot: Path | None, submissions: bool, browser):
        self.base = base.rstrip("/")
        self.local = local
        self.docroot = docroot
        self.submissions = submissions
        self.browser = browser
        self.host = urllib.parse.urlsplit(self.base).netloc

    def url(self, path: str) -> str:
        return self.base + path

    def page(self, width=1280, height=900, reduced=False, js=True, mobile=False):
        ctx = self.browser.new_context(
            viewport={"width": width, "height": height},
            reduced_motion="reduce" if reduced else "no-preference",
            java_script_enabled=js,
            is_mobile=mobile,
            has_touch=mobile,
            device_scale_factor=2 if mobile else 1,
        )
        ctx.set_default_timeout(15000)
        return ctx, ctx.new_page()

    # local storage helpers -------------------------------------------------
    @property
    def data_dir(self) -> Path | None:
        return self.docroot / "private-data" if self.docroot else None

    def reset_rate_limit(self):
        if self.local and self.data_dir and self.data_dir.is_dir():
            for f in self.data_dir.glob("rl-*.json"):
                f.unlink()

    def stored_messages(self) -> list[dict] | None:
        if not (self.local and self.data_dir):
            return None
        f = self.data_dir / "messages.jsonl"
        if not f.exists():
            return []
        return [json.loads(l) for l in f.read_text(encoding="utf-8").splitlines() if l.strip()]


def http(url: str, method="GET", follow=True, data: bytes | None = None, headers: dict | None = None):
    """Plain HTTP request (no browser). Returns (status, headers, body, final_url)."""

    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None

    handlers = [] if follow else [NoRedirect()]
    opener = urllib.request.build_opener(*handlers)
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={"User-Agent": "e2e-test-suite", **(headers or {})})
    try:
        with opener.open(req, timeout=20) as r:
            return r.status, dict(r.headers), r.read(), r.geturl()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read(), url


def main_pages():
    return [(l, p) for l in LANGS for p in PAGES]


def path_of(lang, page):
    return f"/{lang}/{page}.html"


ALL_PATHS = [path_of(l, p) for l, p in main_pages()] + [f"/{l}/404.html" for l in LANGS] + ["/", "/404.html"]


# ----------------------------------------------------------------------------------------------- in-page JS

A11Y_JS = r"""
() => {
  const out = {};
  const vis = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  // one h1
  const h1s = [...document.querySelectorAll('h1')];
  out.h1Count = h1s.length;
  // heading levels
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => +h.tagName[1]);
  out.headings = hs.join('');
  out.headingSkips = [];
  for (let i = 0; i < hs.length; i++) {
    const prev = i === 0 ? 0 : hs[i - 1];
    if (hs[i] > prev + 1) out.headingSkips.push(`h${prev}->h${hs[i]}`);
  }
  if (hs.length && hs[0] !== 1) out.headingSkips.push('first heading is h' + hs[0]);
  // images
  out.imgNoAlt = [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).map(i => i.src);
  out.imgCount = document.querySelectorAll('img').length;
  out.imgEmptyAltContent = [...document.querySelectorAll('img')].filter(i => i.getAttribute('alt') === '' && !i.closest('[aria-hidden="true"]')).map(i => i.src);
  // form controls
  const ctrls = [...document.querySelectorAll('input, select, textarea')].filter(c => c.type !== 'hidden');
  out.controls = ctrls.length;
  out.unlabelled = ctrls.filter(c => {
    if (c.getAttribute('aria-label') && c.getAttribute('aria-label').trim()) return false;
    const lb = c.getAttribute('aria-labelledby');
    if (lb && lb.split(/\s+/).some(id => document.getElementById(id)?.textContent.trim())) return false;
    if (c.labels && [...c.labels].some(l => l.textContent.trim())) return false;
    return true;
  }).map(c => c.id || c.name);
  // landmarks
  const banner = [...document.querySelectorAll('header, [role=banner]')].filter(h => h.getAttribute('role') === 'banner' || !h.closest('article, aside, main, nav, section'));
  const contentinfo = [...document.querySelectorAll('footer, [role=contentinfo]')].filter(f => f.getAttribute('role') === 'contentinfo' || !f.closest('article, aside, main, nav, section'));
  out.landmarks = {
    header: banner.length,
    nav: document.querySelectorAll('nav, [role=navigation]').length,
    main: document.querySelectorAll('main, [role=main]').length,
    footer: contentinfo.length,
  };
  // content outside landmarks (visible text not inside header/nav/main/footer/aside; the skip link is allowed)
  const lmSel = 'header, nav, main, footer, aside, [role=banner], [role=navigation], [role=main], [role=contentinfo]';
  out.outsideLandmarks = [...document.body.children].filter(e => !e.matches(lmSel) && !e.matches('.skip-link, script')
      && e.getAttribute('aria-hidden') !== 'true' && vis(e) && e.textContent.trim()).map(e => e.tagName.toLowerCase() + '.' + e.className);
  // first focusable element
  const focusables = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
    .filter(e => e.tabIndex >= 0 && !e.disabled && !e.closest('[hidden]') && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden');
  out.firstFocusable = focusables.length ? (focusables[0].className || focusables[0].tagName) : null;
  out.firstFocusableHref = focusables.length ? focusables[0].getAttribute('href') : null;
  return out;
}
"""

CONTRAST_JS = r"""
() => {
  const parse = (s) => {
    if (!s) return null;
    let m = s.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    m = s.match(/^color\(srgb ([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[\s\/]+/).filter(Boolean).map(Number);
      return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
    }
    return null;
  };
  const colorsIn = (s) => (s.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g) || []).map(parse).filter(Boolean);
  const firstGradient = (img) => {
    const i = img.indexOf('gradient(');
    if (i < 0) return null;
    let depth = 0, j = i + 'gradient'.length;
    for (; j < img.length; j++) {
      if (img[j] === '(') depth++;
      else if (img[j] === ')') { depth--; if (depth === 0) break; }
    }
    return img.slice(i, j + 1);
  };
  const over = (top, bottom) => {   // alpha compositing, bottom is opaque
    const a = top[3];
    return [top[0] * a + bottom[0] * (1 - a), top[1] * a + bottom[1] * (1 - a), top[2] * a + bottom[2] * (1 - a), 1];
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

  // Background candidates of an element: walk up to the nearest opaque layer and composite the translucent ones.
  const bgCandidates = (start) => {
    const stack = [];   // each entry: list of colours (several for gradients)
    for (let e = start; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const layer = [];
      const textClip = cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text';   // image paints the glyphs, not the backdrop
      if (!textClip && cs.backgroundImage && cs.backgroundImage !== 'none') {
        const g = firstGradient(cs.backgroundImage);
        if (g) layer.push(...colorsIn(g));
      }
      const bc = parse(cs.backgroundColor);
      const imgOpaque = layer.length && layer.every(c => c[3] >= 1);
      if (layer.length) stack.push(layer);
      if (imgOpaque) break;
      if (bc && bc[3] > 0) { stack.push([bc]); if (bc[3] >= 1) break; }
    }
    let result = [[255, 255, 255, 1]];   // canvas default if nothing opaque found
    const bottom = stack.length ? stack[stack.length - 1] : null;
    if (bottom && bottom.every(c => c[3] >= 1)) { result = bottom; stack.pop(); }
    for (let i = stack.length - 1; i >= 0; i--) {
      const next = [];
      for (const top of stack[i]) for (const b of result) next.push(over(top, b));
      result = next;
    }
    return result;
  };

  const effOpacity = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
  const clipped = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      if ((r.width <= 1 || r.height <= 1) && cs.overflow !== 'visible') return true;
      if (cs.clip && cs.clip !== 'auto' && cs.position === 'absolute') return true;
      if (cs.clipPath && cs.clipPath.startsWith('inset(50%')) return true;
    }
    return false;
  };

  const results = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || el.closest('script, style, noscript, [hidden], svg')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (r.right + scrollX < 0 || r.bottom + scrollY < 0) continue;        // off-screen (skip link, honeypot)
    if (clipped(el)) continue;                                              // visually-hidden text
    const op = effOpacity(el);
    if (op === 0) continue;

    // foreground: normal colour, or gradient text (background-clip: text with transparent colour)
    let fgList = [parse(cs.color)];
    let bgStart = el;
    let gradientText = false;
    for (let e = el; e; e = e.parentElement) {
      const ecs = getComputedStyle(e);
      const clip = ecs.backgroundClip || ecs.webkitBackgroundClip;
      if ((clip === 'text' || ecs.webkitBackgroundClip === 'text') && ecs.backgroundImage !== 'none') {
        const g = firstGradient(ecs.backgroundImage);
        if (g && parse(ecs.color)?.[3] === 0) { fgList = colorsIn(g); bgStart = e; gradientText = true; }
        break;
      }
    }
    const bgs = bgCandidates(gradientText ? bgStart.parentElement || bgStart : el);
    const size = parseFloat(cs.fontSize);
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    let worst = Infinity, wf = null, wb = null;
    for (const f0 of fgList) {
      for (const b of bgs) {
        let f = f0[3] < 1 ? over(f0, b) : f0;
        if (op < 1) f = over([f[0], f[1], f[2], op], b);
        const cr = ratio(f, b);
        if (cr < worst) { worst = cr; wf = f; wb = b; }
      }
    }
    results.push({
      text: n.textContent.trim().slice(0, 40), ratio: Math.round(worst * 100) / 100, large, gradientText,
      fg: hex(wf), bg: hex(wb), size: Math.round(size * 10) / 10, weight,
      tag: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''),
    });
  }
  return results;
}
"""

TARGETS_JS = r"""
() => {
  const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex]:not([tabindex="-1"])';
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('[hidden], [aria-hidden="true"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right + scrollX < 0 || r.bottom + scrollY < 0) continue;       // off-screen (skip link before focus, honeypot)
    // WCAG 2.5.8 "inline" exception: link inside a sentence (inline element in a block that has other text)
    let inline = false;
    if (cs.display === 'inline' && el.parentElement) {
      const parentText = el.parentElement.textContent.replace(el.textContent, '').trim();
      inline = parentText.length > 0;
    }
    out.push({ w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, inline,
      what: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' "' + (el.textContent || el.value || '').trim().slice(0, 25) + '"' });
  }
  return out;
}
"""

OVERFLOW_JS = r"""
() => {
  const de = document.documentElement;
  const vw = de.clientWidth;
  const res = { scrollWidth: de.scrollWidth, bodyScrollWidth: document.body.scrollWidth, clientWidth: vw, offenders: [], decorative: [] };
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('.backdrop, .hp, [hidden], svg defs') || el.matches('.skip-link, .visually-hidden, .visually-hidden *')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) {
      (el.closest('[aria-hidden="true"]') ? res.decorative : res.offenders).push(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') + ` [${Math.round(r.left)}..${Math.round(r.right)}]`);
    }
  }
  return res;
}
"""


def reveal_all(page):
    """Scroll through the page so scroll-reveal content becomes visible, then go back to the top."""
    page.evaluate("""async () => {
        const step = Math.max(200, innerHeight * 0.6);
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
            scrollTo(0, y); await new Promise(r => setTimeout(r, 60));
        }
        scrollTo(0, 0);
    }""")
    page.wait_for_timeout(900)


# ----------------------------------------------------------------------------------------------- tests

@test("T-01", "Navigation: every main page links to every other main page (header + footer), aria-current, click-through",
      "FR-02, FR-05, AC-11")
def t_navigation(c: Ctx):
    problems = []
    clicks = 0
    ctx, page = c.page(1280)
    try:
        for lang, pg in main_pages():
            page.goto(c.url(path_of(lang, pg)))
            for nav_sel, label in (("#site-nav", "header"), (".site-footer nav", "footer")):
                hrefs = page.eval_on_selector_all(f"{nav_sel} a", "els => els.map(a => a.getAttribute('href'))")
                for other in PAGES:
                    check(path_of(lang, other) in hrefs, problems, f"{lang}/{pg}: {label} nav lacks {path_of(lang, other)}")
                current = page.eval_on_selector_all(f"{nav_sel} a[aria-current='page']",
                                                    "els => els.map(a => a.getAttribute('href'))")
                check(current == [path_of(lang, pg)], problems, f"{lang}/{pg}: {label} aria-current={current}")
            # click every other page in the header nav and verify where we land
            for other in PAGES:
                if other == pg:
                    continue
                page.goto(c.url(path_of(lang, pg)))
                with page.expect_navigation():
                    page.click(f"#site-nav a[href='{path_of(lang, other)}']")
                clicks += 1
                landed = urllib.parse.urlsplit(page.url).path
                check(landed == path_of(lang, other), problems, f"{lang}/{pg} -> {other}: landed on {landed}")
                cur = page.get_attribute("#site-nav a[aria-current='page']", "href")
                check(cur == path_of(lang, other), problems, f"{lang}/{pg} -> {other}: aria-current on {cur}")
                check(page.locator("h1").count() == 1, problems, f"{lang}/{other}: no single h1 after navigation")
    finally:
        ctx.close()
    return summarize(problems, f"18 pages x 6 links in header and footer present; {clicks} click-throughs landed on the "
                               f"right page with aria-current=\"page\" on the active link")


@test("T-02", "Language switch keeps the same page; lang attribute, translated title/description, hreflang alternates",
      "FR-03, FR-04, AC-03, AC-04")
def t_language(c: Ctx):
    problems = []
    switches = 0
    ctx, page = c.page(1280)
    titles = {}
    try:
        for lang, pg in main_pages() + [(l, "404") for l in LANGS]:
            page.goto(c.url(path_of(lang, pg)))
            html_lang = page.get_attribute("html", "lang")
            check(html_lang == lang, problems, f"{lang}/{pg}: <html lang={html_lang}>")
            title = page.title()
            key = "notFound" if pg == "404" else ("home" if pg == "index" else pg)
            exp_title = CONTENT[lang][key].get("title")
            check(title == exp_title, problems, f"{lang}/{pg}: title '{title}' != content '{exp_title}'")
            titles[(lang, pg)] = title
            desc = page.get_attribute("meta[name=description]", "content") or ""
            check(len(desc) > 5 and text_in_lang(desc, lang), problems, f"{lang}/{pg}: meta description missing/wrong language")
            if pg == "404":
                # error pages are noindex by design and have no language alternates (they are served for any URL)
                robots = page.get_attribute("meta[name=robots]", "content") or ""
                check("noindex" in robots, problems, f"{lang}/404: not noindex")
                continue
            alts = dict(page.eval_on_selector_all("link[rel=alternate][hreflang]",
                                                  "els => els.map(e => [e.hreflang, e.getAttribute('href')])"))
            for l2 in LANGS:
                want = path_of(l2, pg)
                got = alts.get(l2, "")
                check(got.endswith(want), problems, f"{lang}/{pg}: hreflang={l2} -> {got}")
            check("x-default" in alts, problems, f"{lang}/{pg}: no x-default hreflang")
            cur = page.get_attribute(f".lang-switch a[hreflang='{lang}']", "aria-current")
            check(cur in ("true", "page"), problems, f"{lang}/{pg}: active language not marked ({cur})")
            # click each other language in the switch
            for l2 in LANGS:
                if l2 == lang:
                    continue
                page.goto(c.url(path_of(lang, pg)))
                with page.expect_navigation():
                    page.click(f".lang-switch a[hreflang='{l2}']")
                switches += 1
                landed = urllib.parse.urlsplit(page.url).path
                check(landed == path_of(l2, pg), problems, f"{lang}/{pg} -> {l2}: landed on {landed}")
                check(page.get_attribute("html", "lang") == l2, problems, f"{lang}/{pg} -> {l2}: wrong lang attr")
                nav_text = page.inner_text("#site-nav")
                check(text_in_lang(nav_text, l2), problems, f"{lang}/{pg} -> {l2}: navigation not in {l2}")
        for pg in PAGES:
            ts = {titles[(l, pg)] for l in LANGS}
            check(len(ts) == 3, problems, f"{pg}: titles not distinct across languages {ts}")
    finally:
        ctx.close()
    return summarize(problems, f"21 pages: correct lang, title = content file, meta description; 18 main pages: hreflang kk/ru/en/x-default "
                               f"(3 noindex 404 pages: none, by design); "
                               f"{switches} switch clicks kept the same page and changed lang + navigation language")


@test("T-03", "Responsive layout at 320/375/768/1280 px: no horizontal scroll, no element outside the viewport",
      "NFR-01, AC-11")
def t_responsive(c: Ctx):
    problems = []
    notes = set()
    checked = 0
    worst = 0
    for w in WIDTHS:
        ctx, page = c.page(w, 800, mobile=w < 800)
        try:
            for path in ALL_PATHS:
                page.goto(c.url(path))
                page.wait_for_timeout(50)
                r = page.evaluate(OVERFLOW_JS)
                checked += 1
                worst = max(worst, r["scrollWidth"] - r["clientWidth"])
                check(r["scrollWidth"] <= r["clientWidth"], problems,
                      f"{w}px {path}: scrollWidth {r['scrollWidth']} > {r['clientWidth']}")
                check(not r["offenders"], problems, f"{w}px {path}: content outside viewport {r['offenders'][:3]}")
                for d in r["decorative"]:
                    notes.add(f"{w}px {path.split('/')[1] or 'root'}/{path.split('/')[-1]}: {d}")
        finally:
            ctx.close()
    res, obs = summarize(problems, f"{checked} page/width combinations (23 pages x 4 widths): scrollWidth == viewport width, "
                                   f"no content element beyond the viewport edge")
    if notes:
        obs += (f" | note: decorative aria-hidden graphics extend past the edge and are clipped by body overflow-x:hidden "
                f"(not scrollable): {len(notes)} case(s), e.g. {sorted(notes)[0]}")
    return res, obs


@test("T-04", "Mobile menu button (aria-expanded, aria-controls, Escape) at 375 px; full nav visible at 1280 px",
      "FR-05, AC-10, AC-11")
def t_menu(c: Ctx):
    problems = []
    for lang in LANGS:
        ctx, page = c.page(375, 800, mobile=True)
        try:
            page.goto(c.url(path_of(lang, "projects")))
            btn = page.locator(".menu-toggle")
            check(btn.is_visible(), problems, f"{lang}: menu button not visible at 375px")
            check(btn.get_attribute("aria-expanded") == "false", problems, f"{lang}: aria-expanded not false initially")
            check(btn.get_attribute("aria-controls") == "site-nav", problems, f"{lang}: aria-controls missing")
            check(not page.locator("#site-nav a").first.is_visible(), problems, f"{lang}: nav visible while menu closed")
            label = btn.inner_text().strip()
            check(bool(label) and text_in_lang(label, lang), problems, f"{lang}: menu label '{label}' not localized")
            btn.tap()
            page.wait_for_timeout(300)
            check(btn.get_attribute("aria-expanded") == "true", problems, f"{lang}: aria-expanded not true after tap")
            visible = sum(1 for i in range(6) if page.locator("#site-nav a").nth(i).is_visible())
            check(visible == 6, problems, f"{lang}: only {visible}/6 nav links visible when open")
            box = page.locator("#site-nav a").last.bounding_box()
            check(box is not None and box["x"] >= 0 and box["x"] + box["width"] <= 375, problems, f"{lang}: open menu outside viewport")
            with page.expect_navigation():
                page.locator(f"#site-nav a[href='{path_of(lang, 'contact')}']").tap()
            check(page.url.endswith(path_of(lang, "contact")), problems, f"{lang}: tapping a menu link did not navigate")
            # keyboard: open, Escape closes and returns focus
            page.locator(".menu-toggle").focus()
            page.keyboard.press("Enter")
            check(page.get_attribute(".menu-toggle", "aria-expanded") == "true", problems, f"{lang}: Enter does not open")
            page.keyboard.press("Escape")
            check(page.get_attribute(".menu-toggle", "aria-expanded") == "false", problems, f"{lang}: Escape does not close")
            check(page.evaluate("document.activeElement.classList.contains('menu-toggle')"), problems,
                  f"{lang}: focus not returned to button")
        finally:
            ctx.close()
        ctx, page = c.page(1280)
        try:
            page.goto(c.url(path_of(lang, "projects")))
            check(not page.locator(".menu-toggle").is_visible(), problems, f"{lang}: menu button visible at 1280px")
            visible = sum(1 for i in range(6) if page.locator("#site-nav a").nth(i).is_visible())
            check(visible == 6, problems, f"{lang}: {visible}/6 nav links visible at 1280px")
        finally:
            ctx.close()
    # without JavaScript the navigation must still be usable on mobile
    ctx, page = c.page(375, 800, js=False, mobile=True)
    try:
        page.goto(c.url(path_of("en", "projects")))
        visible = sum(1 for i in range(6) if page.locator("#site-nav a").nth(i).is_visible())
        check(visible == 6, problems, f"no-JS 375px: {visible}/6 nav links visible")
        check(not page.locator(".menu-toggle").is_visible(), problems, "no-JS: menu button shown although it cannot work")
    finally:
        ctx.close()
    return summarize(problems, "KK/RU/EN at 375 px: button visible, aria-expanded false->true->false, 6 links shown when open, "
                               "tap navigates, Escape closes and refocuses; hidden at 1280 px; without JS all 6 links visible")


@test("T-05", "Evidence screenshots: home (desktop 1280 + mobile 375) and contact (mobile 375) per language",
      "NFR-01, AC-11, C-03")
def t_screenshots(c: Ctx):
    SHOTS.mkdir(parents=True, exist_ok=True)
    files = []
    for lang in LANGS:
        for name, path, w, mobile in (("home-desktop", path_of(lang, "index"), 1280, False),
                                      ("home-mobile", path_of(lang, "index"), 375, True),
                                      ("contact-mobile", path_of(lang, "contact"), 375, True)):
            ctx, page = c.page(w, 900 if not mobile else 812, mobile=mobile)
            try:
                page.goto(c.url(path))
                page.wait_for_timeout(2500)   # let the line drawings finish
                reveal_all(page)
                f = SHOTS / f"{name}-{lang}.png"
                page.screenshot(path=str(f), full_page=True)
                files.append(f.name)
            finally:
                ctx.close()
    return "PASS", f"{len(files)} full-page screenshots saved to docs/evidence/screenshots/ ({', '.join(files[:3])}, ...)"


@test("T-06", "Internal link checker: every href/src on every page resolves with HTTP 200 (fragments exist)",
      "FR-02, FR-03, FR-05, FR-14, NFR-07")
def t_links(c: Ctx):
    problems = []
    refs: dict[str, set] = {}
    ctx, page = c.page(1280)
    ids_cache: dict[str, list] = {}
    try:
        for path in ALL_PATHS:
            page.goto(c.url(path))
            ids_cache[path] = page.eval_on_selector_all("[id]", "els => els.map(e => e.id)")
            attrs = page.evaluate("""() => {
                const out = [];
                for (const el of document.querySelectorAll('[href], [src], form[action]')) {
                    for (const a of ['href', 'src', 'action']) {
                        const v = el.getAttribute(a);
                        if (v !== null) out.push([el.tagName.toLowerCase(), a, v, el.getAttribute('method') || '']);
                    }
                }
                return out;
            }""")
            for tag, attr, val, method in attrs:
                absu = urllib.parse.urljoin(c.url(path), val)
                parts = urllib.parse.urlsplit(absu)
                if parts.scheme not in ("http", "https") or parts.netloc != c.host:
                    continue
                if tag == "form" and method.lower() == "post":
                    continue  # POST endpoint, tested in T-09..T-12 and T-18
                refs.setdefault(urllib.parse.urlunsplit(parts._replace(fragment="")), set()).add(
                    (path, parts.fragment))
    finally:
        ctx.close()
    for u, sources in sorted(refs.items()):
        status, _, _, _ = http(u)
        check(status == 200, problems, f"{u.replace(c.base, '')} -> {status} (from {sorted(sources)[0][0]})")
        target = urllib.parse.urlsplit(u).path
        for src, frag in sources:
            if frag:
                ids = ids_cache.get(target)
                if ids is None:
                    continue
                check(frag in ids, problems, f"{src}: #{frag} not found in {target}")
    return summarize(problems, f"{len(refs)} unique internal URLs (pages, CSS, JS, images, favicon) from 23 pages all "
                               f"returned 200; all #fragments exist on the target page")


@test("T-07", "External links: target=_blank with rel=noopener noreferrer + hidden 'new tab' text; CurrencyConverter not linked",
      "FR-07, FR-12, AC-02, NFR-03")
def t_external(c: Ctx):
    problems = []
    seen = 0
    ctx, page = c.page(1280)
    try:
        for path in ALL_PATHS:
            page.goto(c.url(path))
            links = page.evaluate("""() => [...document.querySelectorAll('a[href]')].map(a => ({
                href: a.href, target: a.target, rel: a.rel, text: a.textContent,
                hidden: [...a.querySelectorAll('.visually-hidden')].map(s => s.textContent).join('') }))""")
            for a in links:
                host = urllib.parse.urlsplit(a["href"]).netloc
                if not host or host == c.host:
                    continue
                seen += 1
                rel = set(a["rel"].split())
                check("noopener" in rel, problems, f"{path}: {a['href']} rel='{a['rel']}'")
                check("noreferrer" in rel, problems, f"{path}: {a['href']} has no noreferrer")
                if a["target"] == "_blank":
                    check(bool(a["hidden"].strip()), problems, f"{path}: {a['href']} opens new tab without hidden notice")
                check("currencyconverter" not in a["href"].lower(), problems, f"{path}: CurrencyConverter repository linked")
            if path.endswith("projects.html"):
                hrefs = " ".join(a["href"] for a in links)
                check("WeatherBot" in hrefs and "smartCampus" in hrefs, problems, f"{path}: WeatherBot/Smart Campus links missing")
    finally:
        ctx.close()
    return summarize(problems, f"{seen} external links (LinkedIn, GitHub, WeatherBot, Smart Campus) all have target=_blank, "
                               f"rel=\"noopener noreferrer\" and a hidden new-tab notice; no CurrencyConverter link")


@test("T-08", "Contact form client-side validation in KK/RU/EN: localized messages, aria-invalid, aria-describedby, focus",
      "FR-10, AC-04, AC-07, NFR-03")
def t_validation(c: Ctx):
    problems = []
    before = c.stored_messages()
    for lang in LANGS:
        errs = CONTENT[lang]["contact"]["errors"]
        ctx, page = c.page(1280)
        try:
            url = c.url(path_of(lang, "contact"))
            page.goto(url)
            page.click("#contact-form button[type=submit]")
            page.wait_for_timeout(300)
            check(urllib.parse.urlsplit(page.url).path == path_of(lang, "contact") and "status=" not in page.url,
                  problems, f"{lang}: empty form was submitted ({page.url})")
            for fid, key in (("f-name", "name"), ("f-contact", "contact"), ("f-message", "message")):
                inv = page.get_attribute(f"#{fid}", "aria-invalid")
                check(inv == "true", problems, f"{lang}: #{fid} aria-invalid={inv}")
                err = page.locator(f"#{fid}-error")
                check(err.is_visible(), problems, f"{lang}: #{fid}-error not visible")
                txt = err.inner_text().strip()
                check(txt == errs[key], problems, f"{lang}: #{fid} error '{txt}' != content '{errs[key]}'")
                desc = (page.get_attribute(f"#{fid}", "aria-describedby") or "").split()
                check(f"{fid}-error" in desc, problems, f"{lang}: #{fid} aria-describedby={desc}")
            focused = page.evaluate("document.activeElement.id")
            check(focused == "f-name", problems, f"{lang}: focus on '{focused}' instead of first invalid field")
            summary = page.inner_text("#form-status").strip()
            check(summary == errs["summary"], problems, f"{lang}: summary '{summary}'")
            check(page.get_attribute("#form-status", "role") == "status" and
                  page.get_attribute("#form-status", "aria-live") == "polite", problems, f"{lang}: status not a live region")
            # only the e-mail is wrong
            page.fill("#f-name", "Test Person")
            page.fill("#f-contact", "not-an-email")
            page.fill("#f-message", "Hello, this is a test message.")
            page.click("#contact-form button[type=submit]")
            page.wait_for_timeout(300)
            check(page.get_attribute("#f-name", "aria-invalid") is None, problems, f"{lang}: valid name still invalid")
            check(page.get_attribute("#f-contact", "aria-invalid") == "true", problems, f"{lang}: bad e-mail accepted")
            check(page.evaluate("document.activeElement.id") == "f-contact", problems, f"{lang}: focus not on contact field")
            check("status=" not in page.url, problems, f"{lang}: invalid e-mail was submitted")
            # error disappears after correction
            page.fill("#f-contact", "test@example.com")
            page.wait_for_timeout(100)
            check(not page.locator("#f-contact-error").is_visible(), problems, f"{lang}: error stays after correction")
        finally:
            ctx.close()
    after = c.stored_messages()
    if before is not None:
        check(len(after) == len(before), problems, "invalid submissions were stored")
    return summarize(problems, "KK/RU/EN: empty submit blocked, 3 fields aria-invalid=true with the exact localized error "
                               "from content/*.json linked via aria-describedby, focus on first invalid field, localized "
                               "summary in role=status; invalid e-mail blocked; error clears after correction")


def submit_valid(c: Ctx, lang: str, js=True, honeypot=False, wait_token=True):
    """Fill and submit the contact form. Returns (final_url, status_text_visible, status_param)."""
    c.reset_rate_limit()
    ctx, page = c.page(1280, js=js)
    try:
        page.goto(c.url(path_of(lang, "contact")))
        if js and wait_token:
            page.wait_for_function("document.getElementById('f-ts').value !== ''", timeout=10000)
            page.wait_for_timeout(3500)   # server requires the form to be open >= 3 s
        page.fill("#f-name", f"E2E Test {lang.upper()}")
        page.fill("#f-contact", "e2e-test@example.com")
        page.fill("#f-message", f"Automated end-to-end test message ({lang}) {datetime.now(timezone.utc).isoformat()}")
        if honeypot:
            page.evaluate("document.getElementById('f-website').value = 'http://spam.example'")
        if js:
            # html has scroll-behavior:smooth; scroll first so Playwright's stability check is not racing the scroll
            page.locator("#contact-form button[type=submit]").scroll_into_view_if_needed()
            page.wait_for_timeout(800)
            with page.expect_navigation():
                page.click("#contact-form button[type=submit]")
        else:
            # Without JS Playwright's rAF-based "stable" check can hang; submit like a keyboard user instead
            # (focus the submit button, press Enter) - a real, native form submission either way.
            page.focus("#contact-form button[type=submit]")
            with page.expect_navigation():
                page.keyboard.press("Enter")
        page.wait_for_load_state("load")
        st = urllib.parse.parse_qs(urllib.parse.urlsplit(page.url).query).get("status", [""])[0]
        loc = page.locator("#form-status")
        visible_text = loc.inner_text().strip() if loc.is_visible() else ""
        return page.url, visible_text, st
    finally:
        ctx.close()


@test("T-09", "Valid submission (JS on) in KK/RU/EN -> stored + localized success message",
      "FR-09, FR-10, AC-06")
def t_submit(c: Ctx):
    if not c.submissions:
        raise Outcome("SKIP", "--skip-submissions given")
    problems = []
    notes = []
    for lang in LANGS:
        before = c.stored_messages()
        url, text, st = submit_valid(c, lang)
        if not c.local and st == "limit":
            notes.append(f"{lang}: rate-limited by server (3 per 10 min per IP), not verified")
            continue
        check(urllib.parse.urlsplit(url).path == path_of(lang, "contact"), problems, f"{lang}: redirected to {url}")
        check(st == "sent", problems, f"{lang}: status={st}")
        exp = CONTENT[lang]["contact"]["status"]["sent"]
        check(text == exp, problems, f"{lang}: shown '{text}' != '{exp}'")
        after = c.stored_messages()
        if before is not None:
            new = after[len(before):]
            check(len(new) == 1 and new[0].get("lang") == lang and new[0].get("contact") == "e2e-test@example.com",
                  problems, f"{lang}: stored records {new}")
            if new:
                check(set(new[0]) == {"time", "lang", "name", "contact", "message"}, problems,
                      f"{lang}: stored fields {sorted(new[0])}")
    res, obs = summarize(problems, "KK/RU/EN: redirect to ?status=sent, exact localized success text shown in role=status"
                         + (", exactly one record {time,lang,name,contact,message} stored per language" if c.local else ""))
    if notes:
        obs += " | " + "; ".join(notes)
    return res, obs


@test("T-10", "Honeypot filled -> rejected (status=spam) and nothing stored", "FR-09, AC-08")
def t_honeypot(c: Ctx):
    if not c.submissions:
        raise Outcome("SKIP", "--skip-submissions given")
    problems = []
    for lang in LANGS:
        before = c.stored_messages()
        url, text, st = submit_valid(c, lang, honeypot=True)
        check(st == "spam", problems, f"{lang}: status={st}")
        check(text == CONTENT[lang]["contact"]["status"]["spam"], problems, f"{lang}: shown '{text}'")
        after = c.stored_messages()
        if before is not None:
            check(len(after) == len(before), problems, f"{lang}: {len(after) - len(before)} message(s) stored")
    where = "messages.jsonl unchanged" if c.local else "storage not inspectable remotely"
    return summarize(problems, f"KK/RU/EN: honeypot value -> status=spam with localized notice; {where}")


@test("T-11", "Submission with JavaScript disabled (no token) -> stored + localized result visible", "FR-11, FR-10, AC-06")
def t_nojs(c: Ctx):
    if not c.submissions:
        raise Outcome("SKIP", "--skip-submissions given")
    problems = []
    observed = []
    for lang in LANGS:
        before = c.stored_messages()
        url, text, st = submit_valid(c, lang, js=False)
        if not c.local and st == "limit":
            observed.append(f"{lang}: rate-limited")
            continue
        check(st == "sent", problems, f"{lang}: status={st}")
        after = c.stored_messages()
        stored = None
        if before is not None:
            stored = len(after) - len(before)
            check(stored == 1, problems, f"{lang}: {stored} record(s) stored")
        exp = CONTENT[lang]["contact"]["status"]["sent"]
        check(text == exp, problems,
              f"{lang}: redirected to ?status={st}{' and stored' if stored == 1 else ''}, but no confirmation is shown "
              f"without JS (#form-status text='{text}')")
        observed.append(f"{lang}: status={st}, stored={stored}, visible='{text[:30]}'")
    return summarize(problems, "KK/RU/EN without JS: native POST stored the message and the localized success text is visible; "
                     + "; ".join(observed))


@test("T-12", "Accessibility structure on every page: one h1, no skipped heading levels, img alt, labels, landmarks",
      "NFR-03, AC-05, AC-10")
def t_structure(c: Ctx):
    problems = []
    imgs = ctrls = 0
    ctx, page = c.page(1280, reduced=True)
    try:
        for path in ALL_PATHS:
            page.goto(c.url(path))
            r = page.evaluate(A11Y_JS)
            imgs += r["imgCount"]
            ctrls += r["controls"]
            check(r["h1Count"] == 1, problems, f"{path}: {r['h1Count']} h1")
            check(not r["headingSkips"], problems, f"{path}: heading skips {r['headingSkips']} ({r['headings']})")
            check(not r["imgNoAlt"], problems, f"{path}: img without alt {r['imgNoAlt']}")
            check(not r["imgEmptyAltContent"], problems, f"{path}: content img with empty alt {r['imgEmptyAltContent']}")
            check(not r["unlabelled"], problems, f"{path}: unlabelled controls {r['unlabelled']}")
            lm = r["landmarks"]
            check(lm["main"] == 1, problems, f"{path}: {lm['main']} main landmarks")
            if path not in ("/", "/404.html"):
                for k in ("header", "nav", "footer"):
                    check(lm[k] >= 1, problems, f"{path}: no {k} landmark")
            check(not r["outsideLandmarks"], problems, f"{path}: content outside landmarks {r['outsideLandmarks']}")
    finally:
        ctx.close()
    return summarize(problems, f"23 pages: exactly one h1, heading order without skips, {imgs} images all with non-empty alt, "
                               f"{ctrls} form controls all labelled, header/nav/main/footer on the 21 language pages "
                               f"(root chooser and root 404 are a single main landmark with no content outside it)")


@test("T-13", "Keyboard: skip link is the first focusable element and moves focus to main; visible :focus-visible style on every focusable element",
      "NFR-03, AC-10")
def t_keyboard(c: Ctx):
    problems = []
    total = 0
    ctx, page = c.page(1280)
    try:
        for path in ALL_PATHS:
            page.goto(c.url(path))
            page.keyboard.press("Tab")
            first = page.evaluate("""() => { const a = document.activeElement; const r = a.getBoundingClientRect();
                return { cls: a.className, href: a.getAttribute('href'), inView: r.top >= 0 && r.bottom <= innerHeight && r.width > 0,
                         fv: a.matches(':focus-visible') }; }""")
            check(first["cls"] == "skip-link" and first["href"] == "#main", problems, f"{path}: first Tab focuses {first}")
            check(first["inView"], problems, f"{path}: skip link not visible when focused")
            page.keyboard.press("Enter")
            page.wait_for_timeout(100)
            act = page.evaluate("document.activeElement.id")
            check(act == "main", problems, f"{path}: after skip link focus is on '{act}', not main")
            # next Tab must land inside main
            page.keyboard.press("Tab")
            inside = page.evaluate("!!document.activeElement.closest('main')")
            hdr_links = page.evaluate("document.querySelectorAll('main a, main button, main input, main textarea').length")
            if hdr_links:
                check(inside, problems, f"{path}: Tab after skip link leaves main")
            # walk through all focusable elements and check the focus indicator
            page.goto(c.url(path))
            seen = set()
            for _ in range(200):
                page.keyboard.press("Tab")
                info = page.evaluate("""() => { const a = document.activeElement;
                    if (!a || a === document.body) return null;
                    const cs = getComputedStyle(a);
                    const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1;
                    const shadow = cs.boxShadow && cs.boxShadow !== 'none';
                    if (!a.__e2eKey) a.__e2eKey = (window.__e2eCount = (window.__e2eCount || 0) + 1);
                    const key = a.__e2eKey;
                    return { key, outline, shadow, fv: a.matches(':focus-visible'), what: a.tagName.toLowerCase() + ' ' + (a.textContent || a.name || '').trim().slice(0, 20),
                             o: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor }; }""")
                if not info or info["key"] in seen:
                    break
                seen.add(info["key"])
                total += 1
                check(info["fv"] and (info["outline"] or info["shadow"]), problems,
                      f"{path}: no visible focus on {info['what']} ({info['o']})")
    finally:
        ctx.close()
    return summarize(problems, f"23 pages: first Tab = visible skip link to #main, Enter moves focus to <main>, next Tab stays "
                               f"in main; {total} focus stops all show an outline/box-shadow via :focus-visible")


@test("T-14", "Text contrast >= 4.5:1 (3:1 for large text) for all visible text nodes against the nearest solid background",
      "NFR-03")
def t_contrast(c: Ctx):
    problems = []
    nodes = 0
    worst = None
    for w in (1280, 375):
        ctx, page = c.page(w, 900, reduced=True, mobile=w < 800)
        try:
            for path in ALL_PATHS:
                page.goto(c.url(path))
                if w < 800 and page.locator(".menu-toggle").is_visible():
                    page.click(".menu-toggle")   # include the open mobile menu
                    page.wait_for_timeout(100)
                res = page.evaluate(CONTRAST_JS)
                nodes += len(res)
                for r in res:
                    need = 3.0 if r["large"] else 4.5
                    if worst is None or r["ratio"] < worst[0]["ratio"]:
                        worst = (r, path, w)
                    check(r["ratio"] >= need, problems,
                          f"{w}px {path}: '{r['text']}' {r['ratio']}:1 ({r['fg']} on {r['bg']}, {r['tag']}, need {need})")
        finally:
            ctx.close()
    wr, wp, ww = worst
    worst_txt = (f"worst {wr['ratio']}:1 = '{wr['text']}' ({wr['fg']} on {wr['bg']}, {wr['size']}px, "
                 f"{'large' if wr['large'] else 'normal'}{', gradient text' if wr['gradientText'] else ''}) on {wp} @{ww}px")
    res, obs = summarize(problems, f"{nodes} visible text nodes on 23 pages at 1280 and 375 px (mobile menu open) all pass; {worst_txt}")
    if res == "FAIL":
        obs += " | " + worst_txt
    return res, obs


@test("T-15", "Touch targets >= 24x24 CSS px for all visible interactive elements at 375 and 1280 px",
      "NFR-01, NFR-03 (WCAG 2.5.8)")
def t_targets(c: Ctx):
    problems = []
    total = inline = 0
    smallest = None
    for w in (375, 1280):
        ctx, page = c.page(w, 900, reduced=True, mobile=w < 800)
        try:
            for path in ALL_PATHS:
                page.goto(c.url(path))
                if w < 800 and page.locator(".menu-toggle").is_visible():
                    page.click(".menu-toggle")
                    page.wait_for_timeout(100)
                for t in page.evaluate(TARGETS_JS):
                    total += 1
                    if t["inline"]:
                        inline += 1
                        continue
                    m = min(t["w"], t["h"])
                    if smallest is None or m < smallest[0]:
                        smallest = (m, t["what"], path, w)
                    check(t["w"] >= 24 and t["h"] >= 24, problems, f"{w}px {path}: {t['what']} {t['w']}x{t['h']}")
        finally:
            ctx.close()
    sm = f"smallest side {smallest[0]} px ({smallest[1]} on {smallest[2]} @{smallest[3]}px)" if smallest else ""
    return summarize(problems, f"{total - inline} targets on 23 pages at 375 and 1280 px are >= 24x24 px ({sm}); "
                               f"{inline} inline links in sentences are exempt under WCAG 2.5.8")


@test("T-16", "prefers-reduced-motion: reduce -> no running animations, drawings and content fully visible",
      "FR-13, AC-13, NFR-03")
def t_motion(c: Ctx):
    problems = []
    running_normal = 0
    ctx, page = c.page(1280, reduced=True)
    try:
        for path in ALL_PATHS:
            page.goto(c.url(path))
            page.wait_for_timeout(200)
            r = page.evaluate("""() => {
                const anims = document.getAnimations();
                const running = anims.filter(a => a.playState === 'running' || a.playState === 'pending')
                    .map(a => (a.animationName || a.transitionProperty || a.constructor.name) + '@' + (a.effect && a.effect.target ? a.effect.target.className.baseVal ?? a.effect.target.className : ''));
                const hiddenReveal = [...document.querySelectorAll('.reveal')].filter(e => getComputedStyle(e).opacity !== '1').length;
                const undrawn = [...document.querySelectorAll('.bp-line')].filter(e => parseFloat(getComputedStyle(e).strokeDashoffset) !== 0).length;
                return { total: anims.length, running, hiddenReveal, undrawn };
            }""")
            check(not r["running"], problems, f"{path}: {len(r['running'])} running animation(s) {r['running'][:3]}")
            check(r["hiddenReveal"] == 0, problems, f"{path}: {r['hiddenReveal']} reveal blocks not fully visible")
            check(r["undrawn"] == 0, problems, f"{path}: {r['undrawn']} line drawings not fully drawn")
            # scroll and hover must not start animations either
            page.mouse.move(400, 400)
            page.mouse.wheel(0, 1500)
            page.wait_for_timeout(200)
            after = page.evaluate("document.getAnimations().filter(a => a.playState === 'running').length")
            check(after == 0, problems, f"{path}: {after} animation(s) start after scroll/hover")
    finally:
        ctx.close()
    ctx, page = c.page(1280, reduced=False)
    try:
        page.goto(c.url(path_of("en", "index")))
        running_normal = page.evaluate("document.getAnimations().filter(a => a.playState === 'running').length")
    finally:
        ctx.close()
    return summarize(problems, f"23 pages with reduced motion: document.getAnimations() has no running/pending animation "
                               f"(also after scroll + pointer move), all .reveal blocks opaque, all line drawings complete "
                               f"(control: {running_normal} animations run on /en/index.html without the setting)")


@test("T-17", "Localized 404 pages exist in KK/RU/EN (+ neutral root 404) with a link home", "FR-14")
def t_404_pages(c: Ctx):
    problems = []
    ctx, page = c.page(1280)
    try:
        for lang in LANGS:
            page.goto(c.url(f"/{lang}/404.html"))
            check(page.get_attribute("html", "lang") == lang, problems, f"{lang}/404: lang")
            check(page.title() == CONTENT[lang]["notFound"]["title"], problems, f"{lang}/404: title {page.title()}")
            homes = page.eval_on_selector_all("main a", "els => els.map(a => a.getAttribute('href'))")
            check(path_of(lang, "index") in homes, problems, f"{lang}/404: no home link in main ({homes})")
            check(page.locator("#site-nav").count() == 1, problems, f"{lang}/404: no navigation")
        page.goto(c.url("/404.html"))
        homes = page.eval_on_selector_all("main a", "els => els.map(a => a.getAttribute('href'))")
        check(all(path_of(l, "index") in homes for l in LANGS), problems, f"/404.html links {homes}")
        # all asset URLs are root-absolute, so the page also works when served for a deep unknown URL
        rel = page.evaluate("""() => [...document.querySelectorAll('[href],[src]')].map(e => e.getAttribute('href') || e.getAttribute('src'))
                               .filter(v => !/^(\\/|#|https?:)/.test(v))""")
        check(not rel, problems, f"/404.html has relative URLs {rel}")
    finally:
        ctx.close()
    return summarize(problems, "kk/ru/en 404.html: correct lang + localized title + header nav + link to the home page of the "
                               "same language; /404.html links to all three homes and uses only root-absolute URLs")


@test("T-18", "Unknown URL returns HTTP 404 with the custom 404 page and a link home (Apache ErrorDocument)", "FR-14")
def t_404_live(c: Ctx):
    problems = []
    results = []
    for path, lang in (("/this-page-does-not-exist-e2e.html", None), ("/en/missing-e2e.html", "en"),
                       ("/kk/missing-e2e.html", "kk"), ("/ru/missing-e2e.html", "ru")):
        status, headers, body, _ = http(c.url(path))
        text = body.decode("utf-8", "replace")
        custom = 'id="main"' in text and "404" in text
        if c.local and not custom:
            raise Outcome("N/A", f"N/A locally: php -S returns {status} with its built-in page for {path} (no ErrorDocument); "
                                 f"re-run against the deployed site")
        check(status == 404, problems, f"{path}: HTTP {status}")
        check(custom, problems, f"{path}: not the custom 404 page")
        want = [path_of(l, "index") for l in ([lang] if lang else LANGS)]
        check(all(w in text for w in want), problems, f"{path}: no link home {want}")
        if lang and custom:
            if f'lang="{lang}"' not in text:
                results.append(f"{path}: neutral 404 page served instead of /{lang}/404.html")
    res, obs = summarize(problems, "unknown URLs return 404 with the custom page and home link(s)")
    if results:
        obs += " | note: " + "; ".join(results)
    return res, obs


@test("T-19", "contact.php rejects GET (and other non-POST methods) with 405 + Allow: POST", "FR-09, NFR-05")
def t_405(c: Ctx):
    problems = []
    for method in ("GET", "PUT", "DELETE"):
        status, headers, body, _ = http(c.url("/contact.php"), method=method)
        check(status == 405, problems, f"{method} /contact.php -> {status}")
        allow = {k.lower(): v for k, v in headers.items()}.get("allow", "")
        check(allow == "POST", problems, f"{method}: Allow='{allow}'")
    status, headers, body, _ = http(c.url("/contact.php?token=1"))
    ok_token = status == 200 and re.match(rb'^\{"ts":"[A-Za-z0-9+/=]+\.[0-9a-f]{64}"\}$', body)
    check(bool(ok_token), problems, f"GET ?token=1 -> {status} {body[:60]!r}")
    cc = {k.lower(): v for k, v in headers.items()}.get("cache-control", "")
    check("no-store" in cc, problems, f"token response Cache-Control='{cc}'")
    return summarize(problems, "GET/PUT/DELETE /contact.php -> 405 with Allow: POST; GET ?token=1 -> 200 signed token, no-store")


@test("T-20", "HTTP -> HTTPS redirect (deployed only)", "AC-15, NFR-05")
def t_https(c: Ctx):
    if c.local:
        raise Outcome("SKIP", "deployed-only: local php -S has no TLS and ignores .htaccess")
    http_url = "http://" + c.host + "/en/index.html"
    status, headers, _, _ = http(http_url, follow=False)
    loc = {k.lower(): v for k, v in headers.items()}.get("location", "")
    if status in (301, 302, 307, 308) and loc.startswith("https://"):
        return "PASS", f"{http_url} -> {status} Location: {loc}"
    return "FAIL", f"{http_url} -> {status} Location: '{loc}'"


@test("T-21", "Private storage not reachable: private-data/messages.jsonl, secret.php, rl files, dotfiles -> 403/404 (deployed only)",
      "AC-09, NFR-05, R-01")
def t_private(c: Ctx):
    if c.local:
        raise Outcome("SKIP", "deployed-only: php -S ignores .htaccess and would serve private-data/ (checked on the host)")
    problems = []
    seen = []
    for p in ("/private-data/messages.jsonl", "/private-data/secret.php", "/private-data/", "/private-data/.htaccess",
              "/.htaccess", "/private-data/rl-0000.json"):
        status, _, body, _ = http(c.url(p))
        seen.append(f"{p}={status}")
        check(status in (403, 404), problems, f"{p} -> {status}")
    return summarize(problems, ", ".join(seen))


@test("T-22", "Security headers present: CSP, X-Content-Type-Options, Referrer-Policy (+ X-Frame-Options, HSTS) (deployed only)",
      "NFR-05")
def t_headers(c: Ctx):
    if c.local:
        raise Outcome("SKIP", "deployed-only: headers are set by .htaccess (mod_headers), which php -S ignores")
    problems = []
    status, headers, _, _ = http(c.url("/en/index.html"))
    h = {k.lower(): v for k, v in headers.items()}
    csp = h.get("content-security-policy", "")
    check("default-src 'self'" in csp, problems, f"CSP='{csp[:60]}'")
    check(h.get("x-content-type-options", "").lower() == "nosniff", problems, "X-Content-Type-Options missing")
    check(bool(h.get("referrer-policy")), problems, "Referrer-Policy missing")
    check(bool(h.get("x-frame-options")) or "frame-ancestors" in csp, problems, "no clickjacking protection")
    check(bool(h.get("strict-transport-security")), problems, "HSTS missing")
    return summarize(problems, "CSP default-src 'self', nosniff, Referrer-Policy, X-Frame-Options, HSTS present")


@test("T-23", "Performance budget per page: transfer <= 1 MB, JS <= 50 KB, HTML+CSS+JS <= 150 KB, no third-party requests",
      "NFR-06, NFR-04, AC-12 (partial)")
def t_perf(c: Ctx):
    problems = []
    rows = []
    for path in [path_of(l, p) for l, p in main_pages()] + ["/"]:
        ctx, page = c.page(375, 812, mobile=True)
        reqs = []
        page.on("requestfinished", lambda r: reqs.append(r))
        page.on("requestfailed", lambda r: reqs.append(r))
        try:
            page.goto(c.url(path), wait_until="networkidle")
            page.evaluate("async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } }")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(300)
            total = js = text = 0
            third = []
            for r in reqs:
                host = urllib.parse.urlsplit(r.url).netloc
                if r.url.startswith("data:"):
                    continue
                if host != c.host:
                    third.append(r.url)
                try:
                    s = r.sizes()
                    size = s["responseBodySize"] + s["responseHeadersSize"]
                except Exception:
                    size = 0
                total += size
                if r.resource_type == "script":
                    js += s["responseBodySize"]
                if r.resource_type in ("document", "stylesheet", "script"):
                    text += s["responseBodySize"]
            rows.append((path, total, js, text, len(reqs)))
            check(total <= 1024 * 1024, problems, f"{path}: {total / 1024:.0f} KB transferred")
            check(js <= 50 * 1024, problems, f"{path}: JS {js / 1024:.1f} KB")
            check(text <= 150 * 1024, problems, f"{path}: HTML+CSS+JS {text / 1024:.0f} KB")
            check(not third, problems, f"{path}: third-party requests {third[:3]}")
        finally:
            ctx.close()
    big = max(rows, key=lambda r: r[1])
    obs = (f"{len(rows)} pages, all requests same-origin; largest {big[0]} = {big[1] / 1024:.0f} KB in {big[4]} requests "
           f"(JS {big[2] / 1024:.1f} KB, HTML+CSS+JS {big[3] / 1024:.0f} KB"
           f"{', uncompressed: php -S sends no gzip' if c.local else ''}). Lighthouse score/LCP not measurable here")
    return summarize(problems, obs)


# ----------------------------------------------------------------------------------------------- runner

def port_free(port: int) -> bool:
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", port)) != 0


def start_php(docroot: Path):
    if not (docroot / "index.html").exists():
        sys.exit(f"{docroot}/index.html not found - run `npm run build` first")
    if not port_free(LOCAL_PORT):
        sys.exit(f"port {LOCAL_PORT} is busy")
    proc = subprocess.Popen(["php", "-S", f"127.0.0.1:{LOCAL_PORT}", "-t", str(docroot)],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        if not port_free(LOCAL_PORT):
            return proc
        time.sleep(0.1)
    proc.kill()
    sys.exit("php -S did not start")


def snapshot_private(d: Path) -> dict:
    if not d.is_dir():
        return {"exists": False, "files": {}}
    return {"exists": True, "files": {f.name: f.read_bytes() for f in d.iterdir() if f.is_file()}}


def restore_private(d: Path, snap: dict):
    if not d.is_dir():
        return
    if not snap["exists"]:
        shutil.rmtree(d)
        return
    for f in d.iterdir():
        if f.is_file() and f.name not in snap["files"]:
            f.unlink()
    for name, data in snap["files"].items():
        p = d / name
        if not p.exists() or p.read_bytes() != data:
            p.write_bytes(data)


def write_reports(base: str, local: bool, started: str, duration: float):
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    counts = {}
    for r in RESULTS:
        counts[r["result"]] = counts.get(r["result"], 0) + 1
    data = {
        "suite": "tests/e2e/run_e2e.py",
        "base_url": base,
        "mode": "local (php -S, no .htaccess)" if local else "deployed",
        "started": started,
        "duration_s": round(duration, 1),
        "summary": counts,
        "tests": RESULTS,
    }
    (EVIDENCE / "e2e-results.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    esc = lambda s: str(s).replace("|", "\\|").replace("\n", " ")
    lines = [
        "# End-to-end test results",
        "",
        f"- Suite: `tests/e2e/run_e2e.py` (Python + Playwright/Chromium)",
        f"- Base URL: `{base}` ({data['mode']})",
        f"- Run: {started}, {data['duration_s']} s",
        f"- Summary: " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items())),
        "",
        "| ID | Title | Covers | Result | Observation |",
        "|---|---|---|---|---|",
    ]
    for r in RESULTS:
        lines.append(f"| {r['id']} | {esc(r['title'])} | {esc(r['covers'])} | **{r['result']}** | {esc(r['observation'])} |")
    lines.append("")
    (EVIDENCE / "e2e-results.md").write_text("\n".join(lines), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("base_url", nargs="?", default=os.environ.get("BASE_URL", ""))
    ap.add_argument("--docroot", default=str(ROOT / "dist"))
    ap.add_argument("--skip-submissions", action="store_true")
    ap.add_argument("--only", help="comma-separated test IDs to run, e.g. T-01,T-14")
    args = ap.parse_args()

    proc = None
    base = args.base_url.strip()
    if not base:
        proc = start_php(Path(args.docroot))
        base = f"http://127.0.0.1:{LOCAL_PORT}"
    host = urllib.parse.urlsplit(base).hostname or ""
    local = host in ("127.0.0.1", "localhost", "::1")
    docroot = Path(args.docroot) if local else None
    snap = snapshot_private(docroot / "private-data") if docroot else None

    started = datetime.now(timezone.utc).isoformat(timespec="seconds")
    t0 = time.time()
    only = set(args.only.split(",")) if args.only else None
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            c = Ctx(base, local, docroot, not args.skip_submissions, browser)
            for tid, title, covers, fn in TESTS:
                if only and tid not in only:
                    continue
                t1 = time.time()
                try:
                    result, obs = fn(c)
                except Outcome as o:
                    result, obs = o.result, o.observation
                except Exception as e:  # a crash is a failed test, not a crashed suite
                    result, obs = "FAIL", f"test error: {type(e).__name__}: {str(e).splitlines()[0][:200]}"
                    traceback.print_exc()
                RESULTS.append({"id": tid, "title": title, "covers": covers, "result": result,
                                "observation": obs, "duration_s": round(time.time() - t1, 1)})
                print(f"{tid} {result:4} {title}\n      {obs}", flush=True)
            browser.close()
    finally:
        if proc:
            proc.terminate()
            proc.wait(timeout=5)
        if snap is not None:
            restore_private(docroot / "private-data", snap)
    write_reports(base, local, started, time.time() - t0)
    failed = sum(1 for r in RESULTS if r["result"] == "FAIL")
    print(f"\n{len(RESULTS)} tests: " + ", ".join(f"{k} {sum(1 for r in RESULTS if r['result'] == k)}"
                                             for k in ("PASS", "FAIL", "N/A", "SKIP")))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
