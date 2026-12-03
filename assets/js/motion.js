/* Decorative motion layer (loaded with defer). Nothing here is needed to read or use the site:
   it is skipped completely when the visitor asks for reduced motion, and every element it creates is aria-hidden. */
(function () {
  'use strict';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mq && mq.matches) return;
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  var root = document.documentElement;
  var raf = window.requestAnimationFrame;

  function el(cls) {
    var d = document.createElement('div');
    d.className = cls;
    d.setAttribute('aria-hidden', 'true');
    document.body.appendChild(d);
    return d;
  }

  /* 1. hero title: each word rises from a mask (text stays one heading for screen readers) */
  var title = document.querySelector('.hero h1');
  if (title && title.children.length === 0) {
    var words = title.textContent.trim().split(/\s+/);
    title.textContent = '';
    words.forEach(function (w, i) {
      var outer = document.createElement('span');
      var inner = document.createElement('span');
      outer.className = 'word';
      inner.textContent = w;
      inner.style.setProperty('--i', i);
      outer.appendChild(inner);
      title.appendChild(outer);
      if (i < words.length - 1) title.appendChild(document.createTextNode(' '));
    });
  }

  /* 2. section headings get a hand-inked underline when they scroll into view */
  if ('IntersectionObserver' in window) {
    var heads = document.querySelectorAll('.main h2');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-inked'); io.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    heads.forEach(function (h) { h.classList.add('ink'); io.observe(h); });
  }

  /* 3. scroll progress line + slow parallax of the watercolour washes */
  var bar = el('scroll-progress');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    raf(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var y = window.scrollY || window.pageYOffset;
      bar.style.setProperty('--progress', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      root.style.setProperty('--sy', Math.round(y));
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (!fine) return;

  /* 4. custom cursor: a dot and a lagging ring that grows over links and buttons */
  var dot = el('cursor-dot');
  var ring = el('cursor-ring');
  var mx = -100, my = -100, rx = -100, ry = -100;
  window.addEventListener('pointermove', function (e) {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
  }, { passive: true });
  (function loop() {
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
    raf(loop);
  })();
  document.addEventListener('pointerover', function (e) {
    var hot = e.target.closest && e.target.closest('a, button, input, textarea, .card');
    ring.classList.toggle('is-hover', !!hot);
    dot.classList.toggle('is-hover', !!hot);
  });

  /* 5. magnetic buttons */
  document.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      var x = (e.clientX - r.left - r.width / 2) * 0.22;
      var y = (e.clientY - r.top - r.height / 2) * 0.3;
      b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  /* 6. 3D tilt + light sheen on paper cards (not on the form card) */
  document.querySelectorAll('.card:not(.form-card)').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.classList.add('tilting');
      c.style.setProperty('--ry', ((px - 0.5) * 7).toFixed(2) + 'deg');
      c.style.setProperty('--rx', ((0.5 - py) * 7).toFixed(2) + 'deg');
      c.style.setProperty('--cx', (px * 100).toFixed(1) + '%');
      c.style.setProperty('--cy', (py * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', function () {
      c.classList.remove('tilting');
      c.style.removeProperty('--rx');
      c.style.removeProperty('--ry');
    });
  });
})();
