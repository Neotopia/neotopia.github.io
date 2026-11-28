/**
 * train.js — the rabbit's railway. A rail runs down the page from the hero
 * to the Contact section and the rabbit's train rides it as the visitor
 * scrolls.
 *
 * Wide screens (side margins wide enough): the rail zigzags, running down
 * the left margin beside one section and crossing to the right margin in the
 * empty padding between two sections, so it never passes under text.
 * Narrower screens: it stays in a lane on the left edge with a small wiggle
 * between sections (the content is padded clear of that lane in style.css).
 *
 * Each section is a stop with a portfolio KPI parked beside it (see kpis). Under prefers-reduced-motion the
 * train stays parked at the start and nothing is released.
 */
(function () {
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var CAR_GAP = 62;            // distance between car centres along the rail
  var LANE_X = 23;             // rail position when it stays on the left edge
  var MIN_MARGIN = 130;        // side margin needed for the zigzag

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var labels = ['Tracking', 'BigQuery', 'dbt', 'Dashboard'];

  // KPI tags parked at each stop, keyed by section id. Figures come from the
  // portfolio's own copy; update them here when the portfolio changes.
  var kpis = {
    en: {
      about:    ['4+ years', 'tracking & data quality'],
      skills:   ['+3 skills', 'vs last year: Python, dbt, BigQuery'],
      projects: ['3 projects', '+1 vs last year'],
      contact:  ['+1 contact?', 'your move']
    },
    fr: {
      about:    ['4+ ans', 'tracking & qualité de la donnée'],
      skills:   ['+3 compétences', 'vs l\'an dernier : Python, dbt, BigQuery'],
      projects: ['3 projets', '+1 vs l\'an dernier'],
      contact:  ['+1 contact ?', 'à vous de jouer']
    }
  };

  var layer, svg, path, total = 0, samples = [], cars = [], rider;
  var onBoard = true, armed = true, headLen = 0, ticking = false, zigzag = false, contentBox;

  function lang() { return window.currentLang === 'fr' ? 'fr' : 'en'; }
  function el(name, attrs) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function add(p, name, attrs) { var n = el(name, attrs); p.appendChild(n); return n; }

  /* cars are drawn facing +x with the rail at y = 0, then rotated along it */
  function locoSVG() {
    var s = el('svg', { width: 60, height: 40, viewBox: '-30 -26 60 40', 'aria-hidden': 'true' });
    add(s, 'rect', { x: 10, y: -20, width: 6, height: 9, rx: 1.5, class: 'tr-ink' });
    add(s, 'rect', { x: -6, y: -13, width: 30, height: 15, rx: 7, class: 'tr-accent' });
    add(s, 'rect', { x: -26, y: -17, width: 22, height: 19, rx: 3, class: 'tr-ink' });
    add(s, 'rect', { x: -27, y: 2, width: 52, height: 4, rx: 2, class: 'tr-ink' });
    [-16, 0, 16].forEach(function (x) { add(s, 'circle', { cx: x, cy: 7, r: 4.5, class: 'tr-wheel' }); });
    return s;
  }
  function wagonSVG(text) {
    var s = el('svg', { width: 60, height: 40, viewBox: '-30 -26 60 40', 'aria-hidden': 'true' });
    add(s, 'rect', { x: -27, y: -14, width: 54, height: 17, rx: 3, class: 'tr-ink' });
    add(s, 'rect', { x: -28, y: 2, width: 56, height: 4, rx: 2, class: 'tr-ink' });
    [-16, 16].forEach(function (x) { add(s, 'circle', { cx: x, cy: 7, r: 4.5, class: 'tr-wheel' }); });
    var t = add(s, 'text', { x: 0, y: -2, 'text-anchor': 'middle', class: 'tr-label' });
    t.textContent = text;
    return s;
  }
  function rabbitSVG() {
    var s = el('svg', { width: 30, height: 36, viewBox: '0 0 34 40', class: 'tr-rider', 'aria-hidden': 'true' });
    add(s, 'ellipse', { cx: 13, cy: 10, rx: 3.6, ry: 9.5, transform: 'rotate(-12 13 10)', class: 'tr-fur' });
    add(s, 'ellipse', { cx: 21, cy: 9, rx: 3.6, ry: 9.5, transform: 'rotate(12 21 9)', class: 'tr-fur' });
    add(s, 'ellipse', { cx: 13, cy: 10, rx: 1.4, ry: 6, transform: 'rotate(-12 13 10)', class: 'tr-ear' });
    add(s, 'ellipse', { cx: 21, cy: 9, rx: 1.4, ry: 6, transform: 'rotate(12 21 9)', class: 'tr-ear' });
    add(s, 'ellipse', { cx: 15, cy: 32, rx: 11, ry: 7, class: 'tr-fur' });
    add(s, 'circle', { cx: 4.5, cy: 33, r: 3.2, class: 'tr-fur' });
    add(s, 'circle', { cx: 19, cy: 23, r: 8, class: 'tr-fur' });
    // black ear tips
    add(s, 'ellipse', { cx: 11.6, cy: 3.2, rx: 2.6, ry: 3.4, transform: 'rotate(-12 13 10)', class: 'tr-tip' });
    add(s, 'ellipse', { cx: 22.4, cy: 2.2, rx: 2.6, ry: 3.4, transform: 'rotate(12 21 9)', class: 'tr-tip' });
    add(s, 'circle', { cx: 22.5, cy: 21.5, r: 1.8, class: 'tr-eye' });
    add(s, 'circle', { cx: 26.6, cy: 25, r: 1.4, class: 'tr-nose' });
    return s;
  }

  function build() {
    layer = document.createElement('div');
    layer.className = 'rail-line';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    var train = document.createElement('div');
    train.className = 'rail-train';
    var loco = document.createElement('div');
    loco.className = 'rail-car';
    loco.appendChild(locoSVG());
    train.appendChild(loco);
    cars.push(loco);
    labels.forEach(function (text) {
      var c = document.createElement('div');
      c.className = 'rail-car';
      c.appendChild(wagonSVG(text));
      train.appendChild(c);
      cars.push(c);
    });
    rider = rabbitSVG();
    train.appendChild(rider);
    layer.appendChild(train);
  }

  /* ── geometry ─────────────────────────────────────────────────────────── */
  function sections() {
    return Array.prototype.map.call(document.querySelectorAll('main > section'), function (s) {
      var r = s.getBoundingClientRect();
      return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY, el: s };
    });
  }

  function measureContent() {
    // the centred content column (max-w-4xl) of the first section after the hero
    var inner = document.querySelector('main > section + section > div');
    var r = inner ? inner.getBoundingClientRect() : { left: 0, right: window.innerWidth };
    return { left: r.left, right: r.right };
  }

  function buildPath(secs) {
    var W = document.documentElement.clientWidth;
    contentBox = measureContent();
    var margin = Math.min(contentBox.left, W - contentBox.right);
    zigzag = margin >= MIN_MARGIN;
    var leftX = zigzag ? contentBox.left / 2 : LANE_X;
    var rightX = zigzag ? (contentBox.right + W) / 2 : LANE_X;

    // start where the train's last wagon sits when the page is at the top,
    // so no bare rail sticks out above a train that cannot go there
    var startY = Math.max(secs[0].top + 110,
      window.innerHeight * 0.6 - CAR_GAP * (cars.length - 1) - 12);
    var last = secs[secs.length - 1];
    var endY = last.bottom - 60;                       // the line ends at Contact
    var pts = [], d = 'M' + leftX + ' ' + startY;
    secs.forEach(function (s, i) {
      // the hero keeps the rail on the left (its decorative widgets are on the right)
      var x = (zigzag && i % 2 === 1) ? rightX : leftX;
      pts.push({ x: x, y: Math.max(startY, s.top + 40), section: s });
    });
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], next = pts[i + 1];
      if (!next) { d += ' L' + p.x + ' ' + endY; break; }
      var boundary = secs[i + 1].top;                  // empty padding on both sides
      var span = 48;
      d += ' L' + p.x + ' ' + (boundary - span);
      if (Math.abs(next.x - p.x) < 1) {
        // narrow lane: a small wiggle so the line reads as a railway
        d += ' C' + (p.x + 12) + ' ' + (boundary - span / 3) + ' ' + (p.x + 12) + ' ' + (boundary + span / 3) + ' ' + p.x + ' ' + (boundary + span);
      } else {
        d += ' C' + p.x + ' ' + boundary + ' ' + next.x + ' ' + boundary + ' ' + next.x + ' ' + (boundary + span);
      }
    }
    return { d: d, pts: pts, endY: endY };
  }

  function draw() {
    layer.querySelectorAll('svg.rail, .rail-flag, .rail-metric').forEach(function (n) { n.remove(); });
    var secs = sections();
    if (!secs.length) return;
    var W = document.documentElement.clientWidth;
    var H = document.documentElement.scrollHeight;
    layer.style.width = W + 'px';
    layer.style.height = H + 'px';
    var built = buildPath(secs);

    svg = el('svg', { class: 'rail', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, focusable: 'false' });
    add(svg, 'path', { d: built.d, class: 'rail-ties' });
    path = add(svg, 'path', { d: built.d, class: 'rail-steel' });
    add(svg, 'path', { d: built.d, class: 'rail-gap' });
    built.pts.forEach(function (p) { add(svg, 'circle', { cx: p.x, cy: p.y + 30, r: 7, class: 'rail-stop' }); });
    var endPt = built.pts[built.pts.length - 1];
    add(svg, 'rect', { x: endPt.x - 14, y: built.endY - 3, width: 28, height: 7, rx: 2, class: 'rail-buffer' });
    layer.insertBefore(svg, layer.firstChild);

    total = path.getTotalLength();
    samples = [];
    for (var len = 0; len <= total; len += 6) samples.push({ len: len, y: path.getPointAtLength(len).y });

    parkFlags(built.pts);
    update(true);
  }

  // a sample tag beside the rail at every stop after the hero, kept on the
  // side of the rail that has room (never over the content column)
  function parkFlags(pts) {
    var table = kpis[lang()];
    pts.forEach(function (p) {
      var k = table[p.section.el.id];
      if (!k) return;
      var flag = tag('rail-flag', k[0], k[1]);
      flag.style.top = (p.y - 14) + 'px';
      place(flag, p.x);
      layer.appendChild(flag);
    });
  }

  function tag(cls, text, sample) {
    var n = document.createElement('span');
    n.className = cls;
    n.textContent = text;
    var small = document.createElement('small');
    small.textContent = sample;
    n.appendChild(small);
    return n;
  }

  function place(node, x) {
    // tags sit in the open margin: away from the content column
    var towardsOuter = zigzag && x > contentBox.right;
    node.style.left = (towardsOuter ? x - 16 : x + 16) + 'px';
    if (towardsOuter) node.classList.add('is-left');
  }

  /* ── train ────────────────────────────────────────────────────────────── */
  function lengthAtY(y) {
    var lo = 0, hi = samples.length - 1;
    if (!samples.length) return 0;
    if (y <= samples[0].y) return 0;
    if (y >= samples[hi].y) return total;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (samples[mid].y < y) lo = mid; else hi = mid;
    }
    return samples[hi].len;
  }

  // the point of the rail the train's head follows: 60% down the viewport,
  // stretched a little so that it reaches the terminus at the bottom of the page
  function lookY() {
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var base = window.scrollY + window.innerHeight * 0.6;
    var endY = samples.length ? samples[samples.length - 1].y : 0;
    var shortfall = Math.max(0, endY - (maxScroll + window.innerHeight * 0.6)) + 4;
    return base + shortfall * Math.min(1, window.scrollY / maxScroll);
  }

  function at(len) {
    var a = path.getPointAtLength(Math.max(0, Math.min(total, len - 3)));
    var b = path.getPointAtLength(Math.max(0, Math.min(total, len + 3)));
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
  }

  function update(force) {
    ticking = false;
    if (!path) return;
    var parked = CAR_GAP * (cars.length - 1) + 10;
    var target = reduce.matches ? parked
      : Math.max(parked, lengthAtY(lookY()));
    target = Math.min(total, target);
    headLen = target;

    cars.forEach(function (c, i) {
      var p = at(headLen - i * CAR_GAP);
      var flip = Math.abs(p.angle) > 100;   // travelling left: mirror instead of turning upside down
      c.style.transform = 'translate(' + (p.x - 30) + 'px,' + (p.y - 26) + 'px)';
      c.firstChild.style.transform = flip ? 'rotate(' + (p.angle - 180) + 'deg) scaleX(-1)' : 'rotate(' + p.angle + 'deg)';
      var label = c.querySelector('.tr-label');
      if (label) label.setAttribute('transform', flip ? 'scale(-1 1)' : '');
    });
    // at the terminus Claude, the little rabbit, jumps off (rabbits.js takes over: Claude joins his mother Claudia); she only
    // comes back when clicked, and jumps again once the train has left and returned
    if (headLen < total - 80) armed = true;
    if (onBoard && armed && !reduce.matches && headLen >= total - 8) {
      onBoard = false;
      armed = false;
      var cabNow = at(headLen - 14);
      document.dispatchEvent(new CustomEvent('rabbit:arrived', { detail: { x: cabNow.x, y: cabNow.y - 24 } }));
    }
    rider.style.visibility = onBoard ? 'visible' : 'hidden';

    // the rabbit rides upright on the cab
    var cab = at(headLen - 14);
    var steep = Math.abs(Math.sin(cab.angle * Math.PI / 180)) > 0.7;
    rider.style.transform = 'translate(' + (cab.x - 15) + 'px,' + (cab.y - (steep ? 24 : 40)) + 'px)' +
      (Math.abs(cab.angle) > 100 ? ' scaleX(-1)' : '');

  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { update(false); }); }
  }

  document.addEventListener('rabbit:reboard', function () {
    onBoard = true;
    armed = false;          // she won't jump straight off again at the terminus
    update(true);
  });

  build();
  draw();
  window.addEventListener('scroll', onScroll, { passive: true });
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 120); });
  window.addEventListener('load', draw);
  if (reduce.addEventListener) reduce.addEventListener('change', draw);
  document.addEventListener('langchange', function () { setTimeout(draw, 30); });
})();
