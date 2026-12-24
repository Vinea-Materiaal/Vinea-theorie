/*
 * Aero hydro basis (theorieprogramma): eigen tekeningen.
 *  <div class="tk" data-ah="naam"></div> krijgt de tekening `naam` (SVG, zelf getekend).
 * Kleuren zoals in Zeilnerd en de voorbereiding: kracht rood, resulterende/zeilkracht donkerrood,
 * drijfkracht blauw, moment paars, werkelijke wind oranje, vaartwind groen, schijnbare wind blauw,
 * lateraal teal.
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const K = {
    kracht: '#d62828', res: '#8f1424', hulp: '#ef8a8a', drijf: '#1554a8', moment: '#7b3fbf',
    fg: '#1d2747', muted: '#5b6785', water: '#bfe3f5', werk: '#f08a24', vaart: '#2e9e4f',
    schijn: '#2f80ed', lp: '#0f7d7d', zeil: '#f4f1e8', stroom: '#7aa7d6', hoog: '#e8603c', laag: '#2f80ed',
  };
  const RAD = Math.PI / 180;

  /* ---------- Helpers (zelfde stijl als js/basis.js) ---------- */
  function el(tag, a, p) {
    const e = document.createElementNS(NS, tag);
    for (const k in a) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  }
  function svg(host, w, h, label) {
    return el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label }, host);
  }
  function pijl(p, x1, y1, x2, y2, kleur, dik = 5, dash) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    if (L < 1) return null;
    const ux = dx / L, uy = dy / L;
    const hl = Math.max(13, dik * 3), hw = Math.max(7, dik * 1.8);
    const bx = x2 - ux * hl, by = y2 - uy * hl;
    const g = el('g', {}, p);
    const a = { x1, y1, x2: bx, y2: by, stroke: kleur, 'stroke-width': dik, 'stroke-linecap': 'round' };
    if (dash) a['stroke-dasharray'] = dash;
    el('line', a, g);
    el('polygon', { points: `${x2},${y2} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`, fill: kleur }, g);
    return g;
  }
  function lijn(p, x1, y1, x2, y2, kleur = K.muted, dik = 2, dash = '6 5') {
    const a = { x1, y1, x2, y2, stroke: kleur, 'stroke-width': dik, 'stroke-linecap': 'round' };
    if (dash) a['stroke-dasharray'] = dash;
    return el('line', a, p);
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
  function punt(p, x, y, kleur = K.fg, r = 6) { return el('circle', { cx: x, cy: y, r, fill: kleur, stroke: '#fff', 'stroke-width': 2 }, p); }
  function boog(p, cx, cy, r, a1, a2, kleur = K.moment, dik = 3.5) {
    let d = '';
    for (let i = 0; i <= 30; i++) {
      const a = (a1 + (a2 - a1) * i / 30) * RAD;
      d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
    }
    el('path', { d, fill: 'none', stroke: kleur, 'stroke-width': dik, 'stroke-linecap': 'round' }, p);
    const a = a2 * RAD, s = Math.sign(a2 - a1);
    const tx = -Math.sin(a) * s, ty = Math.cos(a) * s;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    const bx = x - tx * 8, by = y - ty * 8;
    el('polygon', { points: `${x + tx * 6},${y + ty * 6} ${bx - ty * 7},${by + tx * 7} ${bx + ty * 7},${by - tx * 7}`, fill: kleur }, p);
  }
  function maat(p, x1, y1, x2, y2, kleur = K.moment, label, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L * 7, ny = (x2 - x1) / L * 7;
    lijn(p, x1, y1, x2, y2, kleur, 2.5, null);
    lijn(p, x1 - nx, y1 - ny, x1 + nx, y1 + ny, kleur, 2.5, null);
    lijn(p, x2 - nx, y2 - ny, x2 + nx, y2 + ny, kleur, 2.5, null);
    if (label) tekst(p, (x1 + x2) / 2 + (o.dx || 0), (y1 + y2) / 2 + (o.dy || 0), label, { k: kleur, a: o.a, s: o.s || 14 });
  }
  // Romp van bovenaf, boeg in richting `hoek` (0 = omhoog). Dezelfde vorm als AH.boatTop in core.js:
  // scherpe boeg, het breedst op 62 % van de lengte, brede spiegel. Een zwaardboot is ± 0,39 × L breed.
  function rompBoven(p, cx, cy, L, B, hoek = 0) {
    const rechts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const w = t < 0.62 ? (1 - (1 - t / 0.62) ** 2) ** 0.85 : 1 - 0.2 * ((t - 0.62) / 0.38) ** 1.5;
      rechts.push([w * B / 2, (t - 0.5) * L]);
    }
    const rond = rechts.concat(rechts.slice().reverse().map(([x, y]) => [-x, y]));
    const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${hoek})` }, p);
    el('path', { d: 'M' + rond.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z', fill: '#ffffff', 'fill-opacity': 0.9, stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    return g;
  }
  // Zeil van bovenaf: vanaf punt M, `giek` graden naar lij (+ = rechts), bol naar lij.
  function zeilBoven(p, M, giek, len, bol = 0.1, dik = 3.5) {
    const k = Math.sign(giek) || 1, u = [Math.sin(giek * RAD), Math.cos(giek * RAD)], n = [k * u[1], -k * u[0]];
    const E = [M[0] + len * u[0], M[1] + len * u[1]];
    const C = [M[0] + len * (0.4 * u[0] + 2 * bol * n[0]), M[1] + len * (0.4 * u[1] + 2 * bol * n[1])];
    el('path', { d: `M${M[0]} ${M[1]} Q${C[0]} ${C[1]} ${E[0]} ${E[1]}`, fill: 'none', stroke: K.fg, 'stroke-width': dik, 'stroke-linecap': 'round' }, p);
    return [M[0] + len * (0.45 * u[0] + bol * n[0]), M[1] + len * (0.45 * u[1] + bol * n[1])];
  }
  // Hele zwaardboot van bovenaf, boeg omhoog: romp, zwaardsleuf, fok, grootzeil en mast, op de maten van AH.BOAT.
  // Geeft terug waar de mast, het zeilpunt (op het grootzeil) en het lateraalpunt liggen.
  function bootBoven(p, cx, cy, L, { giek = 12, fok = true, zwaard = true } = {}) {
    rompBoven(p, cx, cy, L, L * 0.39);
    if (zwaard) el('rect', { x: cx - 3, y: cy - L * 0.108, width: 6, height: L * 0.15, rx: 3, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.2 }, p);
    if (fok) zeilBoven(p, [cx, cy - L * 0.446], giek * 0.9, L * 0.3, 0.1, 2.5);
    const M = [cx, cy - L * 0.196];
    const zp = zeilBoven(p, M, giek, L * 0.52);
    el('circle', { cx: M[0], cy: M[1], r: 5, fill: K.fg }, p);
    return { mast: M, zp, lp: [cx, cy - L * 0.033] };
  }
  // Zittend persoon van opzij, kijkt naar de boeg (rechts): lijf, been en hoofd. dekY = hoogte van het dek.
  function zitter(p, x, dekY) {
    const l = { fill: '#d9542b', stroke: K.fg, 'stroke-width': 1.5, 'stroke-linejoin': 'round' };
    el('path', { d: `M${x - 7} ${dekY} Q${x - 8} ${dekY - 22} ${x - 2} ${dekY - 25} Q${x + 7} ${dekY - 24} ${x + 7} ${dekY - 8} L${x + 17} ${dekY - 7} L${x + 17} ${dekY} Z`, ...l }, p);
    el('circle', { cx: x + 1, cy: dekY - 32, r: 7.5, fill: '#f2c29b', stroke: K.fg, 'stroke-width': 1.5 }, p);
  }
  function water(p, w, y, h) { el('rect', { x: 0, y, width: w, height: h - y, fill: K.water, opacity: 0.55 }, p); }
  function rot(x, y, a) { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [x * c - y * s, x * s + y * c]; }

  const T = {};

  /* Zijaanzicht: zeilpunt, lateraalpunt en draaipunt. */
  T.punten = (h) => {
    const s = svg(h, 560, 340, 'Zijaanzicht van een zwaardboot met zeilpunt, lateraalpunt en draaipunt');
    water(s, 560, 228, 340);
    // romp: boeg rechts
    el('path', { d: 'M78 200 L470 200 Q492 202 500 192 L486 226 Q470 246 420 248 L110 246 Q86 244 82 230 Z', fill: '#fff', stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, s);
    // mast, zeil, giek
    lijn(s, 300, 22, 300, 200, K.fg, 4, null);
    el('path', { d: 'M298 26 L298 188 L128 188 Q200 110 298 26 Z', fill: K.zeil, stroke: K.fg, 'stroke-width': 2 }, s);
    lijn(s, 300, 188, 120, 190, K.fg, 4, null);
    el('path', { d: 'M302 34 L302 188 L410 196 Z', fill: K.zeil, stroke: K.fg, 'stroke-width': 2 }, s);
    // zwaard en roer
    el('rect', { x: 296, y: 246, width: 26, height: 76, rx: 4, fill: '#d9dee8', stroke: K.fg, 'stroke-width': 2 }, s);
    el('path', { d: 'M86 214 L102 214 L106 300 L92 304 Z', fill: '#d9dee8', stroke: K.fg, 'stroke-width': 2 }, s);
    // punten
    punt(s, 268, 140, K.res, 8); tekst(s, 268, 118, 'Zp', { k: K.res, s: 17, w: 700 });
    tekst(s, 214, 140, 'zeilpunt', { k: K.res, s: 13, a: 'end' });
    punt(s, 276, 268, K.lp, 8); tekst(s, 252, 274, 'Lp', { k: K.lp, s: 17, w: 700, a: 'end' });
    tekst(s, 252, 292, 'lateraalpunt', { k: K.lp, s: 13, a: 'end' });
    punt(s, 286, 224, K.moment, 8); tekst(s, 334, 222, 'Dp', { k: K.moment, s: 17, w: 700, a: 'start' });
    tekst(s, 334, 240, 'draaipunt', { k: K.moment, s: 13, a: 'start' });
    tekst(s, 334, 257, '± 20 cm achter de mast', { k: K.moment, s: 13, a: 'start' });
    tekst(s, 520, 330, 'boeg →', { s: 13, k: K.muted, a: 'end' });
  };

  /* Ontbinden van een kracht met de parallellogrammethode. */
  T.ontbinden = (h) => {
    const s = svg(h, 600, 280, 'Een schuine kracht ontbonden in twee delen met de parallellogrammethode');
    const O = [120, 220], F = [260, -130];
    const E = [O[0] + F[0], O[1] + F[1]];
    lijn(s, O[0] - 40, O[1], O[0] + 310, O[1], K.muted, 1.5, '3 6');
    lijn(s, O[0], O[1] + 40, O[0], O[1] - 190, K.muted, 1.5, '3 6');
    lijn(s, E[0], E[1], E[0], O[1], K.muted, 2, '6 5');
    lijn(s, E[0], E[1], O[0], E[1], K.muted, 2, '6 5');
    pijl(s, O[0], O[1], O[0] + F[0], O[1], K.hulp, 5);
    pijl(s, O[0], O[1], O[0], O[1] + F[1], K.hulp, 5);
    pijl(s, O[0], O[1], E[0], E[1], K.res, 7);
    punt(s, O[0], O[1], K.fg, 6);
    tekst(s, 236, 140, 'F', { k: K.res, s: 18, w: 700 });
    tekst(s, O[0] + F[0] / 2, O[1] + 26, 'deel in richting 1', { k: K.kracht, s: 14 });
    tekst(s, O[0] - 14, O[1] + F[1] / 2, 'deel in', { k: K.kracht, s: 14, a: 'end' });
    tekst(s, O[0] - 14, O[1] + F[1] / 2 + 17, 'richting 2', { k: K.kracht, s: 14, a: 'end' });
    ['1 kies twee richtingen', '2 trek vanaf de punt van F', '   lijnen evenwijdig daaraan', '3 de zijden van het', '   parallellogram zijn de delen']
      .forEach((t, i) => tekst(s, 410, 110 + i * 19, t, { a: 'start', s: 13, k: K.muted }));
  };

  /* Windendriehoek aan de wind (bovenaanzicht). */
  T.windendriehoek = (h) => {
    const s = svg(h, 400, 300, 'Boot aan de wind met ernaast de windendriehoek: werkelijke wind plus vaartwind is schijnbare wind');
    water(s, 400, 0, 300);
    bootBoven(s, 318, 170, 190, { giek: 13 });
    pijl(s, 318, 56, 318, 30, K.fg, 3); tekst(s, 306, 44, 'vaarrichting', { a: 'end', s: 14, k: K.muted });
    const S0 = [56, 70], A = [146, 160], B = [146, 240];
    pijl(s, S0[0], S0[1], A[0], A[1], K.werk, 6);
    pijl(s, A[0], A[1], B[0], B[1], K.vaart, 6);
    pijl(s, S0[0], S0[1], B[0], B[1], K.schijn, 7);
    tekst(s, 112, 104, 'werkelijke wind', { a: 'start', k: '#a85200', s: 14 });
    tekst(s, 160, 206, 'vaartwind', { a: 'start', k: '#1f7a3d', s: 14 });
    tekst(s, 18, 266, 'schijnbare wind', { a: 'start', k: '#1a5fc2', s: 14 });
  };

  /* Liftprofiel: stroomlijnen, hoge en lage druk, zeilkracht. */
  T.liftprofiel = (h) => {
    const s = svg(h, 560, 330, 'Zeil als liftprofiel: de stroming buigt af, lage druk aan lij, hoge druk aan loef, de zeilkracht wijst naar lij');
    // stroomlijnen boven (lij) en onder (loef); afbuiging naar beneden achter het zeil
    [
      'M20 58 C 180 56, 280 62, 360 80 S 470 112, 545 130',
      'M20 96 C 160 92, 260 96, 330 118 S 450 160, 545 190',
      'M20 126 C 150 122, 230 120, 290 128 S 400 168, 545 220',
      'M20 222 C 120 218, 200 206, 280 210 S 420 236, 545 258',
      'M20 248 C 160 244, 300 238, 400 252 S 500 272, 545 278',
      'M20 284 C 200 282, 330 280, 420 290 S 510 300, 545 304',
    ].forEach((d) => el('path', { d, fill: 'none', stroke: K.stroom, 'stroke-width': 2.5 }, s));
    [[60, 57], [60, 221]].forEach(([x, y]) => pijl(s, x - 30, y, x + 6, y, K.stroom, 3));
    // zeil (doorsnede): bol naar boven = lijkant
    el('path', { d: 'M170 178 Q270 128 392 208', fill: 'none', stroke: K.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
    punt(s, 170, 178, K.fg, 5);
    tekst(s, 160, 166, 'mast', { a: 'end', s: 12, k: K.muted });
    // druk
    tekst(s, 196, 146, '− lage druk −', { k: K.laag, s: 15, w: 700 });
    tekst(s, 255, 194, '+ hoge druk +', { k: K.hoog, s: 15, w: 700 });
    // zeilkracht: van hoge naar lage druk, ongeveer haaks op de koorde
    pijl(s, 272, 160, 288, 44, K.res, 7);
    tekst(s, 300, 40, 'zeilkracht', { k: K.res, s: 15, w: 700, a: 'start' });
    tekst(s, 24, 192, 'schijnbare wind', { a: 'start', s: 13, k: K.schijn });
    tekst(s, 540, 318, 'achter het zeil is de stroming naar beneden afgebogen', { a: 'end', s: 13, k: K.muted });
  };

  /* Weerstandsprofiel: voor de wind duwt de wind tegen het zeil. */
  T.weerstand = (h) => {
    const s = svg(h, 560, 300, 'Zeil als weerstandsprofiel: de wind duwt tegen het zeil, achter het zeil wervels');
    lijn(s, 20, 150, 268, 150, K.stroom, 2.5, null);
    [70, 110, 190, 230].forEach((y) => {
      const dicht = Math.abs(y - 150);
      el('path', { d: `M20 ${y} C 140 ${y}, 220 ${y + (y < 150 ? -1 : 1) * (60 - dicht * 0.4)}, 260 ${y + (y < 150 ? -1 : 1) * (70 - dicht * 0.4)}`, fill: 'none', stroke: K.stroom, 'stroke-width': 2.5 }, s);
    });
    pijl(s, 30, 150, 80, 150, K.stroom, 3);
    el('path', { d: 'M282 64 Q322 150 282 236', fill: 'none', stroke: K.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
    // wervels achter het zeil
    [[350, 110], [380, 170], [345, 205], [410, 125]].forEach(([x, y], i) => {
      let d = '';
      for (let t = 0; t <= 40; t++) {
        const a = t * 0.35 + i, r = 3 + t * 0.45;
        d += (t ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1);
      }
      el('path', { d, fill: 'none', stroke: K.stroom, 'stroke-width': 1.8, opacity: 0.8 }, s);
    });
    tekst(s, 250, 150, '+', { k: K.hoog, s: 26, w: 700 });
    tekst(s, 450, 200, 'wervels, onrustige lucht', { k: K.muted, s: 13 });
    pijl(s, 300, 150, 470, 150, K.res, 7);
    tekst(s, 400, 138, 'zeilkracht', { k: K.res, s: 15, w: 700 });
    tekst(s, 24, 280, 'schijnbare wind recht van achteren', { a: 'start', s: 13, k: K.schijn });
  };

  /* Tegen de wind in: zeilkracht en lateraalkracht ontbonden. */
  T.tegendewind = (h) => {
    const s = svg(h, 400, 350, 'Boot aan de wind van bovenaf: de zeilkracht en de kracht van het water, allebei ontbonden langs en dwars op de boot');
    water(s, 400, 0, 350);
    const b = bootBoven(s, 190, 205, 230, { giek: 13 });
    pijl(s, 190, 58, 190, 30, K.fg, 3); tekst(s, 204, 40, 'vaarrichting', { a: 'start', s: 14, k: K.muted });
    pijl(s, 52, 34, 86, 93, K.schijn, 5); tekst(s, 16, 22, 'schijnbare wind', { a: 'start', s: 14, k: K.schijn });
    // Zeilkracht in Zp: langs de boot (voortstuwing) en dwars op de boot (dwarskracht).
    const Z = b.zp, F = [148, -50], W = [190, 226];
    lijn(s, Z[0] + F[0], Z[1] + F[1], Z[0] + F[0], Z[1]); lijn(s, Z[0] + F[0], Z[1] + F[1], Z[0], Z[1] + F[1]);
    pijl(s, Z[0], Z[1], Z[0] + F[0], Z[1], K.kracht, 5);
    pijl(s, Z[0], Z[1], Z[0], Z[1] + F[1], K.vaart, 6);
    pijl(s, Z[0], Z[1], Z[0] + F[0], Z[1] + F[1], K.res, 7);
    punt(s, Z[0], Z[1], K.res, 7);
    tekst(s, 384, Z[1] + F[1] - 12, 'zeilkracht', { k: K.res, w: 700, a: 'end' });
    tekst(s, 384, Z[1] + 22, 'dwarskracht', { k: K.kracht, s: 14, a: 'end' });
    tekst(s, 142, 150, 'voortstuwing', { k: '#1f7a3d', s: 14, a: 'end' });
    // Kracht van het water in Lp: even groot, de andere kant op.
    lijn(s, W[0] - F[0], W[1] - F[1], W[0] - F[0], W[1]); lijn(s, W[0] - F[0], W[1] - F[1], W[0], W[1] - F[1]);
    pijl(s, W[0], W[1], W[0] - F[0], W[1], '#5fb3b3', 5);
    pijl(s, W[0], W[1], W[0], W[1] - F[1], K.muted, 5);
    pijl(s, W[0], W[1], W[0] - F[0], W[1] - F[1], K.lp, 7);
    punt(s, W[0], W[1], K.lp, 7);
    tekst(s, 16, W[1] - 12, 'lateraalkracht', { k: '#2b8585', s: 14, a: 'start' });
    tekst(s, 16, W[1] - F[1] + 26, 'kracht van', { k: K.lp, w: 700, a: 'start' }); tekst(s, 16, W[1] - F[1] + 44, 'het water', { k: K.lp, w: 700, a: 'start' });
    tekst(s, Z[0] + 20, Z[1] + 22, 'Zp', { k: K.res, s: 14, w: 700, a: 'start' }); tekst(s, W[0] - 10, W[1] - 10, 'Lp', { k: K.lp, s: 14, w: 700, a: 'end' });
    tekst(s, 246, W[1] - F[1] + 4, 'weerstand', { k: K.muted, s: 14, a: 'start' });
  };

  /* Vormstabiel en gewichtsstabiel, achteraanzicht met helling. */
  T.stabiliteit = (h) => {
    const s = svg(h, 600, 330, 'Platbodem en kielboot met helling: zwaartekracht in Zw, drijfkracht in D, oprichtend koppel');
    const paneel = (ox, hoek, romp, Zw, D, kop, sub) => {
      titel(s, ox, 28, kop);
      const WL = 150;
      el('rect', { x: ox - 140, y: WL, width: 280, height: 158, fill: K.water, opacity: 0.55 }, s);
      const g = el('g', { transform: `translate(${ox} ${WL}) rotate(${hoek})` }, s);
      romp(g);
      const [zx, zy] = rot(Zw[0], Zw[1], hoek);
      const zw = [ox + zx, WL + zy], d = [ox + D[0], WL + D[1]];
      pijl(s, zw[0], zw[1], zw[0], zw[1] + 75, K.kracht, 5);
      pijl(s, d[0], d[1], d[0], d[1] - 90, K.drijf, 5);
      lijn(s, zw[0], zw[1] - 70, zw[0], zw[1] + 110, K.muted, 1.5, '4 5');
      lijn(s, d[0], d[1] - 110, d[0], d[1] + 70, K.muted, 1.5, '4 5');
      punt(s, zw[0], zw[1], K.kracht, 6); punt(s, d[0], d[1], K.drijf, 6);
      tekst(s, zw[0] - 10, zw[1] + 70, 'Fz', { k: K.kracht, s: 14, a: 'end' });
      tekst(s, d[0] + 10, d[1] - 76, 'Fd', { k: K.drijf, s: 14, a: 'start' });
      tekst(s, zw[0] - 10, zw[1] - 6, 'Zw', { k: K.kracht, s: 13, a: 'end' });
      tekst(s, d[0] + 10, d[1] + 16, 'D', { k: K.drijf, s: 13, a: 'start' });
      const ym = WL + 142;
      maat(s, zw[0], ym, d[0], ym, K.moment, 'arm', { dy: -9 });
      tekst(s, ox, 322, sub, { s: 13, k: K.muted });
    };
    paneel(150, 15, (g) => {
      el('path', { d: 'M-95 -28 L95 -28 L90 22 L-90 22 Z', fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 }, g);
    }, [0, -6], [52, 10], 'Platbodem: vormstabiel', 'D schuift ver naar lij (brede romp)');
    paneel(450, 25, (g) => {
      el('path', { d: 'M-7 34 L7 34 L6 96 L-6 96 Z', fill: '#d9dee8', stroke: K.fg, 'stroke-width': 2 }, g);
      el('ellipse', { cx: 0, cy: 100, rx: 16, ry: 9, fill: '#5b6785', stroke: K.fg, 'stroke-width': 2 }, g);
      el('path', { d: 'M-52 -14 L52 -14 Q48 22 0 36 Q-48 22 -52 -14 Z', fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 }, g);
    }, [0, 60], [16, 14], 'Kielboot: gewichtsstabiel', 'Zw ligt laag, in de kiel');
  };

  /* Bolling: vlak en bol profiel (doorsnede van bovenaf). */
  T.bolling = (h) => {
    const s = svg(h, 580, 220, 'Doorsnede van een vlak en een bol zeil');
    const prof = (ox, diep, kop, sub) => {
      titel(s, ox, 28, kop);
      const x1 = ox - 110, x2 = ox + 110, y = 130;
      lijn(s, x1, y, x2, y, K.muted, 1.5, '4 5');
      el('path', { d: `M${x1} ${y} Q${ox - 20} ${y - diep * 2} ${x2} ${y}`, fill: 'none', stroke: K.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
      punt(s, x1, y, K.fg, 5);
      maat(s, ox - 10, y, ox - 10, y - diep, K.moment, 'diepte', { a: 'start', dx: 10 });
      tekst(s, ox, 180, sub, { s: 13, k: K.muted });
      tekst(s, ox, 198, 'koorde (stippellijn)', { s: 12, k: K.muted });
    };
    prof(140, 14, 'Vlak zeil', 'minder afbuiging: minder kracht');
    prof(430, 40, 'Bol zeil', 'meer afbuiging: meer kracht én weerstand');
  };

  /* Zwaard per koers: halve wind en voor de wind (bovenaanzicht). */
  T.zwaardkoersen = (h) => {
    const s = svg(h, 720, 470, 'Zeilkracht, dwarskracht en lateraalkracht aan de wind, op halve wind en voor de wind, met hoe ver het zwaard erin staat');
    water(s, 720, 0, 470);
    const paneel = (ox, kop, giek, phi, wind, D, sub1, sub2) => {
      titel(s, ox, 26, kop);
      rompBoven(s, ox, 160, 190, 74, 0);
      // Grootzeil: giek vanaf de mast naar lij (rechts), bol naar lij.
      const M = [ox, 118], u = [Math.sin(giek * RAD), Math.cos(giek * RAD)], n = [u[1], -u[0]];
      const E = [M[0] + 84 * u[0], M[1] + 84 * u[1]];
      const Cq = [(M[0] + E[0]) / 2 + 16 * n[0], (M[1] + E[1]) / 2 + 16 * n[1]];
      el('path', { d: `M${M[0]} ${M[1]} Q${Cq[0]} ${Cq[1]} ${E[0]} ${E[1]}`, fill: 'none', stroke: K.fg, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, s);
      el('circle', { cx: M[0], cy: M[1], r: 5, fill: K.fg }, s);
      pijl(s, wind[0], wind[1], wind[2], wind[3], K.schijn, 5);
      tekst(s, wind[4], wind[5], 'wind', { k: K.schijn, s: 13 });
      // Zeilkracht in Zp, ontbonden in voortstuwing en dwarskracht; lateraalkracht in Lp.
      const Zp = [ox + 6, 150], L = 104;
      const F = [L * Math.sin(phi * RAD), -L * Math.cos(phi * RAD)];
      if (Math.abs(F[0]) > 4 && Math.abs(F[1]) > 4) {
        lijn(s, Zp[0] + F[0], Zp[1] + F[1], Zp[0] + F[0], Zp[1], K.muted, 1.5, '4 4');
        lijn(s, Zp[0] + F[0], Zp[1] + F[1], Zp[0], Zp[1] + F[1], K.muted, 1.5, '4 4');
        pijl(s, Zp[0], Zp[1], Zp[0], Zp[1] + F[1], K.hulp, 4);
        pijl(s, Zp[0], Zp[1], Zp[0] + F[0], Zp[1], K.hulp, 4);
        tekst(s, Zp[0] + F[0] / 2 + 4, Zp[1] + 22, 'dwarskracht', { k: K.kracht, s: 12 });
      }
      pijl(s, Zp[0], Zp[1], Zp[0] + F[0], Zp[1] + F[1], K.res, 6);
      punt(s, Zp[0], Zp[1], K.res, 5);
      if (F[0] > 30) tekst(s, ox + 112, Zp[1] + F[1] - 12, 'zeilkracht', { k: K.res, s: 13, a: 'end' });
      else tekst(s, Zp[0] + 10, Zp[1] + F[1] / 2, 'zeilkracht', { k: K.res, s: 13, a: 'start' });
      const Lp = [ox, 176];
      el('rect', { x: ox - 3, y: 166, width: 6, height: 22, rx: 2, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.2 }, s);
      if (Math.abs(F[0]) > 4) {
        pijl(s, Lp[0], Lp[1], Lp[0] - F[0], Lp[1], K.lp, 5);
        tekst(s, ox - 112, Lp[1] + 24, 'lateraal-', { k: K.lp, s: 12, a: 'start' }); tekst(s, ox - 112, Lp[1] + 39, 'kracht', { k: K.lp, s: 12, a: 'start' });
      }
      punt(s, Lp[0], Lp[1], K.lp, 5);
      // Zijaanzicht: hoe ver het zwaard erin staat.
      const WL = 318;
      el('path', { d: `M${ox - 86} ${WL - 12} L${ox + 86} ${WL - 12} L${ox + 80} ${WL + 6} Q${ox} ${WL + 16} ${ox - 74} ${WL + 4} Z`, fill: '#fff', stroke: K.fg, 'stroke-width': 2, 'stroke-linejoin': 'round' }, s);
      lijn(s, ox - 110, WL, ox + 110, WL, '#5b9cc4', 2, null);
      el('rect', { x: ox - 16, y: WL + 8 - (80 - D) * 0.25, width: 14, height: Math.max(8, D + (80 - D) * 0.25), rx: 3, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.5 }, s);
      tekst(s, ox, 300 - 14, 'zijaanzicht', { s: 11, k: K.muted, w: 600 });
      tekst(s, ox, 430, sub1, { s: 13, k: K.fg, w: 700 });
      tekst(s, ox, 450, sub2, { s: 13, k: K.muted });
    };
    paneel(120, 'Aan de wind', 8, 80, [24, 56, 58, 90, 24, 46], 80, 'veel dwarskracht', 'zwaard helemaal naar beneden');
    paneel(360, 'Halve wind', 42, 48, [250, 104, 296, 104, 262, 92], 40, 'minder dwarskracht', 'zwaard half op');
    paneel(600, 'Voor de wind', 82, 0, [520, 262, 520, 214, 520, 280], 6, 'geen dwarskracht', 'zwaard (bijna) op');
  };

  /* Het roer vooruit en achteruit (deinzen): zelfde helmstok, andere stroming, andere kant op. */
  T.roerachteruit = (h) => {
    const s = svg(h, 660, 400, 'Het roer bij vooruit varen en bij achteruit varen: dezelfde stand van de helmstok draait de boot de andere kant op');
    water(s, 660, 0, 400);
    const paneel = (ox, kop, vooruit) => {
      titel(s, ox, 26, kop);
      // Achterschip van bovenaf, voorkant vervaagt.
      el('path', { d: `M${ox - 74} 50 C${ox - 76} 140 ${ox - 70} 200 ${ox - 56} 250 L${ox + 56} 250 C${ox + 70} 200 ${ox + 76} 140 ${ox + 74} 50`, fill: '#fff', stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, s);
      const d = 24, P0 = [ox, 254];
      const u = [Math.sin(d * RAD), Math.cos(d * RAD)];
      lijn(s, P0[0], P0[1], P0[0] - 118 * u[0], P0[1] - 118 * u[1], '#8a5a2b', 6, null);
      tekst(s, ox - 14, 176, 'helmstok', { s: 12, k: '#6b4a1c', a: 'start' });
      tekst(s, ox - 14, 191, 'naar BB', { s: 12, k: '#6b4a1c', a: 'start' });
      lijn(s, P0[0], P0[1], P0[0] + 64 * u[0], P0[1] + 64 * u[1], K.fg, 8, null);
      el('circle', { cx: P0[0], cy: P0[1], r: 4, fill: '#fff', stroke: K.fg, 'stroke-width': 2 }, s);
      // Water langs de boot (ten opzichte van de boot).
      const sy = vooruit ? 1 : -1;
      [[ox - 112, 150], [ox + 112, 150], [ox - 46, 330], [ox + 64, 330]].forEach(([x, y]) => pijl(s, x, y - 22 * sy, x, y + 22 * sy, K.stroom, 3));
      tekst(s, ox + 112, vooruit ? 120 : 190, 'water', { s: 12, k: K.stroom });
      // Vaarrichting.
      pijl(s, ox, vooruit ? 120 : 80, ox, vooruit ? 70 : 130, K.fg, 3);
      tekst(s, ox + 8, 100, vooruit ? 'vooruit' : 'achteruit', { s: 12, k: K.muted, a: 'start' });
      // Kracht op het roer, haaks op het blad, ontbonden.
      const C0 = [P0[0] + 36 * u[0], P0[1] + 36 * u[1]], F = 84;
      const Fv = vooruit ? [-F * Math.cos(d * RAD), F * Math.sin(d * RAD)] : [F * Math.cos(d * RAD), -F * Math.sin(d * RAD)];
      lijn(s, C0[0] + Fv[0], C0[1] + Fv[1], C0[0] + Fv[0], C0[1], K.muted, 1.5, '4 4');
      lijn(s, C0[0] + Fv[0], C0[1] + Fv[1], C0[0], C0[1] + Fv[1], K.muted, 1.5, '4 4');
      pijl(s, C0[0], C0[1], C0[0] + Fv[0], C0[1], K.hulp, 4);
      pijl(s, C0[0], C0[1], C0[0], C0[1] + Fv[1], K.hulp, 4);
      pijl(s, C0[0], C0[1], C0[0] + Fv[0], C0[1] + Fv[1], K.res, 6);
      tekst(s, C0[0] + Fv[0] + (vooruit ? -6 : 6), C0[1] + Fv[1] + (vooruit ? 18 : -8), 'roerkracht', { s: 13, k: K.res, a: vooruit ? 'end' : 'start' });
      tekst(s, C0[0] + Fv[0] / 2, C0[1] + (vooruit ? -10 : 22), 'sturend', { s: 12, k: K.kracht });
      tekst(s, C0[0] + (vooruit ? 10 : -10), C0[1] + Fv[1] + (vooruit ? 6 : 16), 'remmend', { s: 12, k: K.kracht, a: vooruit ? 'start' : 'end' });
      // Wat de boot doet.
      tekst(s, ox, 372, vooruit ? 'achterschip naar BB: de boeg draait naar SB' : 'achterschip naar SB: de boeg draait naar BB', { s: 13, k: K.moment, w: 700 });
      tekst(s, ox, 391, vooruit ? 'het remmende deel wijst naar achteren' : 'het remmende deel wijst naar voren', { s: 12, k: K.muted });
    };
    paneel(160, 'Vooruit', true);
    paneel(470, 'Achteruit (deinzen)', false);
  };

  /* Gennaker hijsen: windendriehoek voor en na (bovenaanzicht, ruime wind). */
  T.gennaker = (h) => {
    const s = svg(h, 600, 330, 'Schijnbare wind voor en na het hijsen van de gennaker');
    water(s, 600, 0, 330);
    const K1 = 15;
    const paneel = (ox, kop, v, sub) => {
      titel(s, ox, 26, kop);
      rompBoven(s, ox + 80, 175, 150, 50, 0);
      pijl(s, ox + 80, 92, ox + 80, 70, K.fg, 3);
      const S0 = [ox - 110, 240];
      const W = [7.07 * K1, -7.07 * K1], Vw = [0, v * K1];
      const A = [S0[0] + W[0], S0[1] + W[1]], B = [A[0] + Vw[0], A[1] + Vw[1]];
      pijl(s, S0[0], S0[1], A[0], A[1], K.werk, 5);
      pijl(s, A[0], A[1], B[0], B[1], K.vaart, 5);
      pijl(s, S0[0], S0[1], B[0], B[1], K.schijn, 7);
      tekst(s, S0[0] + 44, S0[1] - 72, 'werkelijke', { k: K.werk, s: 13, a: 'end' });
      tekst(s, S0[0] + 44, S0[1] - 56, 'wind', { k: K.werk, s: 13, a: 'end' });
      tekst(s, A[0] + 8, A[1] + v * K1 / 2 + 4, 'vaartwind', { k: K.vaart, s: 13, a: 'start' });
      tekst(s, S0[0] + 4, S0[1] + 24, 'schijnbare wind', { k: K.schijn, s: 13, a: 'start' });
      tekst(s, ox, 308, sub, { s: 13, k: K.muted });
    };
    paneel(150, 'Voor het hijsen', 3, 'boot langzamer: schijnbare wind ruimer');
    paneel(450, 'Na het hijsen', 7, 'boot sneller: schijnbare wind voorlijker');
  };

  /* Halve wind met het zwaard heel en half neer: even veel lateraalkracht, iets meer drift. */
  T.zwaardhalf = (h) => {
    const s = svg(h, 400, 340, 'Twee zwaardboten van bovenaf op halve wind. De lateraalkracht is even groot. Met het zwaard heel neer is de drift 3 graden, met het zwaard half op 5 graden');
    water(s, 400, 0, 340);
    lijn(s, 200, 12, 200, 328, '#fff', 3, null);
    const paneel = (ox, half, drift, kop, sub) => {
      titel(s, ox, 24, kop);
      pijl(s, ox - 90, 66, ox - 50, 66, K.werk, 4); tekst(s, ox - 90, 54, 'wind', { k: K.werk, s: 14, a: 'start' });
      const cy = 206, L = 150;
      const b = bootBoven(s, ox, cy, L, { giek: 42, zwaard: false });
      // Het zwaard onder de boot: half op draait het naar achteren, dus Lp schuift mee.
      const top = cy - L * 0.108, len = half ? 48 : 24;
      el('rect', { x: ox - 3.5, y: top, width: 7, height: len, rx: 3, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }, s);
      const lp = [ox, top + len / 2 + 3], F = 60;
      // Koers (streepjes) en vaarrichting (groen), vanaf de boeg.
      const boeg = [ox, cy - L / 2], ver = 92, a = drift * RAD;
      lijn(s, boeg[0], boeg[1], boeg[0], boeg[1] - ver, K.fg, 2, '5 5');
      pijl(s, boeg[0], boeg[1], boeg[0] + Math.sin(a) * ver, boeg[1] - Math.cos(a) * ver, K.vaart, 3);
      tekst(s, ox + 20, 62, `drift ${drift}°`, { k: K.vaart, s: 14, a: 'start' });
      pijl(s, b.zp[0], b.zp[1], b.zp[0] + F, b.zp[1], K.kracht, 4.5);
      pijl(s, lp[0], lp[1], lp[0] - F, lp[1], K.lp, 4.5);
      punt(s, b.zp[0], b.zp[1], K.kracht, 5); punt(s, lp[0], lp[1], K.lp, 5);
      tekst(s, ox + 90, b.zp[1] - 29, 'dwars-', { k: K.kracht, s: 14, a: 'end' }); tekst(s, ox + 90, b.zp[1] - 13, 'kracht', { k: K.kracht, s: 14, a: 'end' });
      tekst(s, ox - 33, lp[1] + 24, 'lateraal-', { k: K.lp, s: 14, a: 'end' });
      tekst(s, ox - 33, lp[1] + 40, 'kracht', { k: K.lp, s: 14, a: 'end' });
      tekst(s, ox + 7, lp[1] + 20, 'Lp', { k: K.lp, s: 14, a: 'start' });
      tekst(s, ox, 306, sub[0], { s: 14, k: K.muted }); tekst(s, ox, 325, sub[1], { s: 14, k: K.muted });
    };
    paneel(103, false, 3, 'Zwaard heel neer', ['blad diep in het water:', 'weinig drift']);
    paneel(303, true, 5, 'Zwaard half op', ['blad schuin omhoog:', 'iets meer drift']);
  };

  /* Afkruisen of recht voor de wind: twee snelheden van een Topaz bij 6 kn wind (AHM.equilibrium: 3,5 kn op 180°, 5,8 kn op 135°). */
  T.afkruisvector = (h) => {
    const s = svg(h, 400, 350, 'Twee snelheidspijlen vanuit hetzelfde punt: recht voor de wind 3,5 knopen, schuin op 135 graden 5,8 knopen. De schuine pijl komt 4,1 knopen van de wind af, dus verder omlaag');
    water(s, 400, 0, 350);
    const S = 50, O = [122, 84], c = Math.SQRT1_2;
    const A = [O[0], O[1] + 3.5 * S], B = [O[0] + 5.8 * S * c, O[1] + 5.8 * S * c], x0 = 42;
    pijl(s, 24, 22, 24, 74, K.werk, 5); tekst(s, 38, 40, 'wind 6 kn', { k: K.werk, s: 14, a: 'start' });
    // Boten op de plek waar ze na dezelfde tijd zijn.
    const boot = (x, y, hoek) => { const g = el('g', { transform: `translate(${x} ${y}) rotate(${hoek}) scale(0.32)` }, s); catBoven(g, 0, 0); };
    lijn(s, x0, O[1], O[0], O[1], K.muted, 1.5, '4 5');
    lijn(s, x0, B[1], B[0], B[1], K.muted, 2, '6 5');
    lijn(s, O[0], A[1], O[0], B[1], K.muted, 1.5, '4 5');
    boot(A[0], A[1], 180); boot(B[0], B[1], 135);
    pijl(s, O[0], O[1], A[0], A[1], K.vaart, 6);
    pijl(s, O[0], O[1], B[0], B[1], K.vaart, 6);
    punt(s, O[0], O[1], K.fg, 6);
    maat(s, x0, O[1], x0, B[1], K.fg);
    tekst(s, O[0] - 12, O[1] + 80, '3,5 kn', { k: K.vaart, s: 16, a: 'end' });
    tekst(s, O[0] + 120, O[1] + 92, '5,8 kn', { k: K.vaart, s: 16, a: 'start' });
    tekst(s, 20, B[1] + 28, '4,1 kn van', { s: 14, a: 'start' });
    tekst(s, 20, B[1] + 46, 'de wind af', { s: 14, a: 'start' });
  };

  /* ---------- Toepassing kielboot (Polyvalk) ---------- */

  // Achteraanzicht van een Valk: brede romp met ronde kim, smalle kiel, mast.
  function valkAchter(g, metKuip, metKiel = true) {
    lijn(g, 0, -22, 0, -108, K.fg, 3.5, null);   // korter dan echt, zodat hij bij elke helling in beeld blijft
    if (metKiel) el('path', { d: 'M-8 26 L8 26 L5 82 L-5 82 Z', fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 2 }, g);
    el('path', { d: 'M-72 -22 L72 -22 Q70 16 34 28 L-34 28 Q-70 16 -72 -22 Z', fill: '#fff', stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    if (metKuip) el('rect', { x: -52, y: -24, width: 104, height: 6, fill: '#e3ebf3', stroke: K.muted, 'stroke-width': 1 }, g);
  }

  /* Stabiliteit door de kiel: de Valk bij weinig, meer en veel helling. */
  T.kielstabiel = (h) => {
    const s = svg(h, 660, 360, 'Achteraanzicht van een Valk bij 15, 45 en 75 graden helling, met zwaartepunt, drukkingspunt en arm');
    const WL = 160;
    const paneel = (ox, hoek, Dx, kop, r1, r2) => {
      titel(s, ox, 26, kop);
      const g = el('g', { transform: `translate(${ox} ${WL}) rotate(${hoek})` }, s);
      valkAchter(g, true);
      el('rect', { x: ox - 108, y: WL, width: 216, height: 150, fill: K.water, opacity: 0.4 }, s);
      lijn(s, ox - 108, WL, ox + 108, WL, '#5b9cc4', 2, null);
      const [zx, zy] = rot(0, 22, hoek);          // Zw laag, door de kiel
      const zw = [ox + zx, WL + zy], d = [ox + Dx, WL + 14];
      pijl(s, zw[0], zw[1], zw[0], zw[1] + 62, K.kracht, 5);
      pijl(s, d[0], d[1], d[0], d[1] - 72, K.drijf, 5);
      punt(s, zw[0], zw[1], K.kracht, 6); punt(s, d[0], d[1], K.drijf, 6);
      tekst(s, zw[0] - 9, zw[1] - 6, 'Zw', { k: K.kracht, s: 13, a: 'end' });
      tekst(s, d[0] + 9, d[1] + 16, 'D', { k: K.drijf, s: 13, a: 'start' });
      const ym = WL + 104;
      lijn(s, zw[0], zw[1], zw[0], ym, K.muted, 1.5, '4 5');
      lijn(s, d[0], d[1], d[0], ym, K.muted, 1.5, '4 5');
      maat(s, zw[0], ym, d[0], ym, K.moment, 'arm', { dy: 20 });
      tekst(s, ox, 326, r1, { s: 13, k: K.muted });
      tekst(s, ox, 344, r2, { s: 13, k: K.muted });
    };
    paneel(110, 15, 44, '15° helling', 'vooral de brede romp:', 'D schuift ver naar lij');
    paneel(330, 45, 40, '45° helling', 'de kiel zwaait naar loef:', 'Zw schuift mee, arm blijft groot');
    paneel(550, 75, 26, '75° helling', 'nog steeds oprichtend,', 'maar de open kuip loopt vol');
  };

  /* Een Valk zonder en met kiel, allebei 65 graden scheef. In het stabiliteitslab (v6-2.js) is de arm zonder kiel daar bijna op. */
  T.kielweg = (h) => {
    const s = svg(h, 640, 360, 'Achteraanzicht van een Valk bij 65 graden helling. Zonder kiel ligt het zwaartepunt hoog en is de arm bijna nul, met kiel ligt het laag aan de loefkant en is de arm groot');
    const WL = 150, HK = 65, G = 1.25;   // G: boot en punten wat groter dan bij kielstabiel
    const paneel = (ox, metKiel, zwY, kop, r1, r2) => {
      titel(s, ox, 26, kop);
      pijl(s, ox - 138, 62, ox - 88, 62, K.werk, 5); tekst(s, ox - 138, 48, 'wind', { k: K.werk, s: 15, a: 'start' });
      const g = el('g', { transform: `translate(${ox} ${WL}) rotate(${HK}) scale(${G})` }, s);
      valkAchter(g, true, metKiel);
      el('rect', { x: ox - 142, y: WL, width: 284, height: 142, fill: K.water, opacity: 0.4 }, s);
      lijn(s, ox - 142, WL, ox + 142, WL, '#5b9cc4', 2, null);
      const [zx, zy] = rot(0, zwY * G, HK);
      const zw = [ox + zx, WL + zy], d = [ox + 32 * G, WL + 16 * G], ym = WL + 114;
      lijn(s, zw[0], zw[1], zw[0], ym, K.muted, 1.5, '4 5');
      lijn(s, d[0], d[1], d[0], ym, K.muted, 1.5, '4 5');
      pijl(s, zw[0], zw[1], zw[0], zw[1] + 74, K.kracht, 5);
      pijl(s, d[0], d[1], d[0], d[1] - 84, K.drijf, 5);
      punt(s, zw[0], zw[1], K.kracht, 6); punt(s, d[0], d[1], K.drijf, 6);
      tekst(s, zw[0] + (metKiel ? 11 : -11), zw[1] + (metKiel ? 20 : -4), 'Zw', { k: K.kracht, s: 15, a: metKiel ? 'start' : 'end' });
      tekst(s, zw[0] - 11, zw[1] + 70, 'Fz', { k: K.kracht, s: 15, a: 'end' });
      tekst(s, d[0] + 11, d[1] + 18, 'D', { k: K.drijf, s: 15, a: 'start' });
      tekst(s, d[0] + 11, d[1] - 72, 'Fd', { k: K.drijf, s: 15, a: 'start' });
      maat(s, zw[0], ym, d[0], ym, K.moment);
      tekst(s, (zw[0] + d[0]) / 2, ym + 22, metKiel ? 'arm' : 'arm bijna nul', { k: K.moment, s: 15 });
      tekst(s, ox, 322, r1, { s: 14, k: K.muted });
      tekst(s, ox, 342, r2, { s: 14, k: K.muted });
    };
    paneel(160, false, -27, 'Zonder kiel', 'Zw ligt hoog en schuift naar lij:', 'nog iets verder en hij slaat om');
    paneel(480, true, 22, 'Met kiel', 'Zw ligt laag en zwaait naar loef:', 'de boot komt terug');
  };

  /* Het roer van bovenaf: roerkracht ontbonden, kleine en grote uitslag. */
  T.roerkracht = (h) => {
    const s = svg(h, 620, 310, 'Roer van bovenaf bij een kleine en een grote roeruitslag, met de roerkracht ontbonden in een sturend en een remmend deel');
    water(s, 620, 0, 310);
    const paneel = (ox, hoek, F, los, kop, sub) => {
      titel(s, ox, 26, kop);
      // achterschip: spiegel bovenin, boeg buiten beeld omhoog
      el('path', { d: `M${ox - 70} 40 L${ox - 64} 110 Q${ox} 124 ${ox + 64} 110 L${ox + 70} 40`, fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 }, s);
      tekst(s, ox, 58, '↑ boeg', { s: 12, k: K.muted });
      // stroming langs de boot (van voor naar achter = naar beneden)
      [-90, 90].forEach((dx) => pijl(s, ox + dx, 60, ox + dx, 110, K.stroom, 3));
      // roerblad om de roerkoning
      const P0 = [ox, 130], c = 80;
      const T2 = [P0[0] + Math.sin(hoek * RAD) * c, P0[1] + Math.cos(hoek * RAD) * c];
      lijn(s, P0[0], P0[1], T2[0], T2[1], K.fg, 9, null);
      punt(s, P0[0], P0[1], K.fg, 5);
      // helmstok naar de andere kant
      lijn(s, P0[0], P0[1], P0[0] - Math.sin(hoek * RAD) * 70, P0[1] - Math.cos(hoek * RAD) * 70, '#8a6a3a', 5, null);
      tekst(s, ox - (los ? -4 : 0), 92, 'helmstok', { s: 12, k: '#6b4a1c', a: 'start' });
      if (los) {
        [[24, 30], [40, 52], [18, 66]].forEach(([dx, dy], i) => {
          let d = '';
          for (let t = 0; t <= 30; t++) {
            const a = t * 0.4 + i, r = 2 + t * 0.35;
            d += (t ? 'L' : 'M') + (T2[0] + dx + r * Math.cos(a)).toFixed(1) + ' ' + (P0[1] + dy + r * Math.sin(a)).toFixed(1);
          }
          el('path', { d, fill: 'none', stroke: K.stroom, 'stroke-width': 1.8 }, s);
        });
        tekst(s, ox + 146, P0[1] + 108, 'stroming laat los', { s: 12, k: K.muted, a: 'end' });
      }
      // roerkracht haaks op het blad, in het midden van het blad
      const M = [(P0[0] + T2[0]) / 2, (P0[1] + T2[1]) / 2];
      const n = [-Math.cos(hoek * RAD), Math.sin(hoek * RAD)];
      const E = [M[0] + n[0] * F, M[1] + n[1] * F];
      lijn(s, E[0], E[1], E[0], M[1], K.muted, 2, '6 5');
      lijn(s, E[0], E[1], M[0], E[1], K.muted, 2, '6 5');
      pijl(s, M[0], M[1], E[0], E[1], K.res, 6);
      pijl(s, M[0], M[1], E[0], M[1], K.kracht, 5);
      pijl(s, M[0], M[1], M[0], E[1], K.muted, 5);
      tekst(s, E[0] - 6, E[1] + 4, 'roerkracht', { k: K.res, s: 13, a: 'end' });
      tekst(s, E[0] - 6, M[1] - 8, 'sturend', { k: K.kracht, s: 13, a: 'end' });
      tekst(s, M[0] + 10, E[1] + 4, 'remmend', { k: K.muted, s: 13, a: 'start' });
      tekst(s, ox, 296, sub, { s: 13, k: K.muted });
    };
    paneel(160, 15, 80, false, 'Kleine roeruitslag', 'veel sturend, weinig remmend');
    paneel(460, 40, 70, true, 'Grote roeruitslag', 'roerkracht kleiner, het meeste remt');
  };

  /* Aangehangen en doorgestoken roer: zelfde kracht, andere arm tot het draaipunt. */
  T.roerarm = (h) => {
    const s = svg(h, 620, 400, 'Bovenaanzicht van twee boten: het aangehangen roer zit verder van het draaipunt dan het doorgestoken roer');
    water(s, 620, 0, 400);
    const paneel = (ox, roerY, kop, sub) => {
      titel(s, ox, 24, kop);
      const cy = 190, L = 260;
      rompBoven(s, ox, cy, L, 96, 0);
      const Dp = [ox, cy - 20];
      punt(s, Dp[0], Dp[1], K.moment, 7);
      tekst(s, Dp[0] + 12, Dp[1] + 5, 'Dp', { k: K.moment, s: 14, w: 700, a: 'start' });
      el('rect', { x: ox - 5, y: roerY - 22, width: 10, height: 44, rx: 3, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.5 }, s);
      pijl(s, ox, roerY, ox + 74, roerY, K.kracht, 5);
      tekst(s, ox + 82, roerY + 5, 'sturend', { k: K.kracht, s: 13, a: 'start' });
      lijn(s, ox - 70, roerY, ox + 74, roerY, K.kracht, 1.5, '6 6');
      maat(s, ox - 62, Dp[1], ox - 62, roerY, K.moment, 'arm', { a: 'end', dx: -10 });
      lijn(s, ox - 70, Dp[1], ox, Dp[1], K.muted, 1.5, '4 5');
      tekst(s, ox, 384, sub, { s: 13, k: K.muted });
    };
    paneel(160, 338, 'Aangehangen roer', 'aan de spiegel: lange arm');
    paneel(460, 292, 'Doorgestoken roer', 'onder de romp: kortere arm');
  };

  /* Na de overstag: in één keer strak tegenover geleidelijk aantrekken. */
  T.overstag = (h) => {
    const s = svg(h, 640, 300, 'Doorsnede van het zeil vlak na de overstag: in één keer strak laat de stroming los, geleidelijk aangetrokken blijft ze langs het zeil');
    const paneel = (ox, strak, kop, r1, r2) => {
      titel(s, ox, 24, kop);
      const x0 = ox - 120;
      // zeil: strak = grote hoek met de wind
      const eind = strak ? [ox + 70, 210] : [ox + 110, 150];
      el('path', { d: `M${x0 + 60} 120 Q${(x0 + 60 + eind[0]) / 2} ${strak ? 120 : 96} ${eind[0]} ${eind[1]}`, fill: 'none', stroke: K.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
      punt(s, x0 + 60, 120, K.fg, 5);
      // aanstroming
      [70, 140, 200].forEach((y) => pijl(s, x0 - 10, y, x0 + 30, y + 6, K.stroom, 3));
      if (strak) {
        // lij: stroming laat los, wervels
        el('path', { d: `M${x0 + 30} 92 C ${x0 + 90} 84, ${ox - 10} 80, ${ox + 40} 70`, fill: 'none', stroke: K.stroom, 'stroke-width': 2.5 }, s);
        [[ox + 20, 130], [ox + 50, 160], [ox - 10, 118]].forEach(([x, y], i) => {
          let d = '';
          for (let t = 0; t <= 34; t++) {
            const a = t * 0.38 + i, r = 3 + t * 0.4;
            d += (t ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1);
          }
          el('path', { d, fill: 'none', stroke: K.stroom, 'stroke-width': 1.8 }, s);
        });
        tekst(s, ox + 60, 112, 'wervels aan lij', { s: 12, k: K.muted, a: 'start' });
      } else {
        el('path', { d: `M${x0 + 30} 100 C ${x0 + 90} 86, ${ox} 82, ${ox + 120} 128`, fill: 'none', stroke: K.stroom, 'stroke-width': 2.5 }, s);
        el('path', { d: `M${x0 + 30} 140 C ${x0 + 90} 128, ${ox} 120, ${ox + 120} 166`, fill: 'none', stroke: K.stroom, 'stroke-width': 2.5 }, s);
        tekst(s, ox + 40, 190, 'stroming blijft langs het zeil', { s: 12, k: K.muted });
      }
      tekst(s, ox, 262, r1, { s: 13, k: K.muted });
      tekst(s, ox, 280, r2, { s: 13, k: K.muted });
    };
    paneel(160, true, 'In één keer strak', 'aanvalshoek te groot: overtrokken', 'weinig lift, veel weerstand en helling');
    paneel(480, false, 'Geleidelijk aantrekken', 'stroming legt zich aan: liftprofiel', 'boot komt op snelheid, dan pas strak');
    tekst(s, 30, 300 - 4, 'wind →', { s: 12, k: K.schijn, a: 'start' });
  };

  /* Spinnaker en gennaker van bovenaf. */
  T.spigen = (h) => {
    const s = svg(h, 620, 360, 'Bovenaanzicht: spinnaker met spinnakerboom aan de loefkant, gennaker met de hals vast op de neus');
    water(s, 620, 0, 360);
    const paneel = (ox, spi, kop, r1, r2) => {
      titel(s, ox, 24, kop);
      const cy = 210;
      rompBoven(s, ox, cy, 190, 66, 0);
      const mast = [ox, cy - 30];
      punt(s, mast[0], mast[1], K.fg, 5);
      // grootzeil uit naar stuurboord (lij), wind van bakboord achter
      lijn(s, mast[0], mast[1], mast[0] + 70, mast[1] + 70, K.fg, 4, null);
      if (spi) {
        const boom = [ox - 78, cy - 92];
        lijn(s, mast[0], mast[1], boom[0], boom[1], '#8a6a3a', 5, null);
        const schoot = [ox + 92, cy - 70];
        el('path', { d: `M${boom[0]} ${boom[1]} Q${ox} ${cy - 210} ${schoot[0]} ${schoot[1]}`, fill: '#fde9d9', 'fill-opacity': 0.8, stroke: K.werk, 'stroke-width': 4 }, s);
        tekst(s, boom[0] - 30, boom[1] + 22, 'spinnakerboom', { s: 12, k: '#8a6a3a', a: 'start' });
        tekst(s, ox, cy - 168, 'symmetrisch', { s: 13, k: K.werk });
      } else {
        const neus = [ox, cy - 95], spriet = [ox, cy - 135];
        lijn(s, neus[0], neus[1], spriet[0], spriet[1], '#8a6a3a', 5, null);
        const schoot = [ox + 96, cy - 40];
        el('path', { d: `M${spriet[0]} ${spriet[1]} Q${ox + 40} ${cy - 200} ${schoot[0]} ${schoot[1]}`, fill: '#fde9d9', 'fill-opacity': 0.8, stroke: K.werk, 'stroke-width': 4 }, s);
        tekst(s, spriet[0] - 8, spriet[1] + 4, 'gennakerboom', { s: 12, k: '#8a6a3a', a: 'end' });
        tekst(s, ox + 60, cy - 166, 'asymmetrisch', { s: 13, k: K.werk });
      }
      pijl(s, ox - 150, cy + 80, ox - 110, cy + 40, K.schijn, 5);
      tekst(s, ox - 150, cy + 100, 'wind', { s: 12, k: K.schijn, a: 'start' });
      tekst(s, ox, 334, r1, { s: 13, k: K.muted });
      tekst(s, ox, 352, r2, { s: 13, k: K.muted });
    };
    paneel(160, true, 'Spinnaker', 'boom aan de loefkant, naar achteren', 'te draaien: ook recht voor de wind');
    paneel(460, false, 'Gennaker', 'hals vast op de neus', 'halve tot ruime wind, niet recht voor de wind');
  };

  /* Nat oppervlak van een Valk: bemanning achterin of naar voren. */
  T.natoppervlak = (h) => {
    const s = svg(h, 620, 330, 'Zijaanzicht van een Valk: met de bemanning achterin sleept de spiegel, naar voren komt de spiegel vrij');
    const paneel = (ox, trim, kop, r1, r2) => {
      titel(s, ox, 24, kop);
      const WL = 170;
      const g = el('g', { transform: `translate(${ox} ${WL + 8}) rotate(${trim})` }, s);
      // romp: spiegel links (achter), boeg rechts
      el('path', { d: 'M-118 -30 L120 -30 Q128 -28 132 -34 L118 6 Q96 20 40 22 L-90 22 Q-114 18 -118 -4 Z', fill: '#fff', stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M-10 22 L22 22 L14 74 L-4 74 Z', fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 2 }, g);
      lijn(g, 30, -30, 30, -120, K.fg, 3, null);
      // bemanning
      const cx = trim < 0 ? -80 : 0;
      zitter(g, cx, -28); zitter(g, cx + 26, -28);
      el('rect', { x: ox - 145, y: WL, width: 290, height: 110, fill: K.water, opacity: 0.4 }, s);
      lijn(s, ox - 145, WL, ox + 145, WL, '#5b9cc4', 2, null);
      tekst(s, ox - 140, WL + 66, 'spiegel', { s: 12, k: K.muted, a: 'start' });
      tekst(s, ox + 140, WL + 66, 'boeg', { s: 12, k: K.muted, a: 'end' });
      tekst(s, ox, 300, r1, { s: 13, k: K.muted });
      tekst(s, ox, 318, r2, { s: 13, k: K.muted });
    };
    paneel(160, -6, 'Bemanning achterin', 'de spiegel sleept door het water:', 'groot nat oppervlak, veel wrijving');
    paneel(460, 3, 'Bemanning naar voren', 'de spiegel komt vrij:', 'kleiner nat oppervlak, minder wrijving');
  };

  /* ---------- Toepassing catamaran (Topaz 16) ---------- */

  // Cat van bovenaf, boeg omhoog: twee smalle rompen en een trampoline. zwaar: -1 loef (links), 1 lij (rechts), 0 geen.
  function catBoven(p, cx, cy, zwaar = 0) {
    const g = el('g', {}, p);
    el('rect', { x: cx - 44, y: cy - 44, width: 88, height: 84, fill: '#f3ead2', stroke: K.muted, 'stroke-width': 1.5 }, g);
    [-1, 1].forEach((k) => {
      const r = rompBoven(g, cx + k * 48, cy, 190, 26, 0);
      if (zwaar === k) r.firstChild.setAttribute('fill', '#9fc2e0');
    });
    punt(g, cx, cy - 34, K.fg, 5);
    return g;
  }

  /* Sturen met helling op een cat: de romp die het diepst ligt, remt het meest. */
  T.cathelling = (h) => {
    const s = svg(h, 640, 380, 'Catamaran van bovenaf: bij lijhelling remt de lijromp en valt de boot af, bij loefhelling remt de loefromp en loeft de boot op');
    water(s, 640, 0, 380);
    pijl(s, 40, 70, 96, 70, K.werk, 5); tekst(s, 40, 56, 'wind', { k: K.werk, s: 14, a: 'start' });
    const paneel = (ox, k, kop, r1, r2) => {
      titel(s, ox, 30, kop);
      catBoven(s, ox, 190, k);
      tekst(s, ox - 48, 312, 'loef', { s: 12, k: K.muted }); tekst(s, ox + 48, 312, 'lij', { s: 12, k: K.muted });
      // voortstuwing bij de mast (iets naar lij), weerstand in de zware romp
      const vx = ox;
      pijl(s, vx, 150, vx, 80, K.res, 6); tekst(s, vx, 176, 'voortstuwing', { k: K.res, s: 12 });
      const wx = ox + k * 48;
      pijl(s, wx, 214, wx, 284, K.kracht, 6); tekst(s, wx + (k > 0 ? 10 : -10), 280, 'weerstand', { k: K.kracht, s: 13, a: k > 0 ? 'start' : 'end' });
      lijn(s, vx, 60, vx, 320, K.muted, 1.5, '4 5'); lijn(s, wx, 60, wx, 320, K.muted, 1.5, '4 5');
      // draairichting: lij zwaar = met de klok mee (afvallen), loef zwaar = tegen de klok in (oploeven)
      if (k > 0) boog(s, ox, 190, 118, -120, -70); else boog(s, ox, 190, 118, -60, -110);
      tekst(s, ox, 346, r1, { s: 13, k: K.muted }); tekst(s, ox, 364, r2, { s: 13, k: K.muted });
    };
    paneel(190, 1, 'Lijhelling', 'de lijromp ligt diep en remt:', 'de boot draait daarheen, valt af');
    paneel(470, -1, 'Loefhelling', 'de loefromp ligt diep en remt:', 'de boot draait daarheen, loeft op');
  };

  // Cat van achteren in lokale coördinaten: rompen op x = ±70, waterlijn y = 0.
  function catAchter(g) {
    lijn(g, -70, -18, 70, -18, K.fg, 5, null);
    lijn(g, 0, -18, 0, -175, K.fg, 3.5, null);
    el('path', { d: 'M2 -170 L2 -26 L46 -30 Z', fill: K.zeil, stroke: K.fg, 'stroke-width': 1.5 }, g);
    [-70, 70].forEach((x) => {
      el('path', { d: `M${x - 13} -24 L${x + 13} -24 Q${x + 15} 6 ${x} 22 Q${x - 15} 6 ${x - 13} -24 Z`, fill: '#fff', stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
      el('path', { d: `M${x - 3} 20 L${x + 3} 20 L${x} 32 Z`, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.2 }, g);
    });
  }

  /* Stabiliteit en omslaan: van twee rompen in het water tot voorbij het kenterpunt. */
  T.catomslaan = (h) => {
    const s = svg(h, 690, 380, 'Catamaran van achteren bij weinig helling, met een vliegende loefromp en bij het kenterpunt, met zwaartepunt, drukkingspunt en arm');
    const WL = 230, ZW = [-25, -45];
    const paneel = (ox, hoek, Dloc, kop, r1, r2) => {
      titel(s, ox, 26, kop);
      el('rect', { x: ox - 110, y: WL, width: 220, height: 110, fill: K.water, opacity: 0.4 }, s);
      lijn(s, ox - 110, WL, ox + 110, WL, '#5b9cc4', 2, null);
      const lee = [ox + 50, WL];
      const g = el('g', { transform: `translate(${lee[0]} ${lee[1]}) rotate(${hoek}) translate(-70 0)` }, s);
      catAchter(g);
      const [zx, zy] = rot(ZW[0] - 70, ZW[1], hoek);
      const zw = [lee[0] + zx, lee[1] + zy];
      const d = [ox + Dloc, WL + 10];
      pijl(s, zw[0], zw[1], zw[0], zw[1] + 70, K.kracht, 5);
      pijl(s, d[0], d[1], d[0], d[1] - 80, K.drijf, 5);
      punt(s, zw[0], zw[1], K.kracht, 6); punt(s, d[0], d[1], K.drijf, 6);
      tekst(s, zw[0] - 9, zw[1] - 6, 'Zw', { k: K.kracht, s: 13, a: 'end' });
      tekst(s, d[0] + 9, d[1] + 18, 'D', { k: K.drijf, s: 13, a: 'start' });
      const ym = WL + 72;
      lijn(s, zw[0], zw[1], zw[0], ym, K.muted, 1.5, '4 5');
      lijn(s, d[0], d[1], d[0], ym, K.muted, 1.5, '4 5');
      if (Math.abs(zw[0] - d[0]) > 6) maat(s, zw[0], ym, d[0], ym, K.moment, 'arm', { dy: 20 });
      else tekst(s, d[0], ym + 20, 'arm = 0', { k: K.moment, s: 14 });
      tekst(s, ox, 352, r1, { s: 13, k: K.muted }); tekst(s, ox, 370, r2, { s: 13, k: K.muted });
    };
    paneel(120, 0, -20, 'Beide rompen erin', 'D tussen de rompen:', 'kleine arm, licht verschuifbaar');
    paneel(345, 8, 50, 'Loefromp komt los', 'alle drijfkracht in de lijromp:', 'arm het grootst');
    paneel(570, 61, 50, 'Kenterpunt', 'Zw recht boven D: arm 0.', 'Verder en de cat slaat om');
  };

  /* Pitchpolen: de boeg steekt in, de zeilkracht hoog en de weerstand laag maken een koprol. */
  T.pitchpolen = (h) => {
    const s = svg(h, 400, 330, 'Zijaanzicht van een catamaran waarvan de boeg insteekt: voortstuwing hoog in de zeilen, weerstand laag bij de boeg, samen een koppel dat de boot over de kop draait');
    const WL = 226;
    const g = el('g', { transform: `translate(176 ${WL}) rotate(12)` }, s);
    lijn(g, 24, -12, 24, -176, K.fg, 4, null);
    el('path', { d: 'M20 -172 L20 -24 L-92 -20 Q-54 -100 20 -172 Z', fill: K.zeil, stroke: K.fg, 'stroke-width': 2 }, g);
    el('path', { d: 'M28 -158 L28 -26 L112 -14 Z', fill: K.zeil, stroke: K.fg, 'stroke-width': 2 }, g);
    el('path', { d: 'M-142 -12 L112 -12 Q144 -10 156 -2 Q142 14 104 17 L-126 14 Q-142 8 -142 -12 Z', fill: '#fff', stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    zitter(g, -118, -12);
    el('rect', { x: 0, y: WL, width: 400, height: 104, fill: K.water, opacity: 0.45 }, s);
    lijn(s, 0, WL, 400, WL, '#5b9cc4', 2, null);
    const zp = [190, 128], bw = [318, 262];
    lijn(s, zp[0], zp[1], 372, zp[1], K.muted, 1.5, '4 5'); lijn(s, 196, bw[1], 372, bw[1], K.muted, 1.5, '4 5');
    pijl(s, zp[0], zp[1], zp[0] + 104, zp[1], K.res, 7); punt(s, zp[0], zp[1], K.res, 7);
    pijl(s, bw[0], bw[1], bw[0] - 104, bw[1], K.kracht, 6); punt(s, bw[0], bw[1], K.kracht, 6);
    tekst(s, 392, zp[1] - 14, 'voortstuwing', { k: K.res, s: 14, a: 'end' });
    tekst(s, 392, bw[1] + 28, 'weerstand bij de boeg', { k: K.kracht, s: 14, a: 'end' });
    maat(s, 366, zp[1], 366, bw[1], K.moment); tekst(s, 356, 176, 'arm', { k: K.moment, s: 14, a: 'end' });
    boog(s, 292, 56, 40, -150, -20); tekst(s, 292, 82, 'koppel', { k: K.moment, s: 14 });
  };

  /* Driftbeperking zonder zwaard: de smalle, diepe rompen met de scheg, en de roeren. */
  T.catdrift = (h) => {
    const s = svg(h, 620, 400, 'Doorsnede van een catamaran zonder zwaard: de smalle diepe rompen met een kielstrook houden de boot zijwaarts tegen');
    const WL = 236;
    el('rect', { x: 0, y: WL, width: 620, height: 164, fill: K.water, opacity: 0.4 }, s);
    lijn(s, 0, WL, 620, WL, '#5b9cc4', 2, null);
    const g = el('g', { transform: `translate(300 ${WL}) scale(1.2)` }, s);
    catAchter(g);
    pijl(s, 60, 60, 150, 60, K.werk, 5); tekst(s, 60, 48, 'wind', { k: K.werk, s: 14, a: 'start' });
    // dwarskracht van het zeil naar lij (rechts), lateraalkracht van het water naar loef (links)
    pijl(s, 304, 120, 430, 120, K.res, 6); tekst(s, 438, 125, 'dwarskracht', { k: K.res, s: 14, a: 'start' });
    [216, 384].forEach((x) => pijl(s, x + 20, WL + 26, x - 60, WL + 26, K.lp, 5));
    tekst(s, 300, WL + 84, 'lateraalkracht op beide rompen en de kielstroken', { k: K.lp, s: 14 });
    tekst(s, 300, 372, 'Lange, smalle rompen met een V-vorm onder water en een kielstrook;', { s: 13, k: K.muted });
    tekst(s, 300, 390, 'de roeren helpen een beetje mee.', { s: 13, k: K.muted });
  };

  /* Masttrim: mast rechtop of naar achteren, zeilpunt t.o.v. draaipunt. */
  T.mastrake = (h) => {
    let dpX = null;
    const s = svg(h, 660, 340, 'Zijaanzicht van een catamaran met de mast rechtop en met de mast naar achteren: het zeilpunt schuift naar achter het draaipunt');
    const WL = 250;
    const paneel = (ox, rake, kop, r1, r2) => {
      titel(s, ox, 24, kop);
      el('rect', { x: ox - 150, y: WL, width: 300, height: 60, fill: K.water, opacity: 0.4 }, s);
      el('path', { d: `M${ox - 140} ${WL - 12} L${ox + 120} ${WL - 12} Q${ox + 146} ${WL - 10} ${ox + 150} ${WL - 2} Q${ox + 130} ${WL + 12} ${ox + 100} ${WL + 14} L${ox - 132} ${WL + 12} Q${ox - 140} ${WL + 6} ${ox - 140} ${WL - 12} Z`, fill: '#fff', stroke: K.fg, 'stroke-width': 2.5 }, s);
      const foot = [ox + 10, WL - 14];
      const top = [foot[0] - Math.sin(rake * RAD) * 200, foot[1] - Math.cos(rake * RAD) * 200];
      lijn(s, foot[0], foot[1], top[0], top[1], K.fg, 4, null);
      lijn(s, top[0], top[1], ox + 140, WL - 14, K.muted, 1.5, null);  // voorstag
      const clew = [ox - 112, WL - 26];
      el('path', { d: `M${top[0]} ${top[1]} L${foot[0]} ${foot[1] - 8} L${clew[0]} ${clew[1]} Q${(top[0] + clew[0]) / 2 - 22} ${(top[1] + clew[1]) / 2 - 10} ${top[0]} ${top[1]} Z`, fill: K.zeil, stroke: K.fg, 'stroke-width': 2 }, s);
      const jt = [foot[0] - Math.sin(rake * RAD) * 160 + 4, foot[1] - Math.cos(rake * RAD) * 160];
      el('path', { d: `M${jt[0]} ${jt[1]} L${ox + 130} ${WL - 16} L${foot[0] + 6} ${foot[1] - 6} Z`, fill: K.zeil, stroke: K.fg, 'stroke-width': 2 }, s);
      const zp = [(top[0] + foot[0] + clew[0]) / 3 + 10, (top[1] + foot[1] + clew[1]) / 3 + 12];
      if (dpX === null) dpX = zp[0] - ox;
      const dp = [ox + dpX, WL];
      lijn(s, zp[0], zp[1], zp[0], WL + 30, K.res, 1.5, '4 5');
      lijn(s, dp[0], WL - 10, dp[0], WL + 30, K.moment, 1.5, '4 5');
      punt(s, zp[0], zp[1], K.res, 8); tekst(s, zp[0], zp[1] - 14, 'Zp', { k: K.res, s: 16, w: 700 });
      punt(s, dp[0], dp[1], K.moment, 7); tekst(s, dp[0] + 10, WL + 46, 'Dp', { k: K.moment, s: 15, w: 700, a: 'start' });
      if (Math.abs(zp[0] - dp[0]) > 4) maat(s, zp[0], WL + 30, dp[0], WL + 30, K.moment);
      tekst(s, ox + 150, WL + 46, 'boeg →', { s: 12, k: K.muted, a: 'end' });
      tekst(s, ox, 318, r1, { s: 13, k: K.muted }); tekst(s, ox, 336, r2, { s: 13, k: K.muted });
    };
    paneel(170, 0, 'Mast rechtop', 'Zp ongeveer boven Dp:', 'de boot is in balans');
    paneel(490, 13, 'Mast naar achteren', 'Zp schuift achter Dp:', 'de boot wordt loefgieriger');
  };

  /* Zeillatten: zonder latten klappert het achterlijk en laat de stroming los. */
  T.latten = (h) => {
    const s = svg(h, 620, 260, 'Doorsnede van een zeil met en zonder zeillatten: met latten een gladde vorm met aanliggende stroming, zonder latten klappert het achterlijk en laat de stroming los');
    const paneel = (ox, met, kop, r1, r2) => {
      titel(s, ox, 26, kop);
      [70, 104].forEach((y, i) => {
        const d = met ? `M${ox - 150} ${y} C ${ox - 60} ${y - 6}, ${ox + 30} ${y + 10}, ${ox + 150} ${y + 40}` : `M${ox - 150} ${y} C ${ox - 70} ${y - 6}, ${ox - 10} ${y + 6}, ${ox + 20} ${y + 16}`;
        el('path', { d, fill: 'none', stroke: K.stroom, 'stroke-width': 2.5 }, s);
        if (!met) [[40, y + 30], [80, y + 40]].forEach(([dx, yy], j) => {
          let w = '';
          for (let t = 0; t <= 30; t++) { const a = t * 0.4 + i + j, r = 2 + t * 0.4; w += (t ? 'L' : 'M') + (ox + dx + r * Math.cos(a)).toFixed(1) + ' ' + (yy + r * Math.sin(a)).toFixed(1); }
          el('path', { d: w, fill: 'none', stroke: K.stroom, 'stroke-width': 1.6 }, s);
        });
      });
      const zeil = met ? `M${ox - 100} 140 Q${ox - 10} 104 ${ox + 100} 168` : `M${ox - 100} 140 Q${ox - 30} 108 ${ox + 30} 140 Q${ox + 60} 170 ${ox + 74} 150 Q${ox + 88} 132 ${ox + 100} 168`;
      el('path', { d: zeil, fill: 'none', stroke: K.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
      punt(s, ox - 100, 140, K.fg, 5);
      tekst(s, ox, 222, r1, { s: 13, k: K.muted }); tekst(s, ox, 240, r2, { s: 13, k: K.muted });
    };
    paneel(160, true, 'Met gespannen lat', 'de lat houdt het profiel glad:', 'de stroming blijft aanliggen');
    paneel(470, false, 'Lat mist', 'het achterlijk klappert en knikt:', 'de stroming laat los, minder lift');
  };

  /* Twist bij zeer zachte, gewone en zeer harde wind (van bovenaf: koorde onderin en bovenin). */
  T.cattwist = (h) => {
    const s = svg(h, 660, 320, 'Twist van het grootzeil bij zeer zachte, gewone en zeer harde wind: het verschil in hoek tussen het zeil onderin en bovenin');
    const paneel = (ox, onder, boven, kop, r1, r2) => {
      titel(s, ox, 26, kop);
      const m = [ox - 10, 80];
      const eind = (a, L) => [m[0] + Math.sin(a * RAD) * L, m[1] + Math.cos(a * RAD) * L];
      const o = eind(onder, 150), b = eind(boven, 120);
      el('path', { d: `M${m[0]} ${m[1]} Q${(m[0] + o[0]) / 2 + 16} ${(m[1] + o[1]) / 2 - 4} ${o[0]} ${o[1]}`, fill: 'none', stroke: K.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
      el('path', { d: `M${m[0]} ${m[1]} Q${(m[0] + b[0]) / 2 + 12} ${(m[1] + b[1]) / 2 - 4} ${b[0]} ${b[1]}`, fill: 'none', stroke: K.schijn, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '9 6' }, s);
      punt(s, m[0], m[1], K.fg, 6);
      tekst(s, o[0] + 8, o[1] + 6, 'onderin', { s: 12, k: K.fg, a: 'start' });
      tekst(s, b[0] + 8, b[1] + 4, 'bovenin', { s: 12, k: K.schijn, a: 'start' });
      tekst(s, ox, 268, r1, { s: 13, k: K.muted }); tekst(s, ox, 286, r2, { s: 13, k: K.muted });
    };
    pijl(s, 30, 40, 30, 90, K.werk, 4); tekst(s, 42, 66, 'wind', { k: K.werk, s: 13, a: 'start' });
    paneel(115, 14, 22, 'Zeer zachte wind', 'schoot net niet strak,', 'beetje twist');
    paneel(325, 12, 16, 'Gewone wind', 'schoot strak,', 'weinig twist: veel kracht');
    paneel(530, 12, 34, 'Zeer harde wind', 'cunningham strak:', 'veel twist, de top loost druk');
  };

  /* Harder dan de wind: schijnbare wind van voren, de zeilkracht trekt nog steeds vooruit. */
  T.harderdanwind = (h) => {
    const s = svg(h, 640, 380, 'Catamaran op halve wind die harder vaart dan de wind: werkelijke wind plus vaartwind geeft een schijnbare wind van schuin voren; de zeilkracht ontbonden geeft nog steeds voortstuwing');
    water(s, 640, 0, 380);
    // boot vaart naar rechts, wind van boven (loef boven, lij onder)
    catBoven(el('g', { transform: 'translate(460 150) rotate(90) translate(-460 -150)' }, s), 460, 150, 0);
    tekst(s, 620, 262, 'vaarrichting →', { s: 13, k: K.muted, a: 'end' });
    // windendriehoek: werkelijke wind 10 kn (naar beneden), vaartwind 13 kn (naar achteren), kop aan staart
    const k = 9, S0 = [70 + 13 * k, 50], A = [S0[0], 50 + 10 * k], B = [A[0] - 13 * k, A[1]];
    pijl(s, S0[0], S0[1], A[0], A[1], K.werk, 5);
    tekst(s, S0[0] + 10, 86, 'werkelijke wind', { k: K.werk, s: 13, a: 'start' }); tekst(s, S0[0] + 10, 102, '10 kn', { k: K.werk, s: 13, a: 'start' });
    pijl(s, A[0], A[1], B[0], B[1], K.vaart, 5); tekst(s, (A[0] + B[0]) / 2, A[1] + 22, 'vaartwind 13 kn', { k: K.vaart, s: 13 });
    pijl(s, S0[0], S0[1], B[0], B[1], K.schijn, 7);
    tekst(s, 16, 66, 'schijnbare wind', { k: K.schijn, s: 13, a: 'start' });
    tekst(s, 16, 82, '± 16 kn, van schuin voren', { k: K.schijn, s: 13, a: 'start' });
    // zeilkracht: vooral haaks op de schijnbare wind (naar lij = omlaag), iets naar voren; ontbonden
    const M = [440, 150], F = [62, 132];
    lijn(s, M[0] + F[0], M[1] + F[1], M[0] + F[0], M[1], K.muted, 2, '6 5');
    lijn(s, M[0] + F[0], M[1] + F[1], M[0], M[1] + F[1], K.muted, 2, '6 5');
    pijl(s, M[0], M[1], M[0] + F[0], M[1], K.kracht, 5);
    pijl(s, M[0], M[1], M[0], M[1] + F[1], K.hulp, 5);
    pijl(s, M[0], M[1], M[0] + F[0], M[1] + F[1], K.res, 7);
    punt(s, M[0], M[1], K.fg, 5);
    tekst(s, M[0] + F[0] + 8, M[1] + F[1] + 4, 'zeilkracht', { k: K.res, s: 14, a: 'start' });
    tekst(s, M[0] + F[0] + 8, M[1] - 8, 'voortstuwing', { k: K.kracht, s: 14, a: 'start' });
    tekst(s, M[0] - 8, M[1] + F[1] - 6, 'dwarskracht', { k: K.kracht, s: 13, a: 'end' });
    tekst(s, 320, 346, 'Zolang de voortstuwing groter is dan de weerstand, versnelt de boot:', { s: 13, k: K.muted });
    tekst(s, 320, 364, 'ook als hij al harder gaat dan de werkelijke wind.', { s: 13, k: K.muted });
  };

  /* Minste weerstand: de loefromp net uit het water. */
  T.vliegen = (h) => {
    const s = svg(h, 600, 300, 'Catamaran van achteren met de loefromp net los van het water: maar één romp maakt nat oppervlak');
    const WL = 200;
    el('rect', { x: 0, y: WL, width: 600, height: 100, fill: K.water, opacity: 0.4 }, s);
    lijn(s, 0, WL, 600, WL, '#5b9cc4', 2, null);
    const g = el('g', { transform: `translate(${340} ${WL}) rotate(7) translate(-70 0)` }, s);
    catAchter(g);
    pijl(s, 40, 60, 130, 60, K.werk, 5); tekst(s, 40, 48, 'wind', { k: K.werk, s: 14, a: 'start' });
    tekst(s, 150, 150, 'loefromp net los:', { s: 13, k: K.fg, a: 'end' });
    tekst(s, 150, 167, 'geen nat oppervlak', { s: 13, k: K.fg, a: 'end' });
    tekst(s, 590, 250, 'lijromp: het enige nat oppervlak', { s: 13, k: K.fg, a: 'end' });
    tekst(s, 300, 290, 'Eén romp in het water, en die niet dieper dan nodig: de minste wrijving.', { s: 13, k: K.muted });
  };

  const tekenAlles = () => {
    document.querySelectorAll('[data-ah]').forEach((h) => {
      const f = T[h.dataset.ah];
      if (f && !h.firstChild) f(h);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tekenAlles);
  else tekenAlles();
})();
