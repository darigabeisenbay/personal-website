/* Progressive enhancement only. The site works without this file.
   No texts live here: every message is read from data-* attributes rendered by the build. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LANGS = ['kk', 'ru', 'en'];

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { /* storage blocked: ignore */ }
    return null;
  }

  ready(function () {
    var body = document.body;

    /* ---- remember language / root "continue in …" */
    var pageLang = body.getAttribute('data-lang');
    if (pageLang && LANGS.indexOf(pageLang) !== -1) store('lang', pageLang);
    if (body.getAttribute('data-page') === 'root') {
      var last = store('lang');
      if (last && LANGS.indexOf(last) !== -1) {
        var link = document.querySelector('[data-continue="' + last + '"]');
        if (link) link.hidden = false;
      }
    }

    /* ---- mobile menu disclosure */
    var toggle = document.querySelector('.menu-toggle');
    var nav = document.getElementById('site-nav');
    if (toggle && nav) {
      toggle.hidden = false;
      var setOpen = function (open) {
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        nav.classList.toggle('is-open', open);
      };
      toggle.addEventListener('click', function () {
        setOpen(toggle.getAttribute('aria-expanded') !== 'true');
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
          setOpen(false);
          toggle.focus();
        }
      });
    }

    /* ---- scroll reveal */
    var reveals = document.querySelectorAll('.reveal');
    if (!reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }

    /* ---- pointer-following light on the grid */
    var light = document.querySelector('.pointer-light');
    if (light && !reduce && window.matchMedia('(pointer: fine)').matches) {
      var frame = 0, px = 0, py = 0;
      window.addEventListener('pointermove', function (e) {
        px = e.clientX; py = e.clientY;
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = 0;
          light.style.setProperty('--mx', px + 'px');
          light.style.setProperty('--my', py + 'px');
          body.classList.add('has-pointer');
        });
      }, { passive: true });
      document.addEventListener('pointerleave', function () { body.classList.remove('has-pointer'); });
    }

    /* ---- contact form */
    var form = document.getElementById('contact-form');
    var status = document.getElementById('form-status');
    if (status) {
      var code = new URLSearchParams(window.location.search).get('status');
      var text = code && /^(sent|invalid|spam|limit|error)$/.test(code) ? status.getAttribute('data-status-' + code) : '';
      if (text) {
        status.className = 'form-status ' + (code === 'sent' ? 'is-success' : 'is-error');
        status.textContent = text;
      }
    }
    if (!form) return;
    form.noValidate = true;

    var ts = document.getElementById('f-ts');
    var tokenAt = 0;
    function fetchToken() {
      if (!window.fetch) return Promise.resolve();
      return fetch('/contact.php?token=1', { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && typeof d.ts === 'string') { ts.value = d.ts; tokenAt = Date.now(); }
        })
        .catch(function () { /* no token: server applies the stricter rate limit */ });
    }
    fetchToken();

    var rules = {
      name: function (v) { return len(v) >= 2 && len(v) <= 60; },
      contact: function (v) {
        return len(v) >= 3 && len(v) <= 100 &&
          (/^@[A-Za-z0-9_]{5,32}$/.test(v) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
      },
      message: function (v) { return len(v) >= 10 && len(v) <= 1000; }
    };
    function len(v) { return Array.from(v.trim()).length; }

    function check(input) {
      var ok = rules[input.name](input.value);
      var err = document.getElementById(input.id + '-error');
      var hint = input.id + '-hint';
      if (ok) {
        input.removeAttribute('aria-invalid');
        input.setAttribute('aria-describedby', hint);
        err.hidden = true;
        err.textContent = '';
      } else {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', hint + ' ' + err.id);
        err.textContent = input.getAttribute('data-error');
        err.hidden = false;
      }
      return ok;
    }

    var fields = Array.prototype.filter.call(form.elements, function (el) { return rules[el.name]; });
    fields.forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value !== '' || el.hasAttribute('aria-invalid')) check(el); });
      el.addEventListener('input', function () { if (el.hasAttribute('aria-invalid')) check(el); });
    });

    var sending = false;
    form.addEventListener('submit', function (e) {
      if (sending) { e.preventDefault(); return; }
      var firstBad = null;
      fields.forEach(function (el) { if (!check(el) && !firstBad) firstBad = el; });
      if (firstBad) {
        e.preventDefault();
        status.className = 'form-status is-error';
        status.textContent = form.getAttribute('data-error-summary');
        firstBad.focus();
        return;
      }
      // Token older than 90 minutes (server accepts up to 2 h): fetch a fresh one first.
      if (tokenAt && Date.now() - tokenAt > 90 * 60 * 1000) {
        e.preventDefault();
        sending = true;
        fetchToken().then(function () { form.submit(); });
        return;
      }
      sending = true;
    });
  });
})();
