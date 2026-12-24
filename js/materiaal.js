/*
 * Materiaal (voorbereiding): eigen tekeningen en twee interactieve onderdelen.
 *  - <div class="tk" data-mat="naam"></div> krijgt de tekening `naam` (SVG, zelf getekend).
 *  - <section id="ankerlab"> : diepte en lengte van de ankerlijn → hoek met de bodem → grijpt of krabt.
 *  - <section id="onderdelen"> : jouw boot of surfset met genummerde onderdelen (verkennen en oefenen).
 * Zelfde helpers en kleuren als js/basis.js. De zelftest komt uit basis.js (laad die ook).
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const K = {
    kracht: '#d62828', drijf: '#1554a8', moment: '#7b3fbf', fg: '#1d2747', muted: '#5b6785',
    water: '#bfe3f5', waterd: '#8fcbe8', bodem: '#e9d9b4', bodemd: '#c9b27f', hout: '#b88a5a',
    alu: '#7d8799', zeil: '#f4f6fb', staand: '#1554a8', lopend: '#f08a24', teal: '#00848e',
    tealL: '#d6f1f3', paars: '#6c2888', groen: '#2e9e4f', oranje: '#f08a24', rood: '#d62828',
    gen: '#f7d64a', geel: '#c9a400',
  };
  const RAD = Math.PI / 180;
  let uid = 0;

  /* ---------- Helpers (zoals basis.js) ---------- */
  function el(tag, a, p) {
    const e = document.createElementNS(NS, tag);
    for (const k in a) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  }
  function svg(host, w, h, label) {
    return el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label }, host);
  }
  function lijn(p, x1, y1, x2, y2, kleur = K.muted, dik = 2, dash = null) {
    const a = { x1, y1, x2, y2, stroke: kleur, 'stroke-width': dik, 'stroke-linecap': 'round' };
    if (dash) a['stroke-dasharray'] = dash;
    return el('line', a, p);
  }
  function pad(p, d, a = {}) {
    return el('path', Object.assign({ d, fill: 'none', stroke: K.fg, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, a), p);
  }
  function veel(p, pts, a = {}) {
    return el('polygon', Object.assign({ points: pts.map((q) => q.join(',')).join(' '), fill: K.zeil, stroke: K.fg, 'stroke-width': 2, 'stroke-linejoin': 'round' }, a), p);
  }
  function tekst(p, x, y, str, o = {}) {
    const t = el('text', {
      x, y, 'text-anchor': o.a || 'middle', 'font-size': o.s || 15, 'font-weight': o.w || 600,
      fill: o.k || K.fg, 'font-family': 'Poppins, system-ui, sans-serif',
      'paint-order': 'stroke', stroke: '#fff', 'stroke-width': 4, 'stroke-linejoin': 'round',
    }, p);
    t.textContent = str;
    return t;
  }
  function titel(p, x, y, str) { return tekst(p, x, y, str, { s: 15, w: 700, k: K.muted }); }
  function punt(p, x, y, kleur = K.fg, r = 5) { return el('circle', { cx: x, cy: y, r, fill: kleur, stroke: '#fff', 'stroke-width': 2 }, p); }
  // Label met een dun lijntje naar het punt (x, y).
  function wijs(p, x, y, tx, ty, str, o = {}) {
    lijn(p, x, y, tx, ty, o.lk || '#9aa6bb', 1.3);
    el('circle', { cx: x, cy: y, r: 2.6, fill: o.lk || '#9aa6bb' }, p);
    const dy = ty > y + 2 ? 12 : (ty < y - 2 ? -4 : 5);
    return tekst(p, tx + (o.dx || 0) + (o.a === 'end' ? -4 : o.a === 'middle' ? 0 : 4), ty + (o.dy != null ? o.dy : dy), str, { a: o.a || 'start', s: o.s || 14, k: o.k || K.fg });
  }
  function maat(p, x1, y1, x2, y2, kleur = K.moment, label, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L * 7, ny = (x2 - x1) / L * 7;
    lijn(p, x1, y1, x2, y2, kleur, 2.5);
    lijn(p, x1 - nx, y1 - ny, x1 + nx, y1 + ny, kleur, 2.5);
    lijn(p, x2 - nx, y2 - ny, x2 + nx, y2 + ny, kleur, 2.5);
    if (label) tekst(p, (x1 + x2) / 2 + (o.dx || 0), (y1 + y2) / 2 + (o.dy || 0), label, { k: kleur, s: o.s || 14 });
  }
  function water(p, x, y, w, h) { return el('rect', { x, y, width: w, height: h, fill: K.water, opacity: 0.75 }, p); }
  // Punt op een kwadratische curve (P0, C, P2) bij t.
  function qb(P0, C, P2, t) {
    const u = 1 - t;
    return [u * u * P0[0] + 2 * u * t * C[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * C[1] + t * t * P2[1]];
  }
  const op = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];

  const T = {};

  /* =========================================================
   * Hoofdstuk 1 · Rompen
   * ========================================================= */
  T.spanten = (host) => {
    const s = svg(host, 720, 250, 'Vier rompvormen in dwarsdoorsnede: knikspant, rondspant, S-spant en een catamaran');
    const WL = 120;
    [90, 270, 450, 630].forEach((cx, i) => {
      water(s, cx - 86, WL, 172, 92);
      lijn(s, cx - 86, WL, cx + 86, WL, K.waterd, 2);
      const romp = { fill: '#fff', 'fill-opacity': 0.92, stroke: K.fg, 'stroke-width': 2.5 };
      if (i === 0) {
        veel(s, [[cx - 68, 72], [cx - 60, 130], [cx, 146], [cx + 60, 130], [cx + 68, 72]], romp);
        el('rect', { x: cx - 5, y: 146, width: 10, height: 52, fill: K.muted, rx: 2 }, s);
        tekst(s, cx + 12, 194, 'kiel', { a: 'start', s: 13, k: K.muted });
      } else if (i === 1) {
        pad(s, `M${cx - 68},72 C${cx - 70},150 ${cx + 70},150 ${cx + 68},72 Z`, romp);
        el('rect', { x: cx - 4, y: 128, width: 8, height: 70, fill: K.muted, rx: 2 }, s);
        tekst(s, cx + 14, 194, 'zwaard', { a: 'start', s: 13, k: K.muted });
      } else if (i === 2) {
        pad(s, `M${cx - 68},72 C${cx - 66},118 ${cx - 14},112 ${cx - 8},150 L${cx - 7},194 Q${cx},204 ${cx + 7},194 L${cx + 8},150 C${cx + 14},112 ${cx + 66},118 ${cx + 68},72 Z`, romp);
      } else {
        [cx - 55, cx + 55].forEach((hx) => pad(s, `M${hx - 15},96 C${hx - 16},152 ${hx + 16},152 ${hx + 15},96 Z`, romp));
        lijn(s, cx - 55, 94, cx + 55, 94, K.fg, 5);
        tekst(s, cx, 84, 'trampoline', { s: 12, k: K.muted });
        tekst(s, cx, WL + 22, 'waterlijn', { s: 12, k: K.drijf });
      }
      lijn(s, cx - 68, 72, cx + 68, 72, K.fg, i === 3 ? 0 : 2.5);
      titel(s, cx, 30, ['Knikspant', 'Rondspant', 'S-spant', 'Meerromp'][i]);
      tekst(s, cx, 238, ['hoek in de romp', 'ronde romp', 'kiel loopt vloeiend over', 'twee rompen'][i], { s: 13, k: K.muted });
    });
  };

  T.roer = (host) => {
    const s = svg(host, 720, 240, 'Een aangehangen en een doorgestoken roer van opzij, met de arm tot het draaipunt van de boot');
    [0, 360].forEach((ox, i) => {
      water(s, ox + 8, 104, 344, 96);
      pad(s, `M${ox + 46},88 L${ox + 330},84 Q${ox + 328},110 ${ox + 300},122 L${ox + 50},124 Z`, { fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 });
      const dp = [ox + 205, 104];
      let rx;
      if (i === 0) {
        veel(s, [[ox + 26, 94], [ox + 42, 94], [ox + 44, 178], [ox + 28, 174]], { fill: K.tealL, stroke: K.teal });
        lijn(s, ox + 36, 88, ox + 108, 80, K.hout, 5);
        rx = ox + 35;
        titel(s, ox + 180, 28, 'Aangehangen roer');
        tekst(s, ox + 50, 60, 'hangt aan de spiegel', { a: 'start', s: 13, k: K.muted });
      } else {
        lijn(s, ox + 92, 84, ox + 92, 124, K.teal, 3, '5 4');
        veel(s, [[ox + 83, 124], [ox + 101, 124], [ox + 103, 180], [ox + 85, 176]], { fill: K.tealL, stroke: K.teal });
        lijn(s, ox + 92, 82, ox + 160, 76, K.hout, 5);
        rx = ox + 93;
        titel(s, ox + 180, 28, 'Doorgestoken roer');
        tekst(s, ox + 104, 60, 'steekt door de romp', { a: 'start', s: 13, k: K.muted });
      }
      punt(s, dp[0], dp[1], K.moment, 6);
      tekst(s, dp[0], dp[1] - 12, 'draaipunt', { s: 13, k: K.moment });
      lijn(s, rx, 190, rx, 168, K.moment, 1.3, '3 3');
      lijn(s, dp[0], 190, dp[0], 112, K.moment, 1.3, '3 3');
      maat(s, rx, 202, dp[0], 202, K.moment, 'arm', { dy: 22 });
    });
  };

  T.drift = (host) => {
    const s = svg(host, 720, 210, 'Driftbeperkende middelen onder water: zwaard, kiel en de rompen van een catamaran');
    const cxs = [120, 360, 600];
    cxs.forEach((cx, i) => {
      water(s, cx - 110, 90, 220, 110);
      lijn(s, cx - 110, 90, cx + 110, 90, K.waterd, 2);
      const romp = { fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 };
      if (i === 0) {
        pad(s, `M${cx - 95},78 L${cx + 95},74 Q${cx + 92},96 ${cx + 66},104 L${cx - 92},106 Z`, romp);
        veel(s, [[cx + 4, 104], [cx + 20, 104], [cx + 22, 172], [cx + 6, 172]], { fill: K.tealL, stroke: K.teal });
        veel(s, [[cx - 104, 84], [cx - 92, 84], [cx - 90, 150], [cx - 102, 146]], { fill: K.tealL, stroke: K.teal });
        tekst(s, cx + 28, 160, 'zwaard', { a: 'start', s: 13 });
        tekst(s, cx - 86, 140, 'roerblad', { a: 'start', s: 13 });
        titel(s, cx, 26, 'Zwaardboot');
      } else if (i === 1) {
        pad(s, `M${cx - 95},74 Q${cx},84 ${cx + 98},70 L${cx + 88},94 Q${cx + 20},112 ${cx - 90},110 Z`, romp);
        veel(s, [[cx - 22, 108], [cx + 34, 104], [cx + 26, 168], [cx - 14, 170]], { fill: K.muted, stroke: K.fg });
        veel(s, [[cx - 104, 80], [cx - 92, 80], [cx - 90, 146], [cx - 102, 142]], { fill: K.tealL, stroke: K.teal });
        tekst(s, cx + 34, 160, 'kiel', { a: 'start', s: 13 });
        tekst(s, cx - 86, 140, 'roerblad', { a: 'start', s: 13 });
        titel(s, cx, 26, 'Kielboot');
      } else {
        pad(s, `M${cx - 100},80 L${cx + 90},76 Q${cx + 104},82 ${cx + 98},90 Q${cx + 40},118 ${cx - 90},112 Q${cx - 102},106 ${cx - 100},80 Z`, romp);
        veel(s, [[cx - 108, 86], [cx - 96, 86], [cx - 94, 146], [cx - 106, 142]], { fill: K.tealL, stroke: K.teal });
        tekst(s, cx - 86, 140, 'roerblad', { a: 'start', s: 13 });
        tekst(s, cx + 12, 170, 'diepe, smalle romp', { s: 13 });
        titel(s, cx, 26, 'Catamaran (Topaz 16)');
      }
    });
  };

  /* =========================================================
   * Hoofdstuk 2 · Tuigage
   * ========================================================= */
  T.masten = (host) => {
    const s = svg(host, 600, 280, 'Drie masttypen: insteekmast, opzetmast en valkmast');
    const mast = (x1, y1, x2, y2) => lijn(s, x1, y1, x2, y2, K.alu, 8);
    // Insteekmast
    lijn(s, 40, 200, 160, 200, K.fg, 4);
    el('rect', { x: 92, y: 200, width: 16, height: 44, fill: '#e3e8f0', stroke: K.fg, 'stroke-width': 1.5 }, s);
    mast(100, 240, 100, 36);
    el('rect', { x: 90, y: 190, width: 20, height: 8, rx: 2, fill: K.teal }, s);
    titel(s, 100, 22, 'Insteekmast');
    tekst(s, 100, 266, 'zonder want', { s: 13, k: K.muted });
    // Opzetmast
    lijn(s, 230, 200, 370, 200, K.fg, 4);
    lijn(s, 300, 64, 238, 200, K.staand, 2, '6 4');
    lijn(s, 300, 64, 362, 200, K.staand, 2, '6 4');
    mast(300, 194, 300, 36);
    el('circle', { cx: 300, cy: 196, r: 6, fill: K.teal }, s);
    titel(s, 300, 22, 'Opzetmast');
    tekst(s, 300, 266, 'want houdt hem op', { s: 13, k: K.muted });
    // Valkmast
    lijn(s, 440, 200, 560, 200, K.fg, 4);
    el('rect', { x: 486, y: 146, width: 28, height: 54, fill: '#e3e8f0', stroke: K.fg, 'stroke-width': 1.5 }, s);
    mast(500, 196, 500, 36);
    el('circle', { cx: 500, cy: 158, r: 4.5, fill: K.fg }, s);
    wijs(s, 500, 158, 470, 150, 'mastbout', { s: 12, a: 'end' });
    wijs(s, 486, 186, 470, 184, 'mastkoker', { s: 12, a: 'end' });
    pad(s, 'M506,60 Q538,70 550,104', { stroke: K.moment, 'stroke-width': 3 });
    el('polygon', { points: '554,112 556,96 542,102', fill: K.moment }, s);
    tekst(s, 548, 134, 'strijken', { a: 'middle', s: 12, k: K.moment });
    titel(s, 500, 22, 'Valkmast');
    tekst(s, 500, 266, 'scharniert in de koker', { s: 13, k: K.muted });
  };

  T.want = (host) => {
    const s = svg(host, 580, 440, 'Een zeilboot van opzij met het staand want in blauw en het lopend want in oranje');
    water(s, 0, 348, 580, 92);
    pad(s, 'M90,330 L470,322 Q466,350 440,360 L96,362 Z', { fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 });
    el('rect', { x: 300, y: 360, width: 16, height: 60, fill: K.muted, rx: 2 }, s);
    veel(s, [[82, 336], [96, 336], [98, 400], [84, 396]], { fill: K.tealL, stroke: K.teal });
    lijn(s, 300, 326, 300, 40, K.alu, 6);
    pad(s, 'M300,48 Q230,150 126,284 L300,288 Z', { fill: K.zeil });
    lijn(s, 300, 290, 120, 286, K.alu, 5);
    const F = (t) => op([300, 92], [462, 322], t);
    veel(s, [F(0.12), F(0.92), [352, 300]]);
    // staand want
    lijn(s, 300, 92, 462, 322, K.staand, 3.5);
    lijn(s, 300, 96, 280, 326, K.staand, 3.5);
    // lopend want
    lijn(s, 306, 50, 306, 316, K.lopend, 2.5);
    lijn(s, 140, 287, 150, 328, K.lopend, 2.5);
    el('circle', { cx: 141, cy: 292, r: 4, fill: '#fff', stroke: K.lopend, 'stroke-width': 2 }, s);
    el('circle', { cx: 149, cy: 324, r: 4, fill: '#fff', stroke: K.lopend, 'stroke-width': 2 }, s);
    lijn(s, 352, 300, 332, 323, K.lopend, 2.5);
    lijn(s, 262, 289, 298, 320, K.lopend, 2.5);
    // labels
    const n = 17;
    wijs(s, 400, 234, 420, 214, 'voorstag', { k: K.staand, s: n });
    wijs(s, 290, 190, 256, 206, 'want', { a: 'end', k: K.staand, s: n, dy: 6 });
    wijs(s, 306, 138, 352, 128, 'val (grootval)', { k: K.lopend, s: n, dy: 6 });
    wijs(s, 146, 311, 134, 311, 'grootschoot', { a: 'end', k: K.lopend, s: n, dy: 6 });
    wijs(s, 342, 312, 352, 382, 'fokkeschoot', { a: 'middle', k: K.lopend, s: n, dy: 18, dx: 38 });
    wijs(s, 271, 297, 254, 262, 'neerhouder', { a: 'end', k: K.lopend, s: n, dy: 0, dx: 8 });
    // legenda
    lijn(s, 352, 42, 378, 42, K.staand, 4);
    tekst(s, 386, 48, 'staand want', { a: 'start', s: n });
    lijn(s, 352, 68, 378, 68, K.lopend, 4);
    tekst(s, 386, 74, 'lopend want', { a: 'start', s: n });
    s.setAttribute('viewBox', '13 24 500 400');
  };

  T.zeil = (host) => {
    const s = svg(host, 710, 350, 'De hoeken en lijken van een driehoekig grootzeil en van een gaffelzeil');
    // Driehoekig grootzeil
    const Tp = [110, 30], H = [110, 290], S = [280, 290], C = [230, 130];
    lijn(s, 110, 300, 110, 20, K.alu, 6);
    pad(s, `M${Tp} Q${C} ${S} L${H} Z`, { fill: K.zeil, 'stroke-width': 2.5 });
    lijn(s, 104, 292, 290, 292, K.alu, 5);
    [0.25, 0.5, 0.75].forEach((t) => { const q = qb(Tp, C, S, t); lijn(s, q[0], q[1], q[0] - 46, q[1] + 4, K.muted, 3); });
    const q2 = qb(Tp, C, S, 0.5);
    wijs(s, q2[0] - 24, q2[1] + 2, 196, 196, 'zeillat', { a: 'end', s: 14 });
    tekst(s, 100, 36, 'tophoek', { a: 'end', s: 14 });
    tekst(s, 100, 300, 'halshoek', { a: 'end', s: 14 });
    tekst(s, 286, 312, 'schoothoek', { a: 'middle', s: 14 });
    tekst(s, 102, 170, 'voorlijk', { a: 'end', s: 14, k: K.teal });
    tekst(s, 236, 150, 'achterlijk', { a: 'start', s: 14, k: K.teal });
    tekst(s, 190, 280, 'onderlijk', { s: 14, k: K.teal });
    titel(s, 170, 340, 'Driehoekig grootzeil (toptuig)');
    // Gaffelzeil (64 naar rechts, zodat er een lege strook tussen de zeilen zit)
    const gz = el('g', { transform: 'translate(64 0)' }, s);
    lijn(gz, 380, 300, 380, 40, K.alu, 6);
    pad(gz, 'M380,120 L560,40 Q588,170 600,290 L380,290 Z', { fill: K.zeil, 'stroke-width': 2.5 });
    lijn(gz, 374, 124, 566, 36, K.hout, 5);
    lijn(gz, 374, 292, 610, 292, K.hout, 5);
    tekst(gz, 372, 118, 'klauwhoek', { a: 'end', s: 14 });
    tekst(gz, 560, 26, 'nokhoek', { a: 'middle', s: 14 });
    tekst(gz, 384, 314, 'halshoek', { a: 'start', s: 14 });
    tekst(gz, 596, 312, 'schoothoek', { a: 'middle', s: 14 });
    tekst(gz, 462, 68, 'gaffel', { a: 'end', s: 14, k: K.hout });
    tekst(gz, 490, 280, 'giek', { s: 14, k: K.hout });
    titel(gz, 490, 340, 'Gaffelzeil (Valk)');
  };

  T.voorzeilen = (host) => {
    const s = svg(host, 720, 240, 'Vier voorzeilen: fok, genua, spinnaker en gennaker');
    const kl = { fok: '#d6f1f3', gen: '#fbe9a6', spi: '#fdd9b5' };
    [90, 270, 450, 630].forEach((cx, i) => {
      water(s, cx - 88, 196, 176, 26);
      pad(s, `M${cx - 62},188 L${cx + 55},184 Q${cx + 52},196 ${cx + 44},200 L${cx - 60},202 Z`, { fill: '#fff', stroke: K.fg, 'stroke-width': 2 });
      lijn(s, cx - 5, 188, cx - 5, 40, K.alu, 4);
      veel(s, [[cx - 5, 46], [cx - 5, 168], [cx - 58, 168]], { fill: '#eef1f6', stroke: '#9aa6bb', 'stroke-width': 1.5 });
      lijn(s, cx - 5, 168, cx - 62, 168, '#9aa6bb', 3);
      if (i < 2) lijn(s, cx - 5, 60, cx + 52, 186, K.staand, 1.5);
      if (i === 0) veel(s, [[cx - 1, 70], [cx + 47, 178], [cx + 14, 176]], { fill: kl.fok, stroke: K.teal });
      if (i === 1) veel(s, [[cx - 1, 64], [cx + 47, 178], [cx - 36, 178]], { fill: kl.fok, stroke: K.teal, 'fill-opacity': 0.85 });
      if (i === 2) {
        pad(s, `M${cx},50 Q${cx + 98},72 ${cx + 62},142 Q${cx + 42},176 ${cx + 10},168 Q${cx + 30},110 ${cx},50 Z`, { fill: kl.spi, stroke: K.oranje });
        lijn(s, cx - 5, 140, cx + 62, 140, K.alu, 3.5);
        tekst(s, cx + 40, 130, 'boom', { s: 13, k: K.muted });
      }
      if (i === 3) {
        lijn(s, cx + 50, 186, cx + 82, 183, K.alu, 3);
        pad(s, `M${cx - 2},54 Q${cx + 76},94 ${cx + 82},183 Q${cx + 30},176 ${cx - 22},164 Q${cx + 12},110 ${cx - 2},54 Z`, { fill: kl.gen, stroke: K.geel });
      }
      titel(s, cx, 22, ['Fok', 'Genua', 'Spinnaker', 'Gennaker'][i]);
      tekst(s, cx, 236, ['blijft voor de mast', 'reikt tot achter de mast', 'symmetrisch, met boom', 'asymmetrisch, aan de neus'][i], { s: 12, k: K.muted });
    });
  };

  T.tuigen = (host) => {
    const s = svg(host, 720, 270, 'Vijf tuigvormen, boeg rechts: gaffeltuig, spriettuig en torentuig verschillen in de vorm van het grootzeil; cattuig heeft één zeil, sloeptuig een grootzeil en een fok');
    // Zijaanzicht, boeg rechts: het grootzeil zit altijd achter (links van) de mast.
    const romp = (cx) => {
      water(s, cx - 66, 204, 132, 22);
      pad(s, `M${cx - 58},196 L${cx + 56},192 Q${cx + 54},202 ${cx + 46},206 L${cx - 56},208 Z`, { fill: '#fff', stroke: K.fg, 'stroke-width': 2 });
    };
    const zeil = { fill: K.zeil, stroke: K.fg, 'stroke-width': 2 };
    const kop = (cx, naam, sub) => { titel(s, cx, 246, naam); tekst(s, cx, 264, sub, { s: 12, k: K.muted }); };
    // 1 gaffel: het bovenlijk hangt aan een schuine gaffel
    let cx = 72, m = cx + 12; romp(cx);
    lijn(s, m, 194, m, 50, K.alu, 4);
    veel(s, [[m, 102], [cx - 34, 44], [cx - 46, 178], [m, 180]], zeil);
    lijn(s, m + 2, 104, cx - 38, 40, K.hout, 4);
    lijn(s, m, 182, cx - 50, 180, K.hout, 3);
    kop(cx, 'Gaffeltuig', 'schuine gaffel');
    // 2 spriet: een stok van de mast naar de bovenhoek
    cx = 216; m = cx + 22; romp(cx);
    lijn(s, m, 194, m, 52, K.hout, 4);
    veel(s, [[m, 62], [cx - 36, 44], [cx - 42, 176], [m, 176]], zeil);
    lijn(s, m, 146, cx - 38, 42, K.hout, 3);
    lijn(s, m, 178, cx - 46, 178, K.hout, 3);
    kop(cx, 'Spriettuig', 'spriet door het zeil');
    // 3 toren: hoog driehoekig zeil
    cx = 360; m = cx + 12; romp(cx);
    lijn(s, m, 194, m, 28, K.alu, 4);
    pad(s, `M${m},32 Q${cx - 34},100 ${cx - 48},178 L${m},180 Z`, zeil);
    lijn(s, m, 182, cx - 52, 180, K.alu, 3);
    kop(cx, 'Torentuig', 'driehoekig');
    // 4 cat: één zeil, mast ver naar voren
    cx = 504; m = cx + 34; romp(cx);
    lijn(s, m, 194, m, 34, K.alu, 4);
    pad(s, `M${m},38 Q${cx - 10},104 ${cx - 40},178 L${m},180 Z`, zeil);
    lijn(s, m, 182, cx - 44, 180, K.alu, 3);
    kop(cx, 'Cattuig', 'één zeil');
    // 5 sloep: grootzeil en fok
    cx = 648; m = cx; romp(cx);
    lijn(s, m, 194, m, 34, K.alu, 4);
    pad(s, `M${m},38 Q${cx - 30},104 ${cx - 52},178 L${m},180 Z`, zeil);
    lijn(s, m, 182, cx - 56, 180, K.alu, 3);
    lijn(s, m, 54, cx + 52, 192, K.staand, 1.5);
    veel(s, [[cx + 5, 66], [cx + 48, 184], [cx + 12, 182]], { fill: K.tealL, stroke: K.teal, 'stroke-width': 2 });
    kop(cx, 'Sloeptuig', 'grootzeil en fok');
  };

  /* =========================================================
   * Hoofdstuk 3 · Lijnen
   * ========================================================= */
  T.lijnbouw = (host) => {
    const s = svg(host, 660, 210, 'Een geslagen lijn met drie strengen en een gevlochten lijn met mantel en kern');
    const id = 'lb' + (++uid);
    const defs = el('defs', {}, s);
    const cp = el('clipPath', { id: id + 'a' }, defs);
    el('rect', { x: 30, y: 70, width: 240, height: 44, rx: 22 }, cp);
    const g1 = el('g', { 'clip-path': `url(#${id}a)` }, s);
    el('rect', { x: 30, y: 70, width: 240, height: 44, fill: '#f3e3c3' }, g1);
    const kl = ['#d9b47a', '#c99a55', '#e8cc99'];
    for (let i = 0, x = 10; x < 300; i++, x += 15) {
      pad(g1, `M${x},116 Q${x + 12},92 ${x + 26},68`, { stroke: kl[i % 3], 'stroke-width': 14, 'stroke-linecap': 'butt' });
    }
    el('rect', { x: 30, y: 70, width: 240, height: 44, rx: 22, fill: 'none', stroke: K.fg, 'stroke-width': 2 }, s);
    pad(s, 'M268,84 Q290,70 308,56', { stroke: kl[0], 'stroke-width': 12 });
    pad(s, 'M270,92 Q296,92 316,94', { stroke: kl[1], 'stroke-width': 12 });
    pad(s, 'M268,102 Q290,116 306,132', { stroke: kl[2], 'stroke-width': 12 });
    titel(s, 150, 34, 'Geslagen');
    tekst(s, 150, 150, 'drie strengen om elkaar gedraaid', { s: 13, k: K.muted });
    tekst(s, 296, 40, 'streng', { a: 'end', s: 13 });
    // gevlochten
    const cp2 = el('clipPath', { id: id + 'b' }, defs);
    el('rect', { x: 370, y: 70, width: 170, height: 44, rx: 6 }, cp2);
    const g2 = el('g', { 'clip-path': `url(#${id}b)` }, s);
    el('rect', { x: 360, y: 70, width: 190, height: 44, fill: '#2f80ed' }, g2);
    for (let x = 330; x < 560; x += 12) {
      lijn(g2, x, 114, x + 30, 70, '#9cc3f7', 4);
      lijn(g2, x, 70, x + 30, 114, '#1d5fbf', 4);
    }
    el('rect', { x: 370, y: 70, width: 170, height: 44, rx: 6, fill: 'none', stroke: K.fg, 'stroke-width': 2 }, s);
    el('rect', { x: 540, y: 80, width: 86, height: 24, rx: 4, fill: '#f6f0d8', stroke: K.fg, 'stroke-width': 1.5 }, s);
    for (let y = 84; y < 104; y += 4) lijn(s, 542, y, 624, y, '#d8c991', 1.4);
    titel(s, 495, 34, 'Gevlochten');
    wijs(s, 470, 112, 450, 150, 'mantel', { a: 'end', s: 13 });
    wijs(s, 600, 104, 614, 150, 'kern', { a: 'start', s: 13 });
    tekst(s, 495, 190, 'kern draagt, mantel beschermt', { s: 13, k: K.muted });
  };

  /* =========================================================
   * Hoofdstuk 4 · Ankers
   * ========================================================= */
  const IJZER = { fill: '#8b94a6', stroke: K.fg, 'stroke-width': 2, 'stroke-linejoin': 'round' };
  const ankerTeken = {
    stok(g, sc = 1) {
      // Hollands stokanker, rechtop. Schacht van (110,40) naar (110,166).
      el('circle', { cx: 110, cy: 28, r: 11, fill: 'none', stroke: K.fg, 'stroke-width': 4 }, g);
      el('rect', { x: 106, y: 38, width: 8, height: 130, rx: 3, ...IJZER }, g);
      el('rect', { x: 56, y: 54, width: 108, height: 8, rx: 4, fill: K.hout, stroke: K.fg, 'stroke-width': 2 }, g);
      el('circle', { cx: 56, cy: 58, r: 6, ...IJZER }, g); el('circle', { cx: 164, cy: 58, r: 6, ...IJZER }, g);
      pad(g, 'M110,166 Q70,172 60,124', { stroke: K.fg, 'stroke-width': 9 });
      pad(g, 'M110,166 Q70,172 60,124', { stroke: '#8b94a6', 'stroke-width': 5 });
      pad(g, 'M110,166 Q150,172 160,124', { stroke: K.fg, 'stroke-width': 9 });
      pad(g, 'M110,166 Q150,172 160,124', { stroke: '#8b94a6', 'stroke-width': 5 });
      veel(g, [[46, 116], [62, 108], [76, 130], [62, 144]], IJZER);
      veel(g, [[174, 116], [158, 108], [144, 130], [158, 144]], IJZER);
      veel(g, [[56, 112], [54, 100], [62, 108]], IJZER);
      veel(g, [[164, 112], [166, 100], [158, 108]], IJZER);
    },
    dreg(g) {
      el('circle', { cx: 110, cy: 28, r: 10, fill: 'none', stroke: K.fg, 'stroke-width': 4 }, g);
      el('rect', { x: 106, y: 36, width: 8, height: 124, rx: 3, ...IJZER }, g);
      const arm = (d) => { pad(g, d, { stroke: K.fg, 'stroke-width': 8 }); pad(g, d, { stroke: '#8b94a6', 'stroke-width': 4 }); };
      arm('M110,158 Q74,170 62,126'); arm('M110,158 Q146,170 158,126');
      arm('M110,160 Q92,178 86,150'); arm('M110,160 Q128,178 134,150');
      [[62, 126], [158, 126], [86, 150], [134, 150]].forEach(([x, y]) => veel(g, [[x - 4, y + 4], [x, y - 10], [x + 4, y + 4]], IJZER));
    },
    klapdreg(g) {
      el('circle', { cx: 110, cy: 28, r: 10, fill: 'none', stroke: K.fg, 'stroke-width': 4 }, g);
      el('rect', { x: 106, y: 36, width: 8, height: 130, rx: 3, ...IJZER }, g);
      el('rect', { x: 100, y: 128, width: 20, height: 12, rx: 3, fill: K.teal, stroke: K.fg, 'stroke-width': 1.5 }, g);
      const arm = (x2, y2) => lijn(g, 110, 164, x2, y2, K.fg, 6);
      arm(58, 116); arm(162, 116); arm(84, 128); arm(136, 128);
      veel(g, [[46, 112], [60, 100], [70, 120], [58, 128]], IJZER);
      veel(g, [[174, 112], [160, 100], [150, 120], [162, 128]], IJZER);
      veel(g, [[74, 122], [84, 112], [92, 130], [82, 136]], IJZER);
      veel(g, [[146, 122], [136, 112], [128, 130], [138, 136]], IJZER);
      el('circle', { cx: 110, cy: 164, r: 6, ...IJZER }, g);
    },
    danforth(g) {
      el('circle', { cx: 110, cy: 26, r: 9, fill: 'none', stroke: K.fg, 'stroke-width': 4 }, g);
      el('rect', { x: 106, y: 33, width: 8, height: 140, rx: 3, ...IJZER }, g);
      veel(g, [[100, 168], [56, 168], [94, 76]], { ...IJZER, fill: '#a3abbb' });
      veel(g, [[120, 168], [164, 168], [126, 76]], { ...IJZER, fill: '#a3abbb' });
      el('rect', { x: 40, y: 168, width: 140, height: 8, rx: 4, ...IJZER }, g);
    },
    ploeg(g) {
      el('circle', { cx: 36, cy: 54, r: 9, fill: 'none', stroke: K.fg, 'stroke-width': 4 }, g);
      pad(g, 'M42,60 Q90,70 126,126', { stroke: K.fg, 'stroke-width': 10 });
      pad(g, 'M42,60 Q90,70 126,126', { stroke: '#8b94a6', 'stroke-width': 6 });
      veel(g, [[118, 118], [196, 150], [160, 182], [112, 152]], { ...IJZER, fill: '#a3abbb' });
      lijn(g, 118, 132, 186, 152, K.fg, 1.5);
      el('circle', { cx: 124, cy: 128, r: 5, fill: K.fg }, g);
    },
    pool(g) {
      el('circle', { cx: 110, cy: 26, r: 9, fill: 'none', stroke: K.fg, 'stroke-width': 4 }, g);
      el('rect', { x: 105, y: 33, width: 10, height: 112, rx: 3, ...IJZER }, g);
      el('rect', { x: 88, y: 140, width: 44, height: 26, rx: 5, ...IJZER }, g);
      veel(g, [[96, 146], [70, 82], [82, 76], [106, 138]], { ...IJZER, fill: '#a3abbb' });
      veel(g, [[124, 146], [150, 82], [138, 76], [114, 138]], { ...IJZER, fill: '#a3abbb' });
      veel(g, [[64, 90], [72, 64], [86, 84]], IJZER);
      veel(g, [[156, 90], [148, 64], [134, 84]], IJZER);
    },
  };
  ['stok', 'dreg', 'klapdreg', 'danforth', 'ploeg', 'pool'].forEach((n) => {
    T['a-' + n] = (host) => { const s = svg(host, 220, 200, 'Anker: ' + n); ankerTeken[n](el('g', {}, s)); };
  });

  T.ankerdelen = (host) => {
    const s = svg(host, 420, 230, 'De onderdelen van een stokanker: ring, stok, schacht, kruis, arm, vloei en neut');
    const g = el('g', { transform: 'translate(100,10)' }, s);
    ankerTeken.stok(g);
    const L = (x, y, tx, ty, str, a) => wijs(s, x + 100, y + 10, tx, ty, str, { a, s: 14 });
    L(122, 28, 300, 30, 'ankerring', 'start');
    L(164, 58, 300, 66, 'stok', 'start');
    L(114, 100, 300, 108, 'schacht', 'start');
    L(146, 160, 300, 170, 'arm', 'start');
    L(110, 168, 230, 207, 'kruis', 'start');
    L(50, 130, 57, 170, 'vloei', 'end');
    L(55, 101, 57, 84, 'neut', 'end');
  };

  /* =========================================================
   * Hoofdstuk 5 · Onderhoud
   * ========================================================= */
  T.zeilrol = (host) => {
    const s = svg(host, 620, 200, 'Een zeil los oprollen langs de zeillatten, niet steeds op dezelfde plek vouwen');
    // goed: rol
    el('rect', { x: 40, y: 80, width: 220, height: 46, rx: 23, fill: K.zeil, stroke: K.fg, 'stroke-width': 2 }, s);
    for (let x = 70; x < 250; x += 34) pad(s, `M${x},82 Q${x - 8},103 ${x},124`, { stroke: '#c5ccd9', 'stroke-width': 1.5 });
    lijn(s, 60, 103, 240, 103, K.muted, 3);
    el('ellipse', { cx: 260, cy: 103, rx: 10, ry: 23, fill: '#fff', stroke: K.fg, 'stroke-width': 2 }, s);
    pad(s, 'M260,90 Q252,103 260,116', { stroke: '#c5ccd9' });
    tekst(s, 150, 40, 'Goed', { s: 15, w: 700, k: K.groen });
    tekst(s, 150, 160, 'los oprollen, langs de latten', { s: 13, k: K.muted });
    // fout: gevouwen met kreukels
    const ox = 340;
    veel(s, [[ox + 20, 78], [ox + 240, 78], [ox + 240, 128], [ox + 20, 128]], { fill: K.zeil });
    [[ox + 75, 78, ox + 75, 128], [ox + 130, 78, ox + 130, 128], [ox + 185, 78, ox + 185, 128]].forEach(([a, b, c, d]) => lijn(s, a, b, c, d, K.rood, 2.5));
    pad(s, `M${ox + 40},92 l12,10 l-8,8 l14,6`, { stroke: '#c5ccd9', 'stroke-width': 1.5 });
    pad(s, `M${ox + 150},96 l10,8 l-6,10 l12,4`, { stroke: '#c5ccd9', 'stroke-width': 1.5 });
    tekst(s, ox + 130, 40, 'Liever niet', { s: 15, w: 700, k: K.rood });
    tekst(s, ox + 130, 160, 'steeds op dezelfde plek vouwen:', { s: 13, k: K.muted });
    tekst(s, ox + 130, 178, 'daar breekt het doek', { s: 13, k: K.muted });
  };

  T.opschieten = (host) => {
    const s = svg(host, 620, 200, 'Een lijn opschieten in ronde slagen, en een eindje dat gerafeld, afgebrand of getakeld is');
    // rondjes
    for (let i = 0; i < 7; i++) el('ellipse', { cx: 100 + i * 7, cy: 100, rx: 34, ry: 60, fill: 'none', stroke: i % 2 ? '#1d5fbf' : '#2f80ed', 'stroke-width': 3 }, s);
    pad(s, 'M142,160 Q150,176 170,186', { stroke: '#2f80ed', 'stroke-width': 3 });
    tekst(s, 120, 24, 'Opschieten in rondjes', { s: 14, w: 700, k: K.muted });
    // eindjes
    const y = [70, 118, 166];
    const naam = ['gerafeld', 'afgebrand', 'getakeld'];
    y.forEach((yy, i) => {
      el('rect', { x: 260, y: yy - 9, width: 150, height: 18, rx: 9, fill: '#2f80ed', stroke: K.fg, 'stroke-width': 1.5 }, s);
      if (i === 0) for (let k = -3; k <= 3; k++) lijn(s, 408, yy + k * 2, 432 + Math.abs(k) * 2, yy + k * 6, '#2f80ed', 2);
      if (i === 1) el('rect', { x: 402, y: yy - 9, width: 12, height: 18, rx: 6, fill: '#1b3e78' }, s);
      if (i === 2) for (let k = 0; k < 6; k++) lijn(s, 380 + k * 4, yy - 10, 380 + k * 4, yy + 10, '#f3e3c3', 2.5);
      tekst(s, 446, yy + 5, naam[i], { a: 'start', s: 13, k: i === 0 ? K.rood : K.fg });
    });
    tekst(s, 400, 24, 'Eindjes', { s: 14, w: 700, k: K.muted });
  };

  /* =========================================================
   * Onderdelen van jouw boot of surfset
   * Elke boot: teken(g) tekent hem en geeft per onderdeel de vorm (data-deel); delen = lijst.
   * ========================================================= */
  function deel(g, id) { return el('g', { 'data-deel': id }, g); }

  const BOTEN = {
    surf: {
      naam: 'Surfset', w: 440, h: 527,
      teken(g) {
        water(g, -1000, 425, 2440, 102);
        lijn(g, -1000, 425, 1440, 425, K.waterd, 2);
        // Lesboard met neergeklapt zwaard. De rail loopt door van nose naar tail.
        pad(deel(g, 'zwaard'), 'M217 421 H255 L285 500 Q287 509 269 504 Q237 476 217 421Z', { fill: '#f5f8fc' });
        pad(deel(g, 'vin'), 'M352 421 H387 Q385 452 404 479 Q370 475 352 421Z', { fill: K.tealL });
        pad(g, 'M19 388 Q85 406 155 403 L391 403 Q409 403 418 409 V424 Q398 432 338 432 H155 Q45 431 19 388Z', { fill: '#fff' });
        const rail = deel(g, 'rail');
        pad(rail, 'M25 393 Q75 412 157 411 H417 L417 422 Q406 426 349 427 H149 Q52 422 25 393Z', { fill: K.teal, stroke: K.teal });
        pad(deel(g, 'nose'), 'M19 388 Q45 395 68 397 L77 413 Q40 409 19 388Z', { fill: K.paars });
        pad(deel(g, 'tail'), 'M393 403 Q407 403 418 409 V424 L393 429 L385 413Z', { fill: K.paars });
        lijn(g, 148, 403, 210, 403, K.alu, 5);
        lijn(g, 264, 402, 392, 402, K.oranje, 4);
        const band = deel(g, 'voetband');
        pad(band, 'M271 399 Q287 369 307 399 M346 399 Q365 369 381 399', { 'stroke-width': 7 });
        // Een breed bovenlijk, voorlijk langs de gebogen mast en venster onder de latten.
        pad(g, 'M206 42 L264 34 Q332 107 366 278 Q301 336 189 363 Q150 178 206 42Z', { fill: K.tealL });
        pad(g, 'M206 42 L264 34 Q283 55 297 79 L196 97Z', { fill: K.teal, stroke: 'none' });
        pad(g, 'M193 158 L279 143 L343 271 Q284 309 204 327Z', { fill: '#fff', stroke: K.waterd });
        pad(g, 'M193 158 L245 344 Q224 353 189 363Z M366 278 L332 252 L325 309 Q344 297 366 278Z', { fill: K.paars, stroke: 'none' });
        pad(g, 'M297 79 L312 106 L278 111 L219 93Z', { fill: K.oranje, stroke: 'none' });
        const lat = deel(g, 'zeillat');
        pad(lat, 'M191 98 L297 79 M179 161 L328 139 M176 222 L349 201 M182 298 L360 275', { stroke: K.teal, 'stroke-width': 5 });
        const mast = deel(g, 'mast');
        pad(mast, 'M180 391 Q139 173 206 42', { 'stroke-width': 7 });
        pad(mast, 'M180 381 L175 352', { stroke: K.alu, 'stroke-width': 9 });
        pad(deel(g, 'voorlijk'), 'M188 363 Q149 175 209 43', { stroke: K.paars, 'stroke-width': 8 });
        pad(deel(g, 'bovenlijk'), 'M206 42 L264 34', { 'stroke-width': 4 });
        pad(deel(g, 'achterlijk'), 'M264 34 Q332 107 366 278', { 'stroke-width': 4 });
        pad(deel(g, 'onderlijk'), 'M366 278 Q301 336 189 363', { 'stroke-width': 4 });
        // De schoothoek en de lijn naar het achterstuk van de giek.
        const giek = deel(g, 'giek');
        pad(giek, 'M164 259 Q285 248 394 276 L394 286 Q279 278 164 259', { stroke: K.alu, 'stroke-width': 5 });
        pad(giek, 'M164 259 Q279 278 394 286', { 'stroke-width': 7 });
        punt(giek, 164, 259, K.fg, 7);
        const uit = deel(g, 'uithaal');
        punt(uit, 362, 277, K.alu, 5);
        pad(uit, 'M362 277 L394 280 L362 274 M394 280 Q398 294 407 295', { stroke: K.oranje, 'stroke-width': 3 });
        const koord = deel(g, 'trapezekoorden');
        pad(koord, 'M237 270 C241 322 278 324 286 277', { 'stroke-width': 5 });
        pad(koord, 'M244 295 Q260 325 279 298', { stroke: K.teal, 'stroke-width': 6 });
        pad(deel(g, 'optreklijn'), 'M164 259 C125 260 121 374 175 384', { stroke: K.paars, 'stroke-width': 5, 'stroke-dasharray': '7 4' });
        const neer = deel(g, 'neerhaler');
        pad(neer, 'M183 383 L189 357 L189 384 L194 358 L195 384Z', { stroke: K.oranje, 'stroke-width': 3 });
        lijn(neer, 181, 384, 196, 384, K.fg, 4);
        lijn(neer, 188, 358, 194, 358, K.fg, 4);
        const voet = deel(g, 'baseplate');
        pad(voet, 'M180 387 L180 400', { 'stroke-width': 10 });
        pad(voet, 'M162 402 L164 395 H196 L198 402Z', { fill: K.alu });
      },
      // Eindpunt van de aanwijslijn na de uitleg. De nummers blijven naast de smalle onderdelen staan.
      delen: [
        ['nose', 41, 353, 'De neus van de plank. De opwaartse kromming voorin helpt je om over een golfje te varen.', 43, 398],
        ['rail', 99, 460, 'De zijkant van je board. In planee stuur je door een rail in het water te drukken.', 112, 417],
        ['tail', 408, 363, 'De achterkant van het board. Een brede tail geeft veel steun onder je achterste voet.', 407, 414],
        ['voetband', 323, 358, 'De lus waar je voet in schuift. Zo houd je contact met het board als je op snelheid over golfjes vaart.', 292, 386],
        ['vin', 340, 483, 'Het blad onder de tail. Het levert een zijwaartse kracht in het water en beperkt de drift.', 382, 459],
        ['zwaard', 218, 484, 'Het grotere blad in het midden van een lesplank. Bij weinig snelheid helpt het je om minder naar lij te drijven.', 253, 462],
        ['baseplate', 112, 370, 'Dit deel van de mastvoet zet je vast in de mastrail op het dek. Het gewricht erboven laat het tuig alle kanten op kantelen.', 174, 399],
        ['mast', 105, 211, 'De buigzame buis in de mastslurf. Door de buiging van de mast krijgt het zeil de bedoelde vorm.', 164, 211],
        ['giek', 213, 237, 'De beugel aan weerszijden van het zeil. Met je handen aan de giek stuur je het tuig en trek je het zeil aan.', 217, 267],
        ['trapezekoorden', 220, 309, 'De lussen onder de giek. Je haakt je trapeze erin om de kracht van het zeil met je lichaam op te vangen.', 255, 308],
        ['optreklijn', 86, 306, 'De lijn die van de giekkop naar de mastvoet loopt. Hiermee trek je het zeil uit het water.', 135, 308],
        ['neerhaler', 240, 377, 'De lijn door de blokken bij de halshoek en de mastverlenger. Je spant er het voorlijk mee en buigt de mast.', 191, 373],
        ['uithaal', 404, 242, 'Deze lijn trekt de schoothoek naar de achterkant van de giek. Meer spanning maakt het onderste deel van het zeil meestal vlakker.', 382, 278],
        ['zeillat', 258, 124, 'Een lat in een zak op het zeil. De lat ondersteunt het profiel en helpt het zeil zijn vorm te houden.', 265, 148],
        ['voorlijk', 138, 108, 'De voorste rand van het zeil. Langs deze rand loopt de mastslurf waar je de mast in schuift.', 186, 120],
        ['bovenlijk', 185, 26, 'De korte bovenrand van een zeil met een brede top. Hij loopt van de masttop naar het achterlijk.', 235, 38],
        ['achterlijk', 363, 117, 'De vrije rand die van de top naar de schoothoek loopt. Bij een vlaag kan het bovenste stuk opendraaien.', 330, 147],
        ['onderlijk', 361, 326, 'De onderrand van het zeil. Die loopt van de halshoek bij de mastvoet naar de schoothoek bij het uiteinde van de giek.', 308, 318],
        ['schoothoek', 318, 238, 'De hoek bij het uiteinde van de giek. Hier zit de uithaal.', 364, 276],
        ['halshoek', 281, 349, 'De hoek onderaan bij de mastvoet. Hier zit de neerhaler.', 191, 362],
      ],
    },
    zwaardboot: {
      naam: 'Laser Vago', w: 640, h: 540, vb: '70 45 550 478',
      teken(g) {
        water(g, 0, 425, 640, 115);
        lijn(g, 0, 425, 640, 425, K.waterd, 2);
        // gennaker achter de rest, doorzichtig
        const gen = deel(g, 'gennaker');
        pad(gen, 'M358,78 Q520,140 600,380 Q500,350 402,318 Q420,200 358,78 Z', { fill: K.gen, 'fill-opacity': 0.45, stroke: K.geel, 'stroke-width': 2 });
        const gb = deel(g, 'gennakerboom'); lijn(gb, 508, 390, 602, 379, K.alu, 4.5);
        const ret = deel(g, 'retriever'); lijn(ret, 452, 282, 378, 388, K.lopend, 2, '5 4');
        const gz = deel(g, 'grootzeil');
        const P0 = [356, 66], C = [232, 160], P2 = [148, 322];
        pad(gz, `M${P0} Q${C} ${P2} L356,326 Z`, { fill: K.zeil, 'stroke-width': 2.2 });
        const lat = deel(g, 'zeillat');
        [0.3, 0.5, 0.7, 0.88].forEach((t, i) => {
          const q = qb(P0, C, P2, t);
          lijn(i === 1 ? lat : gz, q[0] + 2, q[1], q[0] + 48, q[1] + 1, K.muted, 3.5);
        });
        pad(deel(g, 'achterlijk'), `M${P0} Q${C} ${P2}`, { 'stroke-width': 2.2 });
        const mast = deel(g, 'mast'); lijn(mast, 356, 392, 356, 62, K.alu, 6);
        const giek = deel(g, 'giek'); lijn(giek, 356, 328, 140, 326, K.alu, 5);
        const F = (t) => op([356, 112], [512, 392], t);
        const fok = deel(g, 'fok'); veel(fok, [F(0.1), F(0.93), [428, 372]], { fill: K.tealL, stroke: K.teal, 'stroke-width': 2 });
        const vs = deel(g, 'voorstag'); lijn(vs, 356, 112, 512, 392, K.staand, 2.2);
        const war = deel(g, 'wartel'); el('circle', { cx: F(0.1)[0], cy: F(0.1)[1], r: 5, fill: '#fff', stroke: K.fg, 'stroke-width': 2 }, war);
        const zal = deel(g, 'zaling'); lijn(zal, 356, 206, 338, 213, K.alu, 3.5);
        const want = deel(g, 'want'); pad(want, 'M356,110 L338,213 L337,392', { stroke: K.staand, 'stroke-width': 2.2 });
        const trap = deel(g, 'trapeze'); lijn(trap, 356, 118, 287, 362, K.fg, 1.4);
        el('circle', { cx: 285, cy: 368, r: 6, fill: 'none', stroke: K.fg, 'stroke-width': 2.5 }, trap);
        const romp = deel(g, 'romp'); pad(romp, 'M110,396 L522,390 Q518,415 482,428 L114,434 Z', { fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 });
        const sp = deel(g, 'spiegel'); lijn(sp, 110, 396, 114, 434, K.fg, 5);
        const zw = deel(g, 'zwaard'); veel(zw, [[372, 432], [392, 431], [394, 510], [378, 512]], { fill: '#e8edf5' });
        const rb = deel(g, 'roerblad'); veel(rb, [[92, 402], [108, 402], [112, 500], [97, 503]], { fill: '#e8edf5' });
        const hs = deel(g, 'helmstok'); lijn(hs, 104, 392, 190, 385, K.hout, 4.5);
        const hv = deel(g, 'helmstokverlenger'); lijn(hv, 190, 385, 234, 338, K.fg, 2.5);
        const cun = deel(g, 'cunningham'); lijn(cun, 359, 312, 366, 390, K.lopend, 2.2);
        el('circle', { cx: 358, cy: 311, r: 3.5, fill: '#fff', stroke: K.lopend, 'stroke-width': 2 }, cun);
        const nh = deel(g, 'neerhouder'); lijn(nh, 300, 329, 352, 388, K.lopend, 2.6);
        const gs = deel(g, 'grootschoot'); lijn(gs, 165, 327, 176, 393, K.lopend, 2.4);
        [[166, 332], [175, 388]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 4, fill: '#fff', stroke: K.lopend, 'stroke-width': 2 }, gs));
        const fs = deel(g, 'fokkeschoot'); lijn(fs, 428, 372, 384, 392, K.lopend, 2.2);
        ['boeg', 'halshoek gennaker', 'schoothoek gennaker'].forEach((n) => deel(g, n));
      },
      // Op een telefoon: grotere nummers die ruimer staan. id: [x, y] op het onderdeel, of [x, y, eindpunt van de lijn].
      smal: {
        vb: '70 45 550 484',
        nr: {
          'romp': [230, 414], 'boeg': [545, 442, 513, 403], 'spiegel': [160, 462, 113, 420], 'zwaard': [338, 490, 378, 480],
          'roerblad': [148, 505, 106, 488], 'helmstok': [92, 352, 125, 390], 'helmstokverlenger': [205, 290, 230, 342], 'mast': [304, 66, 354, 76],
          'zaling': [302, 206, 342, 211], 'want': [300, 246, 338, 255], 'voorstag': [500, 262, 441, 265], 'trapeze': [275, 286, 305, 298],
          'giek': [250, 327], 'grootzeil': [222, 238], 'zeillat': [185, 165, 252, 177], 'cunningham': [388, 348, 363, 350],
          'neerhouder': [300, 470, 325, 357], 'grootschoot': [92, 310, 168, 362], 'fok': [440, 332], 'wartel': [430, 104, 376, 138],
          'fokkeschoot': [458, 462, 413, 379], 'gennaker': [505, 205], 'gennakerboom': [594, 428, 560, 385], 'retriever': [412, 472, 390, 371],
          'halshoek gennaker': [598, 328, 600, 375], 'schoothoek gennaker': [396, 262, 402, 314], 'achterlijk': [215, 120, 263, 152],
        },
      },
      delen: [
        ['romp', 300, 414, 'De drijvende kuip van de boot. Bij de Vago van polyethyleen: taai en slagvast, maar zwaar.'],
        ['boeg', 510, 404, 'De voorkant van de romp.'],
        ['spiegel', 126, 418, 'De platte achterkant van de romp. Hier hangt het roer aan.'],
        ['zwaard', 385, 486, 'Steekt onder de boot uit en gaat verlijeren tegen. Op ondiep water omhoog.'],
        ['roerblad', 102, 474, 'Het blad onder water waarmee je stuurt.'],
        ['helmstok', 150, 389, 'De stok aan het roer. Duw je hem opzij, dan draait het roerblad.'],
        ['helmstokverlenger', 222, 352, 'Verlengstuk van de helmstok, zodat je kunt sturen terwijl je uithangt.'],
        ['mast', 356, 272, 'Het staande rondhout waar het grootzeil aan vastzit.'],
        ['zaling', 330, 196, 'Kort spijltje opzij van de mast. Duwt het want naar buiten zodat de mast recht en stijf blijft.'],
        ['want', 337, 372, 'Staand want opzij van de mast: houdt de mast van opzij op zijn plek.'],
        ['voorstag', 470, 316, 'Staand want van de mast naar de boeg: houdt de mast van voren.'],
        ['trapeze', 303, 302, 'Draad van boven in de mast met een ring. Met een trapezevest hang je ver buiten de boot.'],
        ['giek', 210, 327, 'Rondhout aan de onderkant van het grootzeil.'],
        ['grootzeil', 300, 262, 'Het zeil achter de mast.'],
        ['zeillat', 266, 177, 'Lat in een zak in het zeil. Houdt het achterlijk in model.'],
        ['cunningham', 374, 352, 'Lijn die het voorlijk van het grootzeil omlaag trekt. Strakker = vlakker zeil bij veel wind.'],
        ['neerhouder', 320, 356, 'Trekt de giek omlaag. Houdt het achterlijk strak, vooral op ruime koersen.'],
        ['grootschoot', 182, 360, 'Lijn waarmee je het grootzeil bedient: aantrekken en vieren.'],
        ['fok', 432, 300, 'Voorzeil aan het voorstag. Bij de Vago een rolfok.'],
        ['wartel', 383, 128, 'Draaibare verbinding boven aan de rolfok, zodat de fok kan oprollen zonder dat de val meedraait.'],
        ['fokkeschoot', 406, 386, 'Lijn waarmee je de fok bedient.'],
        ['gennaker', 482, 236, 'Groot, asymmetrisch voorzeil voor halve tot ruime wind. Hier doorzichtig getekend.'],
        ['gennakerboom', 574, 382, 'Uitschuifbare boom aan de boeg waar de halshoek van de gennaker aan vastzit.'],
        ['retriever', 420, 330, 'Lijn aan het midden van de gennaker waarmee je hem binnenhaalt en opbergt.'],
        ['halshoek gennaker', 603, 336, 'De hoek onderaan de voorkant. Zit vast op de gennakerboom.', 600, 378],
        ['schoothoek gennaker', 392, 270, 'De hoek onderaan de achterkant. Hier zit de gennakerschoot.', 402, 317],
        ['achterlijk', 221, 203, 'De achterrand van het grootzeil, van de top tot de giek. Aan dit lijk zie je de twist.'],
      ],
    },
    kielboot: {
      naam: 'Polyvalk', w: 640, h: 540, vb: '62 42 500 466',
      teken(g) {
        water(g, 0, 418, 640, 122);
        lijn(g, 0, 418, 640, 418, K.waterd, 2);
        const gz = deel(g, 'grootzeil');
        const N = [254, 64], C = [190, 190], S = [138, 328];
        pad(gz, `M420,198 L${N} Q${C} ${S} L420,332 Z`, { fill: K.zeil, 'stroke-width': 2.2 });
        const lat = deel(g, 'bovenste zeillat');
        [0.25, 0.5, 0.75].forEach((t, i) => {
          const q = qb(N, C, S, t);
          lijn(i === 0 ? lat : gz, q[0] + 2, q[1] + 1, q[0] + 42, q[1] + 13, K.muted, 3.5);
        });
        const G = (t) => op([420, 196], [250, 62], t);
        const gaf = deel(g, 'gaffel'); lijn(gaf, 424, 199, 248, 60, K.alu, 5.5);
        const spr = deel(g, 'spruitloper');
        const a = G(0.2), b = G(0.6), m = G(0.4);
        pad(spr, `M${a} Q${m[0] + 14 * 0.619},${m[1] - 14 * 0.785} ${b}`, { stroke: K.fg, 'stroke-width': 1.8 });
        const pv = deel(g, 'piekeval'); lijn(pv, 420, 90, m[0] + 7, m[1] - 9, K.lopend, 2.2);
        const mast = deel(g, 'mast'); lijn(mast, 420, 384, 420, 80, K.alu, 6);
        const vaan = deel(g, 'vaantje'); veel(vaan, [[421, 80], [440, 72], [421, 66]], { fill: K.rood, stroke: K.rood, 'stroke-width': 1 });
        lijn(vaan, 421, 82, 421, 62, K.fg, 2);
        const giek = deel(g, 'giek'); lijn(giek, 420, 334, 130, 330, K.alu, 5);
        const F = (t) => op([420, 96], [538, 376], t);
        const fok = deel(g, 'fok'); veel(fok, [F(0.1), F(0.95), [470, 358]], { fill: K.tealL, stroke: K.teal, 'stroke-width': 2 });
        const vs = deel(g, 'voorstag'); lijn(vs, 420, 96, 538, 376, K.staand, 2.2);
        const want = deel(g, 'want'); lijn(want, 420, 96, 404, 384, K.staand, 2.2);
        const romp = deel(g, 'romp'); pad(romp, 'M100,384 Q330,398 548,372 L536,404 Q420,428 112,428 Z', { fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 });
        const mk = deel(g, 'mastkoker'); el('rect', { x: 412, y: 352, width: 16, height: 34, fill: '#cfd6e2', stroke: K.fg, 'stroke-width': 1.5 }, mk);
        el('circle', { cx: 420, cy: 362, r: 3, fill: K.fg }, mk);
        const sp = deel(g, 'spiegel'); lijn(sp, 100, 384, 112, 428, K.fg, 5);
        const kiel = deel(g, 'kiel'); veel(kiel, [[300, 424], [392, 420], [378, 492], [316, 494]], { fill: K.muted });
        const rb = deel(g, 'roerblad'); veel(rb, [[86, 392], [104, 392], [108, 488], [90, 480]], { fill: '#e8edf5' });
        const hs = deel(g, 'helmstok'); lijn(hs, 98, 384, 200, 374, K.hout, 4.5);
        const ht = deel(g, 'halstalie'); lijn(ht, 421, 334, 426, 384, K.lopend, 2.4);
        el('circle', { cx: 423, cy: 352, r: 3.5, fill: '#fff', stroke: K.lopend, 'stroke-width': 2 }, ht);
        const gs = deel(g, 'grootschoot'); lijn(gs, 150, 331, 160, 388, K.lopend, 2.4);
        [[151, 336], [159, 384]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 4, fill: '#fff', stroke: K.lopend, 'stroke-width': 2 }, gs));
        const fs = deel(g, 'fokkeschoot'); lijn(fs, 470, 358, 446, 386, K.lopend, 2.2);
        ['boeg', 'nokhoek', 'klauwhoek', 'halshoek', 'schoothoek'].forEach((n) => deel(g, n));
      },
      // Op een telefoon: grotere nummers die ruimer staan. id: [x, y] op het onderdeel, of [x, y, eindpunt van de lijn].
      smal: {
        vb: '62 38 500 474',
        nr: {
          'romp': [240, 410], 'boeg': [530, 446, 538, 396], 'spiegel': [165, 455, 110, 415], 'kiel': [346, 460],
          'roerblad': [150, 493, 103, 480], 'helmstok': [222, 360, 190, 375], 'mast': [472, 104, 422, 86], 'mastkoker': [350, 366, 412, 369],
          'vaantje': [470, 62, 438, 72], 'want': [368, 246, 412, 246], 'voorstag': [525, 250, 490, 262], 'gaffel': [318, 64, 290, 93],
          'spruitloper': [352, 92, 340, 121], 'piekeval': [394, 60, 398, 105], 'giek': [270, 332], 'grootzeil': [300, 260],
          'nokhoek': [195, 66, 250, 65], 'klauwhoek': [368, 202, 417, 200], 'halshoek': [368, 300, 416, 329], 'schoothoek': [95, 308, 135, 325],
          'bovenste zeillat': [168, 112, 226, 129], 'halstalie': [452, 340, 424, 350], 'grootschoot': [100, 352, 154, 352], 'fok': [480, 298],
          'fokkeschoot': [450, 458, 458, 372],
        },
      },
      delen: [
        ['romp', 300, 412, 'De drijvende kuip. Bij de Polyvalk van polyester, met een knikspant.'],
        ['boeg', 524, 392, 'De voorkant van de romp.'],
        ['spiegel', 122, 410, 'De platte achterkant van de romp. Hier hangt het roer aan.'],
        ['kiel', 346, 468, 'Vaste vin onder de boot: gaat verlijeren tegen en geeft met zijn gewicht stabiliteit.'],
        ['roerblad', 96, 460, 'Het blad onder water waarmee je stuurt. Aangehangen aan de spiegel.'],
        ['helmstok', 190, 376, 'De stok aan het roer waarmee je stuurt.'],
        ['mast', 420, 300, 'Rondhout voor grootzeil en fok. Bij de Valk een valkmast die achterover kan.'],
        ['mastkoker', 402, 372, 'Koker op het dek waar de mast in staat, vastgezet met de mastbout.'],
        ['vaantje', 446, 64, 'Windwijzer boven in de mast.'],
        ['want', 412, 244, 'Staand want opzij van de mast.'],
        ['voorstag', 491, 264, 'Staand want van de mast naar de boeg.'],
        ['gaffel', 299, 101, 'Schuin rondhout dat de bovenkant van het gaffelzeil omhoog houdt.'],
        ['spruitloper', 366, 124, 'Draad langs de gaffel waarover het blok van de piekeval loopt. Zo trekt de val de gaffel gelijkmatig op.'],
        ['piekeval', 394, 106, 'Val waarmee je de nok (het buitenste eind) van de gaffel hijst.'],
        ['giek', 230, 331, 'Rondhout aan de onderkant van het grootzeil.'],
        ['grootzeil', 330, 270, 'Het vierhoekige gaffelzeil achter de mast.'],
        ['nokhoek', 254, 64, 'Bovenste, buitenste hoek van het gaffelzeil, aan het eind van de gaffel.'],
        ['klauwhoek', 436, 214, 'Hoek van het gaffelzeil waar de gaffel aan de mast zit.'],
        ['halshoek', 402, 332, 'Onderste, voorste hoek van het grootzeil, bij de mast.'],
        ['schoothoek', 130, 316, 'Onderste, achterste hoek van het grootzeil, aan het eind van de giek.'],
        ['bovenste zeillat', 244, 134, 'De hoogste lat in het achterlijk van het grootzeil.'],
        ['halstalie', 438, 354, 'Talie bij de halshoek: trekt het voorlijk van het grootzeil strak.'],
        ['grootschoot', 168, 360, 'Lijn waarmee je het grootzeil bedient.'],
        ['fok', 482, 300, 'Voorzeil aan het voorstag.'],
        ['fokkeschoot', 460, 380, 'Lijn waarmee je de fok bedient.'],
      ],
    },
    catamaran: {
      naam: 'Topaz 16', w: 640, h: 540, vb: '48 36 534 464',
      teken(g) {
        water(g, 0, 420, 640, 120);
        lijn(g, 0, 420, 640, 420, K.waterd, 2);
        const gz = deel(g, 'grootzeil');
        const P0 = [430, 56], C = [306, 110], P2 = [214, 340];
        pad(gz, `M${P0} Q${C} ${P2} L430,344 Z`, { fill: K.zeil, 'stroke-width': 2.2 });
        const lat = deel(g, 'zeillat');
        [0.14, 0.3, 0.46, 0.62, 0.78, 0.92].forEach((t, i) => {
          const q = qb(P0, C, P2, t);
          lijn(i === 3 ? lat : gz, q[0] + 2, q[1], 428, q[1] + 2, K.muted, 3);
        });
        pad(deel(g, 'achterlijk'), `M${P0} Q${C} ${P2}`, { 'stroke-width': 2.2 });
        const tt = deel(g, 'tell-tales');
        [[412, 160], [404, 230], [398, 296]].forEach(([x, y]) => {
          lijn(tt, x, y, x + 12, y + 2, K.rood, 2.4);
        });
        const mast = deel(g, 'mast'); lijn(mast, 430, 376, 430, 50, K.alu, 6);
        const giek = deel(g, 'giek'); lijn(giek, 430, 346, 208, 342, K.alu, 5);
        const F = (t) => op([430, 96], [512, 382], t);
        const fok = deel(g, 'fok'); veel(fok, [F(0.08), F(0.92), [458, 352]], { fill: K.tealL, stroke: K.teal, 'stroke-width': 2 });
        const vs = deel(g, 'voorstag'); lijn(vs, 430, 96, 512, 382, K.staand, 2.2);
        const want = deel(g, 'want'); lijn(want, 430, 92, 410, 390, K.staand, 2.2);
        const trap = deel(g, 'trapeze'); lijn(trap, 430, 98, 372, 368, K.fg, 1.4);
        el('circle', { cx: 370, cy: 374, r: 6, fill: 'none', stroke: K.fg, 'stroke-width': 2.5 }, trap);
        const dr = deel(g, 'drijver'); pad(dr, 'M80,396 L548,386 Q566,390 562,402 Q520,430 100,432 Q82,428 80,396 Z', { fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 });
        const br = deel(g, 'bridle'); lijn(br, 512, 382, 556, 389, K.staand, 2.6);
        const tr = deel(g, 'trampoline'); lijn(tr, 200, 384, 420, 378, '#3b4a6b', 4);
        const cb = deel(g, 'crossbar');
        el('rect', { x: 180, y: 378, width: 22, height: 14, rx: 3, fill: K.alu, stroke: K.fg, 'stroke-width': 1.5 }, cb);
        el('rect', { x: 420, y: 372, width: 22, height: 14, rx: 3, fill: K.alu, stroke: K.fg, 'stroke-width': 1.5 }, cb);
        const trv = deel(g, 'traveller'); lijn(trv, 176, 377, 206, 377, K.fg, 3);
        el('circle', { cx: 192, cy: 376, r: 4, fill: '#fff', stroke: K.fg, 'stroke-width': 2 }, trv);
        const gs = deel(g, 'grootschoot'); lijn(gs, 222, 343, 194, 372, K.lopend, 2.4);
        const fs = deel(g, 'fokkeschoot'); lijn(fs, 458, 352, 442, 374, K.lopend, 2.2);
        const rb = deel(g, 'roerblad'); veel(rb, [[66, 398], [82, 398], [86, 486], [70, 482]], { fill: '#e8edf5' });
        const hs = deel(g, 'helmstok'); lijn(hs, 78, 392, 150, 388, K.hout, 4.5);
        const hv = deel(g, 'helmstokverlenger'); lijn(hv, 150, 388, 168, 336, K.fg, 2.5);
        ['boeg', 'halshoek fok', 'schoothoek grootzeil'].forEach((n) => deel(g, n));
      },
      // Op een telefoon: grotere nummers die ruimer staan. id: [x, y] op het onderdeel, of [x, y, eindpunt van de lijn].
      smal: {
        vb: '48 36 534 464',
        nr: {
          'drijver': [300, 410], 'boeg': [554, 442, 558, 400], 'crossbar': [240, 462, 197, 388], 'trampoline': [370, 462, 360, 380],
          'traveller': [188, 466, 185, 379], 'mast': [475, 74, 432, 66], 'want': [365, 226, 420, 235], 'trapeze': [335, 304, 384, 311],
          'voorstag': [530, 230, 471, 238], 'bridle': [562, 338, 540, 386], 'fok': [473, 300], 'fokkeschoot': [455, 462, 449, 364],
          'giek': [310, 344], 'grootzeil': [290, 262], 'zeillat': [215, 175, 298, 191], 'tell-tales': [350, 164, 410, 161],
          'grootschoot': [250, 364, 212, 354], 'roerblad': [130, 470, 80, 455], 'helmstok': [70, 346, 100, 390], 'helmstokverlenger': [118, 318, 165, 345],
          'halshoek fok': [540, 296, 507, 355], 'schoothoek grootzeil': [158, 284, 210, 336], 'achterlijk': [275, 95, 334, 127],
        },
      },
      delen: [
        ['drijver', 300, 414, 'Een van de twee rompen van de catamaran. Bij de Topaz 16 van polyethyleen.'],
        ['boeg', 552, 404, 'De voorkant van een drijver.'],
        ['crossbar', 191, 400, 'Dwarsbalk die de twee drijvers verbindt. Er is een voorste en een achterste.'],
        ['trampoline', 300, 381, 'Het gespannen doek tussen de drijvers waar je op zit.'],
        ['traveller', 194, 362, 'Rail op de achterste crossbar waarover het blok van de grootschoot van links naar rechts kan schuiven.'],
        ['mast', 430, 300, 'Rondhout voor grootzeil en fok. Bij een catamaran draait hij mee met het zeil.'],
        ['want', 414, 340, 'Staand want opzij van de mast, naar de drijvers.'],
        ['trapeze', 385, 312, 'Draad van boven in de mast met een ring. Met een trapezevest hang je buiten de boot.'],
        ['voorstag', 479, 267, 'Staand want van de mast naar de bridle.'],
        ['bridle', 538, 372, 'Twee draden van de boegen naar het voorstag. Zo staat het voorstag midden tussen de drijvers.'],
        ['fok', 466, 300, 'Voorzeil aan het voorstag.'],
        ['fokkeschoot', 450, 372, 'Lijn waarmee je de fok bedient.'],
        ['giek', 300, 344, 'Rondhout aan de onderkant van het grootzeil.'],
        ['grootzeil', 372, 250, 'Het zeil achter de mast, met latten over de hele breedte.'],
        ['zeillat', 340, 196, 'Lat over de hele breedte van het zeil. Houdt het zeil in model.'],
        ['tell-tales', 398, 162, 'Wollen draadjes of lintjes op het zeil. Ze laten zien hoe de wind langs het zeil stroomt.'],
        ['grootschoot', 222, 358, 'Lijn waarmee je het grootzeil bedient, via het blok op de traveller.'],
        ['roerblad', 76, 460, 'Het blad onder water waarmee je stuurt. Een catamaran heeft er twee.'],
        ['helmstok', 116, 392, 'De stok aan het roer. De twee helmstokken zijn met een stang verbonden.'],
        ['helmstokverlenger', 164, 346, 'Verlengstuk waarmee je stuurt vanaf de rand van de trampoline.'],
        ['halshoek fok', 532, 332, 'De voorste hoek onderaan. Zit vast bij het voorstag.', 506, 358],
        ['schoothoek grootzeil', 176, 298, 'De achterste hoek onderaan. Hier trekt de grootschoot.', 213, 338],
        ['achterlijk', 305, 166, 'De achterrand van het grootzeil. Hier zie je de twist.'],
      ],
    },
  };

  const tekenAlles = () => {
    document.querySelectorAll('[data-mat]').forEach((h) => {
      const f = T[h.dataset.mat];
      if (f && !h.firstChild) f(h);
    });
  };

  // Twee indelingen: fn(smal) draait nu en telkens als de tekening smaller of breder wordt dan een telefoon.
  function indeling(stage, fn) {
    let nu = null;
    const kijk = () => {
      const smal = !!(stage.clientWidth && stage.clientWidth < 560);
      if (smal === nu) return;
      nu = smal; stage.classList.toggle('smal', smal); fn(smal);
    };
    kijk();
    new ResizeObserver(kijk).observe(stage);
  }

  /* =========================================================
   * Interactief: ankerlijn
   * ========================================================= */
  function ankerlab(sec) {
    const stage = sec.querySelector('.stage'), ctr = sec.querySelector('.controls');
    const st = { diepte: 2, lengte: 6, anker: 'danforth', wind: 'rustig' };
    const WL = 70;
    let W, H, BX, klein;   // breed of smal (telefoon), zie indeling()
    let PX = 19;

    const mkSlider = (label, min, max, step, key, fmt) => {
      const wrap = document.createElement('label'); wrap.className = 'ctl';
      wrap.innerHTML = `<span class="top"><span>${label}</span><output></output></span><input type="range" min="${min}" max="${max}" step="${step}">`;
      const inp = wrap.querySelector('input'), out = wrap.querySelector('output');
      inp.value = st[key]; out.textContent = fmt(st[key]);
      inp.addEventListener('input', () => { st[key] = +inp.value; out.textContent = fmt(st[key]); teken(); });
      ctr.appendChild(wrap);
    };
    const mkSeg = (label, key, opts) => {
      const wrap = document.createElement('div'); wrap.className = 'ctl';
      wrap.innerHTML = `<span class="top"><span>${label}</span></span><div class="seg"></div>`;
      const seg = wrap.querySelector('.seg');
      opts.forEach(([v, t]) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
        b.setAttribute('aria-pressed', String(st[key] === v));
        b.addEventListener('click', () => { st[key] = v; seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); teken(); });
        seg.appendChild(b);
      });
      ctr.appendChild(wrap);
    };
    const m = (v) => v.toLocaleString('nl-NL', { maximumFractionDigits: 1 }) + ' m';
    mkSlider('Waterdiepte', 1, 6, 0.5, 'diepte', m);
    mkSlider('Lengte ankerlijn', 1, 46, 0.5, 'lengte', m);
    mkSeg('Anker', 'anker', [['danforth', 'Danforth'], ['klapdreg', 'Klapdreg']]);
    mkSeg('Wind', 'wind', [['rustig', 'Rustig'], ['hard', 'Hard']]);
    const ro = document.createElement('div'); ro.className = 'readouts'; ctr.appendChild(ro);
    const oordeel = document.createElement('p'); oordeel.setAttribute('aria-live', 'polite'); oordeel.className = 'anker-oordeel'; ctr.appendChild(oordeel);

    const s = svg(stage, 640, 240, 'Boot voor anker: de ankerlijn loopt van de boeg naar het anker op de bodem');
    const g = el('g', {}, s);

    function teken() {
      g.replaceChildren();
      const vrijboord = 0.5;
      const h = st.diepte + vrijboord;              // hoogte van de boeg boven de bodem
      // Eén schaal voor hoogte en breedte (dan klopt de hoek); kleiner als de lijn lang is.
      PX = Math.min(19, (BX - 40) / Math.sqrt(Math.max(st.lengte * st.lengte - h * h, 1)));
      const bodemY = WL + st.diepte * PX;
      const by = WL - vrijboord * PX;               // bevestigingspunt op de boeg
      // lucht, water, bodem
      el('rect', { x: 0, y: 0, width: W, height: WL, fill: '#eef8fd' }, g);
      el('rect', { x: 0, y: WL, width: W, height: bodemY - WL, fill: K.water }, g);
      el('rect', { x: 0, y: bodemY, width: W, height: H - bodemY, fill: K.bodem }, g);
      lijn(g, 0, bodemY, W, bodemY, K.bodemd, 2.5);
      lijn(g, 0, WL, W, WL, K.waterd, 2);
      // wind
      const wk = st.wind === 'hard' ? 4.5 : 3;
      [24, 46].forEach((y) => { lijn(g, 20, y, 80, y, '#f08a24', wk); el('polygon', { points: `90,${y} 78,${y - 6} 78,${y + 6}`, fill: '#f08a24' }, g); });
      tekst(g, 100, 40, st.wind === 'hard' ? 'harde wind' : 'weinig wind', { a: 'start', s: 14, k: '#b86100' });
      // boot (boeg links, naar de wind)
      pad(g, `M${BX},${by} L${BX + 64},${by - 2} Q${BX + 64},${WL + 8} ${BX + 54},${WL + 10} L${BX + 10},${WL + 10} Q${BX},${WL + 4} ${BX},${by} Z`, { fill: '#fff', stroke: K.fg, 'stroke-width': 2.2 });
      lijn(g, BX + 30, by - 1, BX + 30, by - 50, K.alu, 3);

      let hoek = null, staat, ax, ay;
      if (st.lengte < h) {
        // te kort: het anker hangt los
        ax = BX; ay = by + st.lengte * PX;
        lijn(g, BX, by, ax, ay, K.fg, 2);
        tekenAnker(ax, ay, -90, false, false);
        staat = 'los';
      } else {
        const hor = Math.sqrt(st.lengte * st.lengte - h * h);
        hoek = Math.asin(h / st.lengte) / RAD;
        ax = BX - hor * PX; ay = bodemY;
        staat = oordeelVan(st.lengte / h);
        const sleept = staat === 'krabt';
        if (ax < 6) {
          // past niet in beeld: teken tot de rand
          const t = (BX - 6) / (BX - ax);
          lijn(g, BX, by, BX - (BX - ax) * t, by + (ay - by) * t, K.fg, 2);
          tekst(g, 14, bodemY - 10, '← anker verder weg', { a: 'start', s: 14, k: K.muted });
        } else {
          lijn(g, BX, by, ax, ay - 2, K.fg, 2);
          tekenAnker(ax, ay, -hoek, staat === 'grijpt' || staat === 'matig', sleept);
          // hoek met de bodem
          const r = Math.min(72, Math.max(12, (BX - ax) * .55));
          let d = `M${ax + r},${ay}`;
          for (let i = 1; i <= 16; i++) { const a = -hoek * i / 16 * RAD; d += ` L${ax + r * Math.cos(a)},${ay + r * Math.sin(a)}`; }
          pad(g, d, { stroke: K.moment, 'stroke-width': 2.5 });
          if (BX - ax > (klein ? 90 : 150)) tekst(g, ax + r + 8, ay + 19, Math.round(hoek) + '°', { a: 'start', s: 15, k: K.moment, w: 700 });
        }
        if (sleept) {
          const x0 = Math.max(ax - 30, 10);
          lijn(g, x0, bodemY + 22, x0 + 60, bodemY + 22, K.rood, 3);
          el('polygon', { points: `${x0 + 72},${bodemY + 22} ${x0 + 58},${bodemY + 15} ${x0 + 58},${bodemY + 29}`, fill: K.rood }, g);
        }
      }
      // meetwaarden
      const ratio = st.lengte / h;
      const nodig = (st.wind === 'hard' ? 7 : 5) * h;
      ro.innerHTML = `<div class="readout"><span>Hoek met de bodem</span><b>${hoek == null ? '–' : Math.round(hoek) + '°'}</b></div>` +
        `<div class="readout"><span>Boeg tot bodem</span><b>${m(h)}</b></div>` +
        `<div class="readout"><span>Lijn / hoogte</span><b>${ratio.toLocaleString('nl-NL', { maximumFractionDigits: 1 })} : 1</b></div>` +
        `<div class="readout"><span>Vuistregel</span><b>${m(nodig)}</b></div>`;
      const tk = {
        grijpt: ['goed', 'De lijn ligt in het model vlak genoeg voor de Danforth. Controleer of het anker echt houdt en of je rondom vrij kunt zwaaien.'],
        matig: ['matig', st.anker === 'klapdreg'
          ? 'De trekrichting is vlak, maar een klapdreg heeft weinig grip op zand. Kijk ook naar de bodem.'
          : 'De lijn loopt nog te steil voor de gekozen vuistregel.'],
        krabt: ['fout', st.anker === 'klapdreg'
          ? 'Een klapdreg heeft op zand weinig grip. Meer lijn alleen lost dat niet op.'
          : 'De lijn trekt steil omhoog. Het anker kan loskomen en over de bodem slepen.'],
        los: ['fout', 'De lijn is te kort om de bodem te bereiken.'],
      }[staat];
      oordeel.className = 'anker-oordeel ' + tk[0];
      oordeel.textContent = tk[1] + (st.lengte < nodig ? ' Volgens de vuistregel kom je ' + m(nodig - st.lengte) + ' tekort.' : '');
    }

    function oordeelVan(ratio) {
      const hard = st.wind === 'hard';
      if (st.anker === 'klapdreg') return (!hard && ratio >= 5) ? 'matig' : 'krabt';
      if (ratio >= (hard ? 7 : 5)) return 'grijpt';
      return ratio >= (hard ? 5 : 3) ? 'matig' : 'krabt';
    }

    // Anker van opzij; hoek in graden (0 = schacht plat naar rechts, richting de boot).
    function tekenAnker(x, y, hoek, grijpt, sleept) {
      const a = el('g', { transform: `translate(${x},${y}) rotate(${hoek}) scale(${klein ? 1.25 : 1.5})` }, g);
      lijn(a, 0, 0, 34, 0, K.fg, 4);
      el('circle', { cx: 36, cy: 0, r: 3.5, fill: 'none', stroke: K.fg, 'stroke-width': 2 }, a);
      if (st.anker === 'danforth') {
        // vloei: maximaal ± 32° open ten opzichte van de schacht
        const open = grijpt ? 32 : 10;
        const vg = el('g', { transform: `rotate(${open})` }, a);
        veel(vg, [[0, 0], [26, -3], [22, 6], [2, 5]], { fill: '#8b94a6', stroke: K.fg, 'stroke-width': 1.5 });
        lijn(a, -3, -5, -3, 5, K.fg, 3);
      } else {
        lijn(a, 0, 0, 14, 12, K.fg, 3); lijn(a, 0, 0, 14, -12, K.fg, 3); lijn(a, 0, 0, 8, 14, K.fg, 2);
        veel(a, [[12, 10], [18, 9], [15, 15]], { fill: '#8b94a6', stroke: K.fg, 'stroke-width': 1 });
      }
      if (grijpt) el('path', { d: 'M-8,6 Q18,24 50,8', fill: 'none', stroke: K.bodemd, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, g.appendChild(el('g', { transform: `translate(${x},${y})` })));
      if (sleept) for (let i = 1; i <= 4; i++) lijn(g, x - 14 * i, y + 3, x - 14 * i + 8, y + 3, K.bodemd, 2);
    }

    indeling(stage, (smal) => {
      klein = smal;
      [W, H, BX] = smal ? [400, 230, 326] : [640, 240, 560];
      s.setAttribute('viewBox', `0 0 ${W} ${H}`);
      teken();
    });
  }

  /* =========================================================
   * Interactief: onderdelen van jouw boot
   * ========================================================= */
  function onderdelen(sec) {
    const key = (window.SECTIE && window.SECTIE.key) || 'zwaardboot';
    const stage = sec.querySelector('.stage'), ctr = sec.querySelector('.controls');
    const boot = BOTEN[key] || BOTEN.zwaardboot;
    sec.querySelectorAll('.boot-naam-mat').forEach((e) => { e.textContent = boot.naam; });
    const s = svg(stage, boot.w, boot.h, `${boot.naam} van opzij met genummerde onderdelen`);
    s.setAttribute('role', 'group');
    const tg = el('g', {}, s);
    boot.teken(tg);
    const mg = el('g', {}, s);
    const delen = boot.delen.map(([id, x, y, uitleg, tx, ty], i) => ({ id, x, y, uitleg, tx, ty, nr: i + 1 }));
    const marker = {};
    delen.forEach((d) => { marker[d.id] = el('g', { class: 'mk', tabindex: 0, role: 'button', 'aria-label': 'Onderdeel ' + d.nr, 'data-id': d.id }, mg); });
    indeling(stage, (smal) => {
      const sm = smal && boot.smal;
      s.setAttribute('viewBox', sm ? sm.vb : boot.vb || `0 0 ${boot.w} ${boot.h}`);
      s.classList.toggle('ruim', !!sm);
      delen.forEach((d) => {
        const m = marker[d.id], [x, y, tx, ty] = sm ? sm.nr[d.id] : [d.x, d.y, d.tx, d.ty];
        m.replaceChildren();
        if (tx != null) {
          lijn(m, x, y, tx, ty, K.muted, 1.5);
          if (sm) el('circle', { class: 'eind', cx: tx, cy: ty, r: 3.5 }, m);
          // Groter aanraakvlak voor de kleine rondjes op een telefoon.
          else el('rect', { x: x - 22, y: y - 22, width: 44, height: 44, fill: 'transparent' }, m);
        }
        el('circle', { class: 'rond', cx: x, cy: y, r: 11 }, m);
        const t = el('text', { x, y: y + (sm ? 7 : 4.5), 'text-anchor': 'middle' }, m);
        t.textContent = d.nr;
      });
    });

    const taken = {
      zwaardboot: {
        retriever: 'Met welke lijn haal je het doek van de gennaker naar de slurf?',
        zwaard: 'Welk blad kun je in het midden van de boot laten zakken om minder te verlijeren?',
        cunningham: 'Welke trimlijn gebruik je voor extra spanning op het voorlijk van het grootzeil?',
        helmstokverlenger: 'Je hangt ver buitenboord. Waarmee houd je dan de helmstok binnen bereik?',
        zaling: 'Welk kort onderdeel duwt het want halverwege de mast naar buiten?',
      },
      kielboot: {
        piekeval: 'Met welke val hijs je het buitenste uiteinde van de gaffel?',
        klauwhoek: 'Welke hoek van het grootzeil zit bovenaan bij de mast?',
        kiel: 'Welk vast onderdeel onder de romp beperkt drift en draagt ballast?',
        halstalie: 'Welke talie bij de mastvoet zet het voorlijk van het grootzeil op spanning?',
        spruitloper: 'Over welke draad langs de gaffel loopt het blok van de piekeval?',
      },
      catamaran: {
        bridle: 'Hoe heet het stel draden dat de twee boegen met het voorstag verbindt?',
        trampoline: 'Welk gespannen doek draagt je tussen de drijvers?',
        traveller: 'Waarmee verplaats je het aangrijpingspunt van de grootschoot op de achterste balk?',
        crossbar: 'Welke vaste dwarsbalk verbindt de drijvers?',
        trapeze: 'Waar haak je je harnas aan om buiten de drijver te staan?',
      },
    }[key];

    // knoppen
    const modus = document.createElement('div'); modus.className = 'ctl';
    modus.innerHTML = '<span class="top"><span>Wat wil je doen?</span></span><div class="seg"><button type="button" data-m="leer" aria-pressed="true">Verkennen</button><button type="button" data-m="naam" aria-pressed="false">Welk onderdeel?</button><button type="button" data-m="waar" aria-pressed="false">Waar zit het?</button></div>';
    if (taken) {
      const taak = document.createElement('button');
      taak.type = 'button'; taak.dataset.m = 'taak'; taak.textContent = 'Wat heb je nodig?';
      taak.setAttribute('aria-pressed', 'false');
      modus.querySelector('[data-m="waar"]').before(taak);
    }
    ctr.appendChild(modus);
    const vraag = document.createElement('div'); vraag.className = 'od-vraag'; vraag.setAttribute('aria-live', 'polite'); ctr.appendChild(vraag);
    const keuzes = document.createElement('div'); keuzes.className = 'od-keuzes'; ctr.appendChild(keuzes);
    const terug = document.createElement('p'); terug.className = 'od-terug'; terug.setAttribute('aria-live', 'polite'); ctr.appendChild(terug);
    const stand = document.createElement('div'); stand.className = 'readouts'; ctr.appendChild(stand);
    const verder = document.createElement('button'); verder.type = 'button'; verder.className = 'btn'; verder.textContent = 'Volgende'; verder.hidden = true; ctr.appendChild(verder);

    let mode = 'leer', rij = [], i = 0, goed = 0, beurt = null, klaar = false;
    let aantal = 10;
    const schud = (a) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
    const licht = (id, cls) => {
      s.querySelectorAll('[data-deel]').forEach((e) => e.classList.toggle('aan', e.dataset.deel === id && !!cls));
      Object.entries(marker).forEach(([k, m]) => { m.classList.remove('aan', 'goed', 'fout'); if (k === id && cls) m.classList.add(cls); });
    };
    const zet = (m) => {
      mode = m; klaar = false;
      modus.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
      const aanklikbaar = m === 'leer' || m === 'waar';
      Object.values(marker).forEach((el) => {
        el.setAttribute('tabindex', aanklikbaar ? 0 : -1);
        el.setAttribute('role', aanklikbaar ? 'button' : 'img');
        el.style.pointerEvents = aanklikbaar ? '' : 'none';
      });
      s.classList.toggle('blind', m === 'waar');
      s.classList.toggle('vraagmodus', m !== 'leer' && m !== 'taak');
      licht(null); keuzes.replaceChildren(); terug.textContent = ''; terug.className = 'od-terug'; verder.hidden = true;
      if (m === 'leer') {
        vraag.innerHTML = '<p>Klik op een nummer. Je ziet de naam en waar het onderdeel voor dient.</p>';
        stand.innerHTML = `<div class="readout"><span>Onderdelen in deze tekening</span><b>${delen.length}</b></div>`;
        return;
      }
      rij = m === 'taak' ? schud(delen.filter(d => Object.hasOwn(taken, d.id))) : schud(delen).slice(0, 10);
      aantal = rij.length; i = 0; goed = 0;
      volgende();
    };
    const toonStand = () => { stand.innerHTML = `<div class="readout"><span>Vraag</span><b>${Math.min(i + 1, aantal)} van ${aantal}</b></div><div class="readout"><span>Goed</span><b>${goed}</b></div>`; };
    function volgende() {
      licht(null); keuzes.replaceChildren(); terug.textContent = ''; terug.className = 'od-terug'; verder.hidden = true;
      if (i >= aantal) {
        klaar = true;
        vraag.innerHTML = `<p><b>${goed} van ${aantal} goed.</b> ${goed >= aantal - 1 ? 'Sterk, je kent de onderdelen.' : 'Kijk bij Verkennen nog eens naar de onderdelen die je miste en probeer het opnieuw.'}</p>`;
        verder.textContent = 'Nieuwe ronde'; verder.hidden = false;
        stand.innerHTML = '';
        return;
      }
      verder.textContent = 'Volgende';
      beurt = rij[i];
      toonStand();
      if (mode === 'naam' || mode === 'taak') {
        if (mode === 'taak') vraag.textContent = taken[beurt.id];
        else {
          vraag.innerHTML = '<p>Welk onderdeel licht op?</p>';
          licht(beurt.id, 'aan');
        }
        const opties = schud([beurt, ...schud(delen.filter((d) => d.id !== beurt.id)).slice(0, 3)]);
        opties.forEach((d) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = d.id;
          b.addEventListener('click', () => antwoord(d.id === beurt.id, b));
          keuzes.appendChild(b);
        });
      } else {
        vraag.innerHTML = `<p>Klik op: <b>${beurt.id}</b></p>`;
      }
    }
    function antwoord(ok, knop) {
      if (!verder.hidden) return;
      if (ok) goed++;
      if (mode === 'naam' || mode === 'taak') {
        keuzes.querySelectorAll('button').forEach((b) => { b.disabled = true; if (b.textContent === beurt.id) b.classList.add('goed'); });
        if (!ok && knop) knop.classList.add('fout');
      }
      licht(beurt.id, ok ? 'goed' : 'fout');
      terug.className = 'od-terug ' + (ok ? 'goed' : 'fout');
      terug.innerHTML = `<b>${ok ? 'Goed.' : 'Niet goed.'}</b> ${mode === 'waar' && !ok ? 'Kijk naar het oplichtende onderdeel. ' : ''}${mode === 'taak' ? 'Zoek op de tekening nummer ' + beurt.nr + ' (' + beurt.id + '). ' : ''}${beurt.uitleg}`;
      i++;
      stand.innerHTML = `<div class="readout"><span>Vraag</span><b>${i} van ${aantal}</b></div><div class="readout"><span>Goed</span><b>${goed}</b></div>`;
      verder.hidden = false;
    }
    Object.entries(marker).forEach(([id, m]) => {
      const kies = () => {
        if (mode === 'leer') {
          licht(id, 'aan');
          const d = delen.find((x) => x.id === id);
          vraag.innerHTML = `<p><b>${d.nr}. ${d.id}</b></p><p>${d.uitleg}</p>`;
        } else if (mode === 'waar' && verder.hidden && !klaar) {
          antwoord(id === beurt.id);
        }
      };
      m.addEventListener('click', kies);
      m.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kies(); } });
    });
    modus.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => zet(b.dataset.m)));
    verder.addEventListener('click', () => { if (klaar) zet(mode); else volgende(); });
    zet('leer');
  }

  const init = () => {
    tekenAlles();
    const a = document.getElementById('ankerlab'); if (a) ankerlab(a);
    const o = document.getElementById('onderdelen'); if (o) onderdelen(o);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
