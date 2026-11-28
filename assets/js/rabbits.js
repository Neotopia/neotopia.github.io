/**
 * rabbits.js — the rabbit family in the bottom strip (Didier, the teal one,
 * is drawn in index.html and animated in CSS; he is left as he is).
 *
 * Claudia — the mother. Always in the strip, keeping pace just behind Didier
 *   like a real rabbit would: arcing hops (crouch, take-off, ears swept back,
 *   squash on landing), longer bounds when she falls behind, short pauses to
 *   sniff or look around when she is level with him.
 * Claude  — her little one, who rides the rabbit train (train.js). At the
 *   terminus he jumps off (`rabbit:arrived`), lands in the strip and hops
 *   after his mother. He stays down there even if the visitor scrolls back
 *   up; clicking him sends him back onto the train (`rabbit:reboard`).
 *
 * Both share the train rabbit's drawing: white, black ear tips.
 * Reduced motion: Claudia sits still; the train never leaves the start, so
 * Claude stays on board.
 */
(function () {
  var track = document.querySelector('.rabbit-track');
  if (!track) return;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function el(name, attrs, parent) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /* one rabbit: the train rabbit's drawing, split into parts that move */
  function Rabbit(opts) {
    var r = this;
    r.size = opts.size;                       // 1 = Claude, bigger for Claudia
    r.wrap = document.createElement(opts.button ? 'button' : 'div');
    r.wrap.className = 'hopper ' + opts.className;
    if (opts.button) r.wrap.type = 'button';
    else r.wrap.setAttribute('aria-hidden', 'true');
    var svg = el('svg', { viewBox: '0 0 34 40', width: Math.round(30 * r.size), height: Math.round(36 * r.size),
      focusable: 'false', 'aria-hidden': 'true' });
    r.body = el('g', { class: 'c-body' }, svg);
    r.ears = el('g', { class: 'c-ears' }, r.body);
    el('ellipse', { cx: 13, cy: 10, rx: 3.6, ry: 9.5, transform: 'rotate(-12 13 10)', class: 'tr-fur' }, r.ears);
    el('ellipse', { cx: 21, cy: 9, rx: 3.6, ry: 9.5, transform: 'rotate(12 21 9)', class: 'tr-fur' }, r.ears);
    el('ellipse', { cx: 13, cy: 10, rx: 1.4, ry: 6, transform: 'rotate(-12 13 10)', class: 'tr-ear' }, r.ears);
    el('ellipse', { cx: 21, cy: 9, rx: 1.4, ry: 6, transform: 'rotate(12 21 9)', class: 'tr-ear' }, r.ears);
    el('ellipse', { cx: 11.6, cy: 3.2, rx: 2.6, ry: 3.4, transform: 'rotate(-12 13 10)', class: 'tr-tip' }, r.ears);
    el('ellipse', { cx: 22.4, cy: 2.2, rx: 2.6, ry: 3.4, transform: 'rotate(12 21 9)', class: 'tr-tip' }, r.ears);
    el('ellipse', { cx: 15, cy: 32, rx: 11, ry: 7, class: 'tr-fur' }, r.body);
    el('circle', { cx: 4.5, cy: 33, r: 3.2, class: 'tr-fur' }, r.body);
    r.head = el('g', { class: 'c-head' }, r.body);
    el('circle', { cx: 19, cy: 23, r: 8, class: 'tr-fur' }, r.head);
    el('circle', { cx: 22.5, cy: 21.5, r: 1.8, class: 'tr-eye' }, r.head);
    r.nose = el('circle', { cx: 26.6, cy: 25, r: 1.4, class: 'tr-nose' }, r.head);
    r.wrap.appendChild(svg);
    track.appendChild(r.wrap);

    r.x = opts.x || 0;
    r.hopDx = 26 * r.size;
    r.hopH = 14 * r.size;
    r.hopMs = 320 + 60 * (r.size - 1);
    r.step = null;
    r.plan = [];
    r.decide = opts.decide;                   // returns the next step
  }

  Rabbit.prototype.pose = function (dx, dy, tilt, sx, sy, earTilt, headTilt) {
    this.wrap.style.transform = 'translate(' + (this.x + dx) + 'px,' + (-dy) + 'px)';
    this.body.style.transform = 'rotate(' + tilt + 'deg) scale(' + sx + ',' + sy + ')';
    this.ears.style.transform = 'rotate(' + earTilt + 'deg)';
    this.head.style.transform = 'rotate(' + headTilt + 'deg)';
  };

  Rabbit.prototype.tick = function (now) {
    if (!this.step) { this.step = this.decide(this); this.start = now; }
    var s = this.step, t = now - this.start;
    if (s.kind === 'hop') {
      var dx = s.dx, up = 60, land = 100, total = up + this.hopMs + land;
      if (t >= total) { this.x += dx; this.step = null; this.pose(0, 0, 0, 1, 1, 0, 0); return; }
      if (t < up) {                                     // crouch before take-off
        var c = t / up;
        this.pose(0, 0, -4 * c, 1 + .05 * c, 1 - .1 * c, -6 * c, 0);
      } else if (t < up + this.hopMs) {                 // airborne arc, ears swept back
        var p = (t - up) / this.hopMs;
        this.pose(dx * easeOut(p), 4 * this.hopH * p * (1 - p), 10 - 18 * p, .97, 1.04, -22 + 14 * p, 0);
      } else {                                          // land and squash
        var l = Math.min(1, (t - up - this.hopMs) / land), q = Math.sin(l * Math.PI);
        this.pose(dx, 0, -6 * (1 - l), 1 + .08 * q, 1 - .12 * q, 8 * (1 - l), 0);
      }
    } else {
      if (t >= s.ms) { this.step = null; return; }
      if (s.kind === 'sniff') {
        this.pose(0, 0, 0, 1, 1, 2 * Math.sin(t / 220), 3 * Math.sin(t / 160));
        this.nose.setAttribute('r', 1.4 + .4 * Math.abs(Math.sin(t / 70)));
      } else {                                          // sit up and look around
        var k = Math.min(1, t / 250, (s.ms - t) / 250);
        this.pose(0, 3 * k, -10 * k, 1, 1 + .05 * k, -6 * k, 10 * k * Math.sin(t / 400));
      }
    }
  };

  function width() { return track.clientWidth; }

  /* ── Claudia, the mother: keeps pace with Didier, a little behind him ── */
  var didier = track.querySelector('.rabbit-wrap');
  function didierX() {
    if (!didier) return width() / 2;
    return didier.getBoundingClientRect().left - track.getBoundingClientRect().left;
  }
  var claudia = new Rabbit({
    className: 'claudia', size: 1.3, x: Math.round(width() * 0.2),
    decide: function (r) {
      if (r.x > width() + 50) r.x = -70;               // round the edge again, like Didier
      var gap = didierX() - 58 - r.x;                  // her spot: just behind Didier
      if (gap < -width() / 2) return { kind: 'hop', dx: r.hopDx };   // he went round: carry on
      if (gap > 160) return { kind: 'hop', dx: r.hopDx * 3 };         // bound to catch up
      if (gap > 10) return { kind: 'hop', dx: Math.max(12, Math.min(gap, r.hopDx * 2.2)) };
      // she is level with him: a short pause before the next bound
      return { kind: Math.random() < 0.7 ? 'sniff' : 'look', ms: rnd(180, 420) };
    }
  });

  /* ── Claude, her little one: catches up and stays just behind her ───── */
  var claudeLabels = { en: 'Claude the little rabbit: put him back on the train', fr: 'Claude le lapereau : le remettre dans le train' };
  var claude = new Rabbit({
    className: 'claude', size: 1, button: true,
    decide: function (r) {
      var target = claudia.x - 46;
      if (r.x > width() + 50) r.x = -50;
      var gap = target - r.x;
      if (gap < -width() / 2) gap += width() + 110;     // she just went round the edge
      if (gap > 160) return { kind: 'hop', dx: r.hopDx * 3.6 };       // scamper to catch up
      if (gap > 10) return { kind: 'hop', dx: Math.max(10, Math.min(gap, r.hopDx * 2.6)) };
      return { kind: Math.random() < 0.6 ? 'sniff' : 'look', ms: rnd(150, 380) };
    }
  });
  claude.wrap.setAttribute('data-interaction-type', 'easter-egg');
  claude.wrap.setAttribute('data-section', 'footer');
  function label() { claude.wrap.setAttribute('aria-label', claudeLabels[window.currentLang === 'fr' ? 'fr' : 'en']); }
  label();
  document.addEventListener('langchange', label);
  claude.wrap.style.visibility = 'hidden';
  var claudeDown = false;

  /* ── loop ─────────────────────────────────────────────────────────────── */
  function frame(now) {
    if (reduce.matches) { claudia.pose(0, 0, 0, 1, 1, 0, 0); return; }
    claudia.tick(now);
    if (claudeDown) claude.tick(now);
    requestAnimationFrame(frame);
  }
  claudia.pose(0, 0, 0, 1, 1, 0, 0);
  if (!reduce.matches) requestAnimationFrame(frame);
  if (reduce.addEventListener) reduce.addEventListener('change', function () {
    if (!reduce.matches) requestAnimationFrame(frame);
  });

  /* ── Claude jumps off the train at the terminus ─────────────────────── */
  document.addEventListener('rabbit:arrived', function (e) {
    if (reduce.matches || claudeDown) return;
    var from = e.detail;                                // his page position on the cab
    var box = track.getBoundingClientRect();
    var landX = Math.max(0, from.x - 15) + 20;
    var dy = from.y - (box.top + window.scrollY + box.height - 12 - 36);
    claude.x = landX;
    claude.step = null;
    claude.wrap.style.visibility = 'visible';
    var leap = claude.wrap.animate([
      { transform: 'translate(' + (landX - 20) + 'px,' + dy + 'px)' },
      { transform: 'translate(' + (landX - 10) + 'px,' + (dy - 50) + 'px)', offset: .35 },
      { transform: 'translate(' + landX + 'px,0px) scale(1.08,.88)', offset: .9 },
      { transform: 'translate(' + landX + 'px,0px)' }
    ], { duration: 700, easing: 'ease-in' });
    leap.onfinish = function () { claudeDown = true; };
  });

  /* ── a click sends Claude back onto the train ───────────────────────── */
  claude.wrap.addEventListener('click', function () {
    if (!claudeDown) return;
    claudeDown = false;
    var x = claude.x;
    var leap = claude.wrap.animate([
      { transform: 'translate(' + x + 'px,0px)', opacity: 1 },
      { transform: 'translate(' + x + 'px,-46px)', opacity: 1, offset: .45 },
      { transform: 'translate(' + x + 'px,-90px)', opacity: 0 }
    ], { duration: 520, easing: 'ease-out' });
    leap.onfinish = function () {
      claude.wrap.style.visibility = 'hidden';
      document.dispatchEvent(new CustomEvent('rabbit:reboard'));
    };
  });
})();
