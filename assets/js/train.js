/**
 * train.js — the rabbit's railway. A rail runs down the page from the hero
 * to the Contact section and the rabbit's train rides it as the visitor
 * scrolls.
 *
 * The rail always stays on the left: a gentle, regular wave (two steel rails
 * on wooden ties) whose size does not grow with the screen. Wide screens put
 * it in the left margin; narrower ones in a lane on the left edge (the
 * content is padded clear of that lane in style.css).
 *
 * Each section is a stop with a portfolio KPI parked beside it (see kpis). Under prefers-reduced-motion the
 * train stays parked at the start and nothing is released.
 */
(function () {
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var CAR_GAP = 62;            // distance between car centres along the rail
  var LANE_X = 23;             // rail position when it stays on the left edge
  var MIN_MARGIN = 130;        // left margin needed to move the rail into it

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var labels = ['Tracking', 'BigQuery', 'dbt', 'Dashboard'];

  // KPI tags parked at each stop, keyed by section id. Figures come from the
  // portfolio's own copy; growth figures are over the last 12 months (rolling),
  // so recount them whenever the portfolio is updated.
  var kpis = {
    en: {
      about:    ['4+ years', 'tracking & data quality'],
      skills:   ['+3 skills', 'last 12 months: Python, dbt, BigQuery'],
      projects: ['3 projects', '+1 in the last 12 months'],
      contact:  ['+1 contact?', 'your move']
    },
    fr: {
      about:    ['4+ ans', 'tracking & qualité de la donnée'],
      skills:   ['+3 compétences', 'sur 12 mois glissants : Python, dbt, BigQuery'],
      projects: ['3 projets', '+1 sur 12 mois glissants'],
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
  // the loco follows Lisa's 3D-printed tank engine: yellow cab over the back
  // wheel, boiler over the other two, lilac frame, chevron pilot at the front
  function locoSVG() {
    var s = el('svg', { width: 60, height: 40, viewBox: '-30 -26 60 40', 'aria-hidden': 'true' });
    add(s, 'rect', { x: -9, y: -12, width: 28, height: 13, rx: 6, class: 'tr-yellow' });      // boiler
    add(s, 'rect', { x: 17, y: -12, width: 4, height: 13, rx: 2, class: 'tr-yellow-dark' });  // smokebox door
    add(s, 'rect', { x: -1, y: -15, width: 4, height: 4, rx: 1.5, class: 'tr-yellow' });      // domes
    add(s, 'rect', { x: 5, y: -15, width: 4, height: 4, rx: 1.5, class: 'tr-yellow' });
    add(s, 'rect', { x: 12, y: -19, width: 4, height: 8, class: 'tr-yellow' });               // chimney
    add(s, 'rect', { x: 11, y: -20, width: 6, height: 2, rx: 1, class: 'tr-yellow-dark' });
    add(s, 'rect', { x: -9, y: -6, width: 22, height: 7, class: 'tr-yellow' });               // side tank
    add(s, 'rect', { x: -25, y: -19, width: 17, height: 20, rx: 1, class: 'tr-yellow' });     // cab
    add(s, 'rect', { x: -27, y: -21, width: 21, height: 3, rx: 1, class: 'tr-yellow-dark' }); // roof
    add(s, 'rect', { x: -23, y: -16, width: 6, height: 7, rx: 1, class: 'tr-window' });
    add(s, 'rect', { x: -15, y: -16, width: 5, height: 7, rx: 1, class: 'tr-window' });
    add(s, 'rect', { x: -26, y: 1, width: 49, height: 4, rx: 1, class: 'tr-lilac' });         // frame
    add(s, 'rect', { x: 21, y: -3, width: 4, height: 4, rx: 1, class: 'tr-yellow' });         // buffer
    add(s, 'path', { d: 'M20 5 H27 L24 11 H20 Z', class: 'tr-pilot' });                      // chevron pilot
    add(s, 'path', { d: 'M21 6 L23 9 M23 6 L25 8', class: 'tr-chevron' });
    [-14, 0, 14].forEach(function (x) {
      add(s, 'circle', { cx: x, cy: 7, r: 5, class: 'tr-wheel' });
      add(s, 'path', { d: 'M' + x + ' 3 V11 M' + (x - 4) + ' 7 H' + (x + 4), class: 'tr-spoke' });
    });
    add(s, 'rect', { x: -15, y: 7.5, width: 30, height: 2, rx: 1, class: 'tr-rod' });       // coupling rod
    return s;
  }
  // each wagon is a flatcar carrying a section of pipe: together they make
  // the data pipeline (Tracking → BigQuery → dbt → Dashboard)
  function wagonSVG(text) {
    var s = el('svg', { width: 60, height: 40, viewBox: '-30 -26 60 40', 'aria-hidden': 'true' });
    add(s, 'rect', { x: -26, y: -14, width: 52, height: 14, rx: 7, class: 'tr-yellow' });     // pipe
    add(s, 'rect', { x: -26, y: -12, width: 52, height: 3, rx: 1.5, class: 'tr-pipe-shine' });
    add(s, 'rect', { x: -29, y: -16, width: 5, height: 18, rx: 1.5, class: 'tr-lilac' });     // flanges
    add(s, 'rect', { x: 24, y: -16, width: 5, height: 18, rx: 1.5, class: 'tr-lilac' });
    add(s, 'rect', { x: -27, y: 1, width: 54, height: 4, rx: 1, class: 'tr-lilac' });         // flatcar
    [-16, 16].forEach(function (x) {
      add(s, 'circle', { cx: x, cy: 7, r: 4.5, class: 'tr-wheel' });
      add(s, 'path', { d: 'M' + x + ' 3.5 V10.5 M' + (x - 3.5) + ' 7 H' + (x + 3.5), class: 'tr-spoke' });
    });
    var t = add(s, 'text', { x: 0, y: -4, 'text-anchor': 'middle', class: 'tr-label' });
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

  // the rail's centre line at height y: a gentle, regular wave in the left
  // margin, the same shape whatever the screen width
  function waveX(g, y) { return g.cx + g.amp * Math.sin(2 * Math.PI * (y - g.y0) / g.wave); }

  function buildPath(secs) {
    var W = document.documentElement.clientWidth;
    contentBox = measureContent();
    zigzag = contentBox.left >= MIN_MARGIN;
    var g = {
      cx: zigzag ? Math.min(contentBox.left / 2, 90) : LANE_X,
      amp: zigzag ? 12 : 9,
      wave: Math.max(600, Math.min(800, window.innerHeight * 0.9))
    };

    // start where the train's last wagon sits when the page is at the top,
    // so no bare rail sticks out above a train that cannot go there
    var startY = Math.max(secs[0].top + 110,
      window.innerHeight * 0.6 - CAR_GAP * (cars.length - 1) - 12);
    g.y0 = startY;
    var last = secs[secs.length - 1];
    var endY = last.bottom - 60;                       // the line ends at Contact
    var line = [];
    for (var y = startY; y < endY; y += 8) line.push({ x: waveX(g, y), y: y });
    line.push({ x: waveX(g, endY), y: endY });
    var d = line.map(function (q, i) { return (i ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); }).join(' ');
    var pts = secs.map(function (s) {
      var py = Math.max(startY, s.top + 40);
      return { x: waveX(g, py), y: py, section: s };
    });
    return { d: d, line: line, pts: pts, endY: endY, g: g };
  }

  // a polyline shifted sideways by `off` px along the rail's normal
  function offsetLine(line, off) {
    return line.map(function (q, i) {
      var a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      var dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1;
      return (i ? 'L' : 'M') + (q.x - dy / n * off).toFixed(1) + ' ' + (q.y + dx / n * off).toFixed(1);
    }).join(' ');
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
    var gauge = zigzag ? 7 : 6;                        // half the distance between the rails

    svg = el('svg', { class: 'rail', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, focusable: 'false' });
    path = add(svg, 'path', { d: built.d, class: 'rail-centre' });

    // ties, square to the curve, every 20 px (like the 3D-printed track)
    var len0 = path.getTotalLength(), ties = add(svg, 'g', { class: 'rail-ties' });
    for (var l = 4; l < len0; l += 20) {
      var a = path.getPointAtLength(Math.max(0, l - 2)), b = path.getPointAtLength(Math.min(len0, l + 2));
      var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      var c = path.getPointAtLength(l), half = gauge + 7;
      add(ties, 'rect', { x: -2.5, y: -half, width: 4, height: half * 2, rx: 1,
        transform: 'translate(' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')' });
    }
    add(svg, 'path', { d: offsetLine(built.line, -gauge), class: 'rail-steel' });
    add(svg, 'path', { d: offsetLine(built.line, gauge), class: 'rail-steel' });
    built.pts.forEach(function (p) { add(svg, 'circle', { cx: waveX(built.g, p.y + 30), cy: p.y + 30, r: 6, class: 'rail-stop' }); });
    var endX = waveX(built.g, built.endY);
    add(svg, 'rect', { x: endX - gauge - 6, y: built.endY - 3, width: gauge * 2 + 12, height: 7, rx: 2, class: 'rail-buffer' });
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
    node.style.left = (x + 26) + 'px';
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
