/* ==========================================================================
   Christopher Li — Portfolio v2
   1. nav active state        4. case-study modal
   2. year scroll rail        5. scroll reveal
   3. hero photo ring         6. footer year
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ---------- 1. nav: underline the current page ---------- */
  var page = document.body.dataset.page;
  document.querySelectorAll('.site-nav a[data-section]').forEach(function (a) {
    a.classList.toggle('is-active', a.dataset.section === page);
  });

  /* ---------- 2. custom scrollbar: a rail whose thumb shows the year in view ---------- */
  (function initRail() {
    var rail = document.createElement('div');
    rail.className = 'rail';
    rail.setAttribute('role', 'scrollbar');
    rail.setAttribute('aria-orientation', 'vertical');
    rail.setAttribute('aria-label', 'Page scroll');
    rail.setAttribute('aria-valuemin', '0');
    rail.setAttribute('aria-valuemax', '100');
    rail.setAttribute('aria-valuenow', '0');
    rail.tabIndex = 0;
    rail.innerHTML =
      '<div class="rail-ticks"></div>' +
      '<div class="rail-thumb"><img class="rail-sprite" src="assets/images/scroll-sprite.png" alt="" aria-hidden="true" draggable="false">' +
      '<div class="rail-year" aria-hidden="true">' +
      '<span class="rail-digit"><span>2</span></span><span class="rail-digit"><span>0</span></span>' +
      '<span class="rail-digit"><span>2</span></span><span class="rail-digit"><span>6</span></span>' +
      '</div></div>';
    document.body.appendChild(rail);

    var thumb = rail.querySelector('.rail-thumb');
    var digits = Array.prototype.slice.call(rail.querySelectorAll('.rail-digit'));
    var ticksWrap = rail.querySelector('.rail-ticks');
    var yearEls = Array.prototype.slice.call(document.querySelectorAll('[data-year]'))
      .filter(function (el) { return /^\d{4}$/.test(el.dataset.year); });
    var shown = digits.map(function (d) { return d.firstElementChild.textContent; }).join('');
    var activeTimer = null;
    var ticking = false;

    function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
    function trackSpace() { return Math.max(0, rail.clientHeight - thumb.offsetHeight); }

    function setYear(year) {
      if (year === shown) return;
      var next = year.split('');
      digits.forEach(function (cell, i) {
        var old = cell.firstElementChild;
        if (old.textContent === next[i]) return;
        if (reduceMotion || !old.animate) { old.textContent = next[i]; return; }
        var incoming = document.createElement('span');
        incoming.textContent = next[i];
        cell.appendChild(incoming);
        var opts = { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards', delay: i * 40 };
        var dir = parseInt(year, 10) > parseInt(shown, 10) ? 1 : -1;   // scrolling forward in the list = older years
        old.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + (-100 * dir) + '%)' }], opts);
        var anim = incoming.animate([{ transform: 'translateY(' + (100 * dir) + '%)' }, { transform: 'translateY(0)' }], opts);
        anim.onfinish = function () { if (old.parentNode) old.remove(); incoming.style.transform = 'none'; };
      });
      shown = year;
    }

    function currentYear() {
      if (!yearEls.length) return shown;
      var line = window.innerHeight * 0.45, pick = yearEls[0];
      for (var i = 0; i < yearEls.length; i++) {
        if (yearEls[i].getBoundingClientRect().top <= line) pick = yearEls[i]; else break;
      }
      return pick.dataset.year;
    }

    function update() {
      ticking = false;
      var max = maxScroll();
      var p = max ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      thumb.style.transform = 'translateY(' + (p * trackSpace()).toFixed(1) + 'px)';
      rail.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      setYear(currentYear());
    }
    function onScroll() {
      rail.classList.add('is-active');
      clearTimeout(activeTimer);
      activeTimer = setTimeout(function () { if (!dragging) rail.classList.remove('is-active'); }, 700);
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    // small tick marks, one per tagged year change, so the rail "knows" the page
    function buildTicks() {
      ticksWrap.innerHTML = '';
      var max = maxScroll(); if (!max) return;
      var last = null;
      yearEls.forEach(function (el) {
        if (el.dataset.year === last) return;
        last = el.dataset.year;
        var y = el.getBoundingClientRect().top + window.scrollY;
        var t = document.createElement('i');
        t.className = 'rail-tick';
        t.style.top = Math.min(100, (y / (max + window.innerHeight)) * 100) + '%';
        ticksWrap.appendChild(t);
      });
    }

    // click / drag the rail to scroll
    var dragging = false;
    function scrollToPointer(e) {
      var rect = rail.getBoundingClientRect();
      var space = trackSpace(); if (!space) return;
      var y = e.clientY - rect.top - thumb.offsetHeight / 2;
      window.scrollTo(0, Math.min(1, Math.max(0, y / space)) * maxScroll());
    }
    rail.addEventListener('pointerdown', function (e) {
      dragging = true; rail.classList.add('is-active');
      try { rail.setPointerCapture(e.pointerId); } catch (_) {}
      scrollToPointer(e); e.preventDefault();
    });
    rail.addEventListener('pointermove', function (e) { if (dragging) scrollToPointer(e); });
    function endDrag() { dragging = false; rail.classList.remove('is-active'); }
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    rail.addEventListener('keydown', function (e) {
      var step = window.innerHeight * 0.8, k = e.key;
      if (k === 'ArrowDown' || k === 'PageDown') window.scrollBy(0, k === 'PageDown' ? step : 80);
      else if (k === 'ArrowUp' || k === 'PageUp') window.scrollBy(0, k === 'PageUp' ? -step : -80);
      else if (k === 'Home') window.scrollTo(0, 0);
      else if (k === 'End') window.scrollTo(0, maxScroll());
      else return;
      e.preventDefault();
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { buildTicks(); update(); });
    window.addEventListener('load', function () { buildTicks(); update(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { buildTicks(); update(); });
    buildTicks(); update();
  })();

  /* ---------- 3. hero: letters in my name point to photos on a rotating ring ---------- */
  (function initHero() {
    var ring = document.getElementById('ring');
    if (!ring) return;
    var hero = ring.closest('.hero');
    var orbs = Array.prototype.slice.call(ring.querySelectorAll('.orb'));
    var slides = Array.prototype.slice.call(ring.querySelectorAll('.me-slide'));
    var letters = Array.prototype.slice.call(document.querySelectorAll('.hl[data-i]'));
    var svg = document.getElementById('heroPointer');
    var path = svg.querySelector('path');
    var dotA = svg.querySelector('.dot-a');
    var dotB = svg.querySelector('.dot-b');
    var N = orbs.length, STEP = (Math.PI * 2) / N;
    var FRONT = Math.PI / 2;            // angle on the ring that faces the name (bottom)
    var base = -0.9, focus = -1, last = performance.now();
    var SPEED = (Math.PI * 2) / 46;     // one full turn every ~46s
    var W = 0, H = 0;

    function measure() { var r = ring.getBoundingClientRect(); W = ring.offsetWidth; H = ring.offsetHeight; }
    function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

    // loose, overlapping cluster: each card gets its own size, orbit radius and drift
    var SHAPE = [
      { w: 0.235, ar: 1.25, r: 1.00, o: 0.00 },
      { w: 0.235, ar: 1.25, r: 0.84, o: 0.16 },
      { w: 0.235, ar: 1.25, r: 1.06, o: -0.10 },
      { w: 0.235, ar: 1.25, r: 0.92, o: 0.12 },
      { w: 0.235, ar: 1.25, r: 1.02, o: -0.14 },
      { w: 0.235, ar: 1.25, r: 0.86, o: 0.10 },
      { w: 0.235, ar: 1.25, r: 1.08, o: -0.06 }
    ];
    orbs.forEach(function (o, i) {
      var sh = SHAPE[i % SHAPE.length];
      o.style.width = (sh.w * 100) + '%';
      o.style.aspectRatio = '1 / ' + sh.ar;
    });

    function layout() {
      var cx = W / 2, cy = H / 2, rx = W * 0.30, ry = H * 0.30;
      orbs.forEach(function (o, i) {
        var sh = SHAPE[i % SHAPE.length];
        var a = base + i * STEP + sh.o;
        var depth = (Math.sin(a) + 1) / 2;                 // 0 = far side, 1 = front
        var f = (focus === i);
        var s = 0.88 + depth * 0.16;
        // the hovered photo moves to the centre stage; its ring card shows the headshot instead
        var target = focus < 0 ? 0.82 + depth * 0.18 : 0.62 + depth * 0.2;
        var op = (o._op == null ? target : o._op + (target - o._op) * 0.18);
        o._op = op;
        var x = cx + rx * sh.r * Math.cos(a), y = cy + ry * sh.r * Math.sin(a);
        var ow = o.offsetWidth, oh = o.offsetHeight;
        o.style.transform = 'translate(' + (x - ow / 2).toFixed(1) + 'px,' + (y - oh / 2).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
        o.style.opacity = op.toFixed(3);
        o.style.zIndex = Math.round(depth * 100);
        o.classList.toggle('is-focus', f);
      });
    }

    function drawPointer() {
      if (focus < 0) { svg.classList.remove('on'); return; }
      var hr = hero.getBoundingClientRect();
      var lr = letters[focus].getBoundingClientRect();
      var or = orbs[focus].getBoundingClientRect();
      var stacked = window.innerWidth <= 860;
      // start at the letter, end on the edge of the card that faces it
      var x1 = lr.left + lr.width / 2 - hr.left, y1 = lr.top - hr.top + lr.height * 0.1;
      var x2, y2, c1x, c1y, c2x, c2y;
      if (stacked) {                                           // photos above, text below
        x2 = or.left + or.width / 2 - hr.left; y2 = or.bottom - hr.top + 4;
        c1x = x1; c1y = y1 - 30; c2x = x2; c2y = y2 + 50;
      } else {                                                 // text left, photos right
        x2 = or.left - hr.left - 4; y2 = or.top + or.height * 0.35 - hr.top;
        c1x = x1 + 30; c1y = y1 - 90; c2x = x2 - 120; c2y = y2 - 30;
      }
      path.setAttribute('d', 'M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1));
      dotA.setAttribute('cx', x1); dotA.setAttribute('cy', y1);
      dotB.setAttribute('cx', x2); dotB.setAttribute('cy', y2);
      svg.classList.add('on');
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!reduceMotion) base += SPEED * dt;
      layout(); drawPointer();
      requestAnimationFrame(tick);
    }

    function setFocus(i) {
      focus = i;
      hero.classList.toggle('has-focus', i >= 0);
      letters.forEach(function (l, k) { l.classList.toggle('is-on', k === i); });
      slides.forEach(function (sl) { sl.classList.toggle('on', +sl.dataset.i === i); });
    }
    letters.forEach(function (l, i) {
      // mouse/pen: hover. touch: tap to toggle (handled by the click listener below)
      l.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') setFocus(i); });
      l.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') setFocus(-1); });
      l.addEventListener('focus', function () { setFocus(i); });
      l.addEventListener('blur', function () { setFocus(-1); });
      l.addEventListener('click', function () { setFocus(i); });   // tap on touch screens (tap elsewhere to clear)
    });
    document.addEventListener('pointerdown', function (e) {
      if (focus >= 0 && !e.target.closest('.hl')) setFocus(-1);
    });

    measure(); layout();
    window.addEventListener('resize', function () { measure(); });
    if (window.ResizeObserver) new ResizeObserver(measure).observe(ring);
    requestAnimationFrame(function (t) { last = t; tick(t); });

    var arrow = document.getElementById('heroArrow');
    if (arrow) arrow.addEventListener('click', function () {
      var t = document.getElementById('work');
      if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  })();

  /* ---------- 4. case-study preview modal ---------- */
  (function initModal() {
    var overlay = document.getElementById('modalOverlay');
    if (!overlay) return;
    var win = overlay.querySelector('.modal-window');
    var vis = document.getElementById('modalVisual');
    var mNum = document.getElementById('modalNum');
    var mTitle = document.getElementById('modalTitle');
    var mMeta = document.getElementById('modalMeta');
    var mDesc = document.getElementById('modalDesc');
    var lastFocus = null;

    function open(project) {
      lastFocus = document.activeElement;
      mNum.textContent = project.dataset.num || '';
      mTitle.textContent = project.dataset.title || '';
      mMeta.textContent = project.dataset.meta || '';
      mDesc.textContent = project.dataset.desc || '';
      win.style.setProperty('--panel', getComputedStyle(project).getPropertyValue('--panel'));
      vis.innerHTML = '';
      var img = project.querySelector('.project-visual img');
      if (img) { var c = document.createElement('img'); c.src = img.src; c.alt = ''; vis.appendChild(c); vis.hidden = false; }
      else { vis.hidden = true; }
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      overlay.querySelector('.modal-close').focus();
    }
    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll('.project [data-open]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); open(el.closest('.project')); });
    });
    overlay.querySelector('.modal-close').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('is-open')) close(); });
  })();

  /* ---------- 5. fade-in on scroll ---------- */
  (function initReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in-view'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- 6. footer year ---------- */
  var y = document.getElementById('footYear');
  if (y) y.textContent = new Date().getFullYear();
  /* ---------- 8. headshot: 3D perspective tilt when hovering the photo (mouse / trackpad only) ---------- */
  (function () {
    var wrap = document.querySelector('.ring-me');
    var card = document.querySelector('.ring-me-card');
    if (!wrap || !card) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var MAX = 12;   // degrees
    wrap.addEventListener('pointermove', function (e) {
      var r = wrap.getBoundingClientRect();
      var px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      var py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      card.classList.add('is-tilting');
      card.style.setProperty('--ry', (px * MAX).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (-py * MAX).toFixed(2) + 'deg');
      card.style.setProperty('--lift', '1.03');
      card.style.setProperty('--mx', ((px + 1) * 50).toFixed(1) + '%');
      card.style.setProperty('--my', ((py + 1) * 50).toFixed(1) + '%');
    });
    wrap.addEventListener('pointerleave', function () {
      card.classList.remove('is-tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--lift', '1');
    });
  })();
})();
