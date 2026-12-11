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
  // Boot van bovenaf, boeg in richting `hoek` (0 = omhoog).
  function rompBoven(p, cx, cy, L, B, hoek = 0) {
    const h = L / 2, b = B / 2;
    const d = `M0 ${-h} C ${b * 1.05} ${-h * 0.45} ${b} ${h * 0.35} ${b * 0.72} ${h} L ${-b * 0.72} ${h} C ${-b} ${h * 0.35} ${-b * 1.05} ${-h * 0.45} 0 ${-h} Z`;
    const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${hoek})` }, p);
    el('path', { d, fill: '#ffffff', 'fill-opacity': 0.9, stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    return g;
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
    const s = svg(h, 560, 300, 'Werkelijke wind plus vaartwind is schijnbare wind, aan de wind');
    water(s, 560, 0, 300);
    rompBoven(s, 420, 160, 200, 64, 0);
    lijn(s, 420, 70, 420, 250, K.fg, 3, null); // middenlijn als richting
    pijl(s, 420, 40, 420, 20, K.fg, 3); tekst(s, 436, 30, 'vaarrichting', { a: 'start', s: 13, k: K.muted });
    const S0 = [110, 55], A = [195, 140], B = [195, 215];
    pijl(s, S0[0], S0[1], A[0], A[1], K.werk, 6);
    pijl(s, A[0], A[1], B[0], B[1], K.vaart, 6);
    pijl(s, S0[0], S0[1], B[0], B[1], K.schijn, 7);
    tekst(s, 170, 82, 'werkelijke wind', { a: 'start', k: K.werk, s: 14 });
    tekst(s, 207, 182, 'vaartwind', { a: 'start', k: K.vaart, s: 14 });
    tekst(s, 140, 175, 'schijnbare', { a: 'end', k: K.schijn, s: 14 });
    tekst(s, 140, 192, 'wind', { a: 'end', k: K.schijn, s: 14 });
    tekst(s, 280, 288, 'kop aan staart: werkelijke wind + vaartwind = schijnbare wind', { s: 13, k: K.muted });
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
    const s = svg(h, 560, 360, 'Boot aan de wind: zeilkracht en de kracht van het water, allebei ontbonden');
    water(s, 560, 0, 360);
    rompBoven(s, 230, 200, 250, 84, 0);
    tekst(s, 230, 52, 'vaarrichting ↑', { s: 13, k: K.muted });
    pijl(s, 70, 40, 120, 90, K.schijn, 5);
    tekst(s, 60, 30, 'schijnbare wind', { a: 'start', s: 13, k: K.schijn });
    const Zp = [236, 176], F = [190, -60];
    const E = [Zp[0] + F[0], Zp[1] + F[1]];
    lijn(s, E[0], E[1], E[0], Zp[1], K.muted, 2, '6 5');
    lijn(s, E[0], E[1], Zp[0], E[1], K.muted, 2, '6 5');
    pijl(s, Zp[0], Zp[1], E[0], E[1], K.res, 7);
    pijl(s, Zp[0], Zp[1], Zp[0] + F[0], Zp[1], K.kracht, 5);
    pijl(s, Zp[0], Zp[1], Zp[0], Zp[1] + F[1], K.vaart, 6);
    punt(s, Zp[0], Zp[1], K.res, 7);
    tekst(s, 440, 104, 'zeilkracht', { k: K.res, s: 15, w: 700 });
    tekst(s, 360, 196, 'dwarskracht', { k: K.kracht, s: 14 });
    tekst(s, 222, 104, 'voortstuwing', { k: K.vaart, s: 14, a: 'end' });
    const Lp = [226, 222], W = [-F[0], -F[1]];
    const WE = [Lp[0] + W[0], Lp[1] + W[1]];
    lijn(s, WE[0], WE[1], WE[0], Lp[1], K.muted, 2, '6 5');
    lijn(s, WE[0], WE[1], Lp[0], WE[1], K.muted, 2, '6 5');
    pijl(s, Lp[0], Lp[1], WE[0], WE[1], K.lp, 7);
    pijl(s, Lp[0], Lp[1], Lp[0] + W[0], Lp[1], '#5fb3b3', 5);
    pijl(s, Lp[0], Lp[1], Lp[0], Lp[1] + W[1], K.muted, 5);
    punt(s, Lp[0], Lp[1], K.lp, 7);
    tekst(s, 28, 302, 'kracht van het water', { k: K.lp, s: 14, a: 'start' });
    tekst(s, 28, 320, '(zwaard, kiel, romp)', { k: K.lp, s: 12, a: 'start' });
    tekst(s, 120, 212, 'lateraalkracht', { k: '#3b9a9a', s: 14 });
    tekst(s, 240, 296, 'weerstand', { k: K.muted, s: 14, a: 'start' });
    tekst(s, 280, 348, 'dwars: dwarskracht = lateraalkracht  ·  langs: voortstuwing = weerstand', { s: 13, k: K.muted });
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
    const s = svg(h, 600, 340, 'Zeilkracht en driftbeperkende kracht op halve wind en voor de wind');
    water(s, 600, 0, 340);
    const paneel = (ox, kop, wind, F, L, zwaard, sub) => {
      titel(s, ox, 26, kop);
      rompBoven(s, ox, 190, 210, 70, 0);
      // zwaard: lengte geeft aan hoe ver het erin staat
      el('rect', { x: ox - 4, y: 175, width: 8, height: zwaard, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.5 }, s);
      pijl(s, wind[0], wind[1], wind[2], wind[3], K.schijn, 5);
      tekst(s, wind[4], wind[5], 'wind', { k: K.schijn, s: 13 });
      const Zp = [ox + 4, 170];
      pijl(s, Zp[0], Zp[1], Zp[0] + F[0], Zp[1] + F[1], K.res, 7);
      punt(s, Zp[0], Zp[1], K.res, 6);
      tekst(s, Zp[0] + F[0] + 8, Zp[1] + F[1] - 8, 'zeilkracht', { k: K.res, s: 14, a: F[0] >= 0 ? 'start' : 'middle' });
      if (L) {
        const Lp = [ox, 202];
        pijl(s, Lp[0], Lp[1], Lp[0] + L, Lp[1], K.lp, 6);
        punt(s, Lp[0], Lp[1], K.lp, 6);
        tekst(s, Lp[0] + L - 6, Lp[1] + 24, 'lateraalkracht', { k: K.lp, s: 13, a: 'start' });
      }
      tekst(s, ox, 318, sub, { s: 13, k: K.muted });
    };
    paneel(150, 'Halve wind', [20, 130, 70, 130, 40, 118], [62, -104], -62, 26, 'kleinere dwarskracht: zwaard half op');
    paneel(450, 'Voor de wind', [545, 290, 545, 240, 545, 304], [0, -100], 0, 6, 'geen dwarskracht: zwaard (bijna) op');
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

  /* ---------- Toepassing kielboot (Polyvalk) ---------- */

  // Achteraanzicht van een Valk: brede romp met ronde kim, smalle kiel, mast.
  function valkAchter(g, metKuip) {
    lijn(g, 0, -22, 0, -150, K.fg, 3.5, null);
    el('path', { d: 'M-8 26 L8 26 L5 82 L-5 82 Z', fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 2 }, g);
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
      tekst(s, P0[0] - Math.sin(hoek * RAD) * 70 - 8, P0[1] - Math.cos(hoek * RAD) * 70 + 4, 'helmstok', { s: 12, k: K.muted, a: 'end' });
      if (los) {
        [[24, 30], [40, 52], [18, 66]].forEach(([dx, dy], i) => {
          let d = '';
          for (let t = 0; t <= 30; t++) {
            const a = t * 0.4 + i, r = 2 + t * 0.35;
            d += (t ? 'L' : 'M') + (T2[0] + dx + r * Math.cos(a)).toFixed(1) + ' ' + (P0[1] + dy + r * Math.sin(a)).toFixed(1);
          }
          el('path', { d, fill: 'none', stroke: K.stroom, 'stroke-width': 1.8 }, s);
        });
        tekst(s, T2[0] + 4, P0[1] + 104, 'stroming laat los', { s: 12, k: K.muted, a: 'start' });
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
      tekst(s, Dp[0] - 12, Dp[1] + 5, 'Dp', { k: K.moment, s: 14, w: 700, a: 'end' });
      el('rect', { x: ox - 5, y: roerY - 22, width: 10, height: 44, rx: 3, fill: '#9aa6bb', stroke: K.fg, 'stroke-width': 1.5 }, s);
      pijl(s, ox, roerY, ox + 74, roerY, K.kracht, 5);
      tekst(s, ox + 40, roerY - 12, 'sturend deel', { k: K.kracht, s: 13 });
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
      el('circle', { cx, cy: -46, r: 11, fill: '#f2c29b', stroke: K.fg, 'stroke-width': 1.5 }, g);
      el('circle', { cx: cx + 24, cy: -46, r: 11, fill: '#f2c29b', stroke: K.fg, 'stroke-width': 1.5 }, g);
      el('rect', { x: ox - 145, y: WL, width: 290, height: 110, fill: K.water, opacity: 0.4 }, s);
      lijn(s, ox - 145, WL, ox + 145, WL, '#5b9cc4', 2, null);
      tekst(s, ox - 120, WL - 44, 'spiegel', { s: 12, k: K.muted, a: 'start' });
      tekst(s, ox + 130, WL - 44, 'boeg', { s: 12, k: K.muted, a: 'end' });
      tekst(s, ox, 300, r1, { s: 13, k: K.muted });
      tekst(s, ox, 318, r2, { s: 13, k: K.muted });
    };
    paneel(160, -6, 'Bemanning achterin', 'de spiegel sleept door het water:', 'groot nat oppervlak, veel wrijving');
    paneel(460, 3, 'Bemanning naar voren', 'de spiegel komt vrij:', 'kleiner nat oppervlak, minder wrijving');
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
