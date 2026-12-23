/*
 * Natuurkundige basis (voorbereiding): eigen tekeningen en de zelftest.
 *  - <div class="tk" data-basis="naam"></div> krijgt de tekening `naam` (SVG, zelf getekend).
 *  - <section id="check"> met .stelling-elementen telt de antwoorden en geeft een uitslag.
 * Kleuren zoals in Zeilnerd: kracht rood, resulterende kracht donkerrood, drijfkracht blauw,
 * moment paars, werkelijke wind oranje, vaartwind groen, schijnbare wind blauw.
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const K = {
    kracht: '#d62828', res: '#8f1424', hulp: '#ef8a8a', drijf: '#1554a8', moment: '#7b3fbf',
    fg: '#1d2747', muted: '#5b6785', water: '#bfe3f5', werk: '#f08a24', vaart: '#2e9e4f',
    schijn: '#2f80ed', lp: '#0f7d7d', hout: '#c9a27a',
  };
  const RAD = Math.PI / 180;

  /* ---------- Helpers ---------- */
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
  // Boogpijl om (cx, cy), van hoek a1 naar a2 in graden (0 = rechts, positief = met de klok mee).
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
  // Maatlijn met streepjes aan beide kanten.
  function maat(p, x1, y1, x2, y2, kleur = K.moment, label, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L * 7, ny = (x2 - x1) / L * 7;
    lijn(p, x1, y1, x2, y2, kleur, 2.5, null);
    lijn(p, x1 - nx, y1 - ny, x1 + nx, y1 + ny, kleur, 2.5, null);
    lijn(p, x2 - nx, y2 - ny, x2 + nx, y2 + ny, kleur, 2.5, null);
    if (label) tekst(p, (x1 + x2) / 2 + (o.dx || 0), (y1 + y2) / 2 + (o.dy || 0), label, { k: kleur, a: o.a, s: o.s || 14 });
  }
  // Boot van bovenaf, boeg in richting `hoek` (0 = omhoog, 90 = naar rechts).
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
  // Punt in de boot (achteraanzicht, lokaal: x naar stuurboord, y omlaag, oorsprong midden waterlijn) naar de tekening.
  const draai = (o, deg) => ([x, y]) => [o[0] + x * Math.cos(deg * RAD) - y * Math.sin(deg * RAD), o[1] + x * Math.sin(deg * RAD) + y * Math.cos(deg * RAD)];
  // Zwaardboot van achteren, gekanteld over `hoek` graden (positief = naar rechts hellen).
  function rompAchter(p, o, hoek, w, { zeil = true } = {}) {
    const g = el('g', { transform: `translate(${o[0]} ${o[1]}) rotate(${hoek})` }, p);
    if (zeil) {
      lijn(g, 0, -50, 0, -188, K.fg, 4, null);
      el('path', { d: 'M3 -186 L 3 -62 L 14 -62 C 30 -105 24 -150 3 -186 Z', fill: '#fdfdf8', stroke: K.muted, 'stroke-width': 1.5 }, g);
    }
    el('rect', { x: -6, y: 46, width: 12, height: 80, rx: 3, fill: K.hout, stroke: K.fg, 'stroke-width': 1.5 }, g);
    el('path', { d: 'M-112 -50 C -112 30 -62 50 0 50 C 62 50 112 30 112 -50 Z', fill: '#ffffff', stroke: K.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    // Water over de boot heen, zodat het deel onder water blauwig wordt.
    el('rect', { x: o[0] - w, y: o[1], width: 2 * w, height: 200, fill: K.water, 'fill-opacity': 0.6 }, p);
    lijn(p, o[0] - w, o[1], o[0] + w, o[1], '#5aa9d6', 2, null);
    return g;
  }

  /* ---------- De tekeningen ---------- */
  const T = {};

  // Hoofdstuk 1: een kracht als pijl.
  T.pijl = (h) => {
    const s = svg(h, 440, 190, 'Een boot van bovenaf. Een pijl begint achter op de boot en wijst naar voren: aangrijpingspunt, richting en grootte.');
    rompBoven(s, 260, 110, 250, 84, 90);
    pijl(s, 138, 110, 258, 110, K.kracht, 6);
    punt(s, 138, 110, K.kracht, 7);
    tekst(s, 138, 160, 'aangrijpingspunt', { k: K.kracht, a: 'middle' });
    tekst(s, 298, 115, 'richting', { k: K.kracht, a: 'start' });
    maat(s, 138, 60, 258, 60, K.muted, 'lengte = grootte', { dy: -10 });
    tekst(s, 60, 115, 'je duwt', { k: K.muted, s: 14 });
  };

  // Hoofdstuk 1: krachten op één lijn.
  T.lijn = (h) => {
    const s = svg(h, 580, 210, 'Links: twee krachten van 30 en 20 newton dezelfde kant op geven samen 50 newton. Rechts: tegen elkaar in geven ze samen 10 newton.');
    titel(s, 140, 24, 'Dezelfde kant op');
    pijl(s, 30, 80, 150, 80, K.kracht);
    pijl(s, 150, 80, 230, 80, K.kracht);
    tekst(s, 90, 66, 'F1 = 30 N', { k: K.kracht, s: 14 });
    tekst(s, 190, 66, 'F2 = 20 N', { k: K.kracht, s: 14 });
    pijl(s, 30, 140, 230, 140, K.res, 8);
    tekst(s, 130, 172, 'samen: 30 + 20 = 50 N', { k: K.res, s: 14 });
    lijn(s, 280, 40, 280, 190, '#d5e3ea', 2, null);
    titel(s, 430, 24, 'Tegen elkaar in');
    pijl(s, 320, 80, 440, 80, K.kracht);
    pijl(s, 440, 100, 360, 100, K.kracht);
    tekst(s, 380, 66, 'F1 = 30 N', { k: K.kracht, s: 14 });
    tekst(s, 450, 105, 'F2 = 20 N', { k: K.kracht, s: 14, a: 'start' });
    pijl(s, 320, 140, 360, 140, K.res, 8);
    tekst(s, 430, 172, 'samen: 30 − 20 = 10 N', { k: K.res, s: 14 });
  };

  // Hoofdstuk 1: parallellogram en kop aan staart.
  T.parallellogram = (h) => {
    const s = svg(h, 580, 300, 'Links: een boot wordt vooruit en opzij geduwd; het parallellogram geeft de resulterende kracht schuin naar voren. Rechts: kop aan staart geeft dezelfde kracht.');
    titel(s, 150, 24, 'Parallellogram');
    rompBoven(s, 140, 175, 190, 66, 0);
    const O = [140, 175];
    lijn(s, 140, 55, 240, 55, K.hulp, 2.5);
    lijn(s, 240, 175, 240, 55, K.hulp, 2.5);
    pijl(s, O[0], O[1], 140, 55, K.kracht);
    pijl(s, O[0], O[1], 240, 175, K.kracht);
    pijl(s, O[0], O[1], 240, 55, K.res, 7);
    punt(s, O[0], O[1], K.fg, 6);
    tekst(s, 128, 100, 'vooruit', { k: K.kracht, a: 'end' });
    tekst(s, 200, 200, 'opzij', { k: K.kracht });
    tekst(s, 252, 112, 'resulterende', { k: K.res, a: 'start', s: 14 }); tekst(s, 252, 130, 'kracht', { k: K.res, a: 'start', s: 14 });
    lijn(s, 356, 40, 356, 285, '#d5e3ea', 2, null);
    titel(s, 470, 24, 'Kop aan staart');
    const Q = [430, 245];
    pijl(s, Q[0], Q[1], 430, 125, K.kracht);
    pijl(s, 430, 125, 530, 125, K.kracht);
    pijl(s, Q[0], Q[1], 530, 125, K.res, 7);
    punt(s, Q[0], Q[1], K.fg, 6);
    tekst(s, 420, 190, 'vooruit', { k: K.kracht, a: 'end' });
    tekst(s, 480, 113, 'opzij', { k: K.kracht });
    tekst(s, 494, 215, 'zelfde', { k: K.res, a: 'start', s: 14 });
    tekst(s, 494, 233, 'antwoord', { k: K.res, a: 'start', s: 14 });
  };

  // Hoofdstuk 2: de deur.
  T.deur = (h) => {
    const s = svg(h, 400, 290, 'Een deur van bovenaf, twee keer. Boven duw je bij de klink: lange arm, groot moment. Onder duw je vlak bij het scharnier: korte arm, klein moment.');
    const deur = (y, x, tit, arm) => {
      titel(s, 200, y - 52, tit);
      el('rect', { x: 14, y: y - 30, width: 18, height: 40, fill: '#e3e8ef' }, s);
      el('rect', { x: 40, y: y - 5, width: 280, height: 10, rx: 3, fill: K.hout, stroke: K.fg, 'stroke-width': 1.5 }, s);
      punt(s, 40, y, K.fg, 7);
      pijl(s, x, y + 6, x, y + 66, K.kracht);
      maat(s, 40, y - 20, x, y - 20, K.moment, arm, { dy: -8 });
      boog(s, 40, y, 72, 8, 38);
    };
    deur(80, 305, 'Duw bij de klink', 'arm: lang');
    deur(220, 80, 'Duw vlak bij het scharnier', 'kort');
    tekst(s, 14, 122, 'draaipunt', { s: 13, k: K.muted, a: 'start' });
  };

  // Hoofdstuk 2: schuin duwen, de arm is loodrecht op de werklijn.
  T.schuin = (h) => {
    const s = svg(h, 400, 260, 'Een deur van bovenaf. Je duwt schuin bij de klink. De arm is de loodrechte afstand van het scharnier tot de werklijn, en die is korter dan de deur.');
    const H = [50, 70], Kp = [320, 70], d = [-0.55, 0.835];
    el('rect', { x: 24, y: 40, width: 18, height: 40, fill: '#e3e8ef' }, s);
    el('rect', { x: 50, y: 65, width: 280, height: 10, rx: 3, fill: K.hout, stroke: K.fg, 'stroke-width': 1.5 }, s);
    const t = (H[0] - Kp[0]) * d[0] + (H[1] - Kp[1]) * d[1];
    const F = [Kp[0] + d[0] * t, Kp[1] + d[1] * t];
    lijn(s, Kp[0] - d[0] * 70, Kp[1] - d[1] * 70, Kp[0] + d[0] * 215, Kp[1] + d[1] * 215, K.hulp, 2.5);
    pijl(s, Kp[0], Kp[1] + 6, Kp[0] + d[0] * 90, Kp[1] + 6 + d[1] * 90, K.kracht);
    // haakje bij de rechte hoek
    const n = [d[1], -d[0]], q = 12;
    el('path', { d: `M${F[0] + d[0] * q} ${F[1] + d[1] * q} L${F[0] + d[0] * q + n[0] * q} ${F[1] + d[1] * q + n[1] * q} L${F[0] + n[0] * q} ${F[1] + n[1] * q}`, fill: 'none', stroke: K.moment, 'stroke-width': 2 }, s);
    maat(s, H[0], H[1], F[0], F[1], K.moment);
    punt(s, H[0], H[1], K.fg, 7);
    tekst(s, 112, 145, 'arm', { k: K.moment, s: 16, w: 700 });
    tekst(s, 335, 48, 'werklijn', { k: K.hulp, s: 14 });
    tekst(s, 290, 140, 'kracht', { k: K.kracht, s: 14 });
    tekst(s, 50, 105, 'scharnier', { s: 13, k: K.muted });
  };

  // Hoofdstuk 2: het fietsstuur als koppel.
  T.stuur = (h) => {
    const s = svg(h, 400, 220, 'Een fietsstuur van bovenaf. Links duw je naar voren, rechts trek je naar je toe: twee even grote, tegengestelde krachten. Het stuur draait, maar schuift niet.');
    tekst(s, 200, 22, 'voren ↑', { k: K.muted, s: 13 });
    lijn(s, 70, 110, 330, 110, '#5b6785', 9, null);
    el('rect', { x: 60, y: 102, width: 34, height: 16, rx: 6, fill: '#1d2747' }, s);
    el('rect', { x: 306, y: 102, width: 34, height: 16, rx: 6, fill: '#1d2747' }, s);
    el('rect', { x: 192, y: 110, width: 16, height: 70, fill: '#9aa6bb' }, s);
    punt(s, 200, 110, K.fg, 7);
    pijl(s, 78, 100, 78, 40, K.kracht);
    pijl(s, 322, 120, 322, 180, K.kracht);
    tekst(s, 90, 52, 'duwen', { k: K.kracht, a: 'start', s: 14 });
    tekst(s, 310, 178, 'trekken', { k: K.kracht, a: 'end', s: 14 });
    boog(s, 200, 110, 46, -150, -40);
    tekst(s, 200, 52, 'koppel', { k: K.moment, s: 15, w: 700 });
  };

  // Hoofdstuk 2: waar je een boot duwt, bepaalt wat hij doet.
  T.boot = (h) => {
    const s = svg(h, 600, 320, 'Drie keer dezelfde boot van bovenaf met het zwaartepunt. Links gaat de werklijn door het zwaartepunt: de boot schuift. Midden duw je bij de boeg: hij schuift en draait. Rechts een koppel: hij draait alleen.');
    const paneel = (cx, tit, onder) => {
      titel(s, cx, 24, tit);
      rompBoven(s, cx, 165, 210, 70, 0);
      tekst(s, cx, 300, onder, { s: 14, k: K.muted });
    };
    // links: door Zw
    paneel(100, 'Door het zwaartepunt', 'hij schuift opzij');
    lijn(s, 20, 170, 185, 170, K.hulp, 2.5);
    pijl(s, 65, 170, 150, 170, K.kracht);
    punt(s, 100, 170, K.fg, 7);
    // midden: bij de boeg
    paneel(300, 'Bij de boeg', 'hij schuift én draait');
    lijn(s, 220, 95, 385, 95, K.hulp, 2.5);
    pijl(s, 270, 95, 355, 95, K.kracht);
    punt(s, 300, 170, K.fg, 7);
    maat(s, 300, 170, 300, 95, K.moment, 'arm', { a: 'end', dx: -12, dy: 6 });
    boog(s, 300, 170, 42, -60, 30);
    // rechts: koppel
    paneel(500, 'Koppel', 'hij draait alleen');
    pijl(s, 470, 100, 555, 100, K.kracht);
    pijl(s, 530, 235, 445, 235, K.kracht);
    punt(s, 500, 170, K.fg, 7);
    boog(s, 500, 170, 42, -60, 30);
    tekst(s, 90, 194, 'Zw', { s: 14, a: 'end' });
    tekst(s, 290, 194, 'Zw', { s: 14, a: 'end' });
    tekst(s, 490, 194, 'Zw', { s: 14, a: 'end' });
  };

  // Hoofdstuk 3: rechtop.
  T.rechtop = (h) => {
    const s = svg(h, 320, 360, 'Een zwaardboot van achteren, rechtop. De zwaartekracht in het zwaartepunt en de drijfkracht in het drukkingspunt liggen op één werklijn.');
    const o = [160, 230];
    rompAchter(s, o, 0, 160);
    const P = draai(o, 0);
    const Zw = P([0, -42]), D = P([0, 26]);
    lijn(s, Zw[0], Zw[1] - 24, Zw[0], 350, '#9aa6bb', 2);
    pijl(s, Zw[0], Zw[1], Zw[0], Zw[1] + 30, K.kracht);
    pijl(s, D[0], D[1], D[0], D[1] - 30, K.drijf);
    punt(s, Zw[0], Zw[1], K.fg, 7);
    punt(s, D[0], D[1], K.drijf, 7);
    tekst(s, Zw[0] - 14, Zw[1] - 2, 'Zw', { a: 'end' });
    tekst(s, D[0] - 14, D[1] + 18, 'D', { a: 'end', k: K.drijf });
    tekst(s, Zw[0] + 12, Zw[1] + 22, 'zwaartekracht', { a: 'start', k: K.kracht, s: 13 });
    tekst(s, D[0] + 12, D[1] + 2, 'drijfkracht', { a: 'start', k: K.drijf, s: 13 });
    titel(s, 160, 24, 'Rechtop: op één werklijn');
  };

  // Hoofdstuk 3: hellend, het oprichtend koppel.
  T.hellend = (h) => {
    const s = svg(h, 320, 360, 'Dezelfde boot, hellend naar rechts. Het drukkingspunt schuift naar de lage kant. De twee krachten liggen naast elkaar en vormen een koppel dat de boot terugduwt.');
    const o = [150, 230], hoek = 15;
    rompAchter(s, o, hoek, 160);
    const P = draai(o, hoek);
    const Zw = P([0, -42]), D = [o[0] + 42, o[1] + 24];
    lijn(s, Zw[0], 120, Zw[0], 330, '#9aa6bb', 2);
    lijn(s, D[0], 120, D[0], 330, '#9aa6bb', 2);
    pijl(s, Zw[0], Zw[1], Zw[0], Zw[1] + 40, K.kracht);
    pijl(s, D[0], D[1], D[0], D[1] - 40, K.drijf);
    punt(s, Zw[0], Zw[1], K.fg, 7);
    punt(s, D[0], D[1], K.drijf, 7);
    tekst(s, Zw[0] - 12, Zw[1] + 4, 'Zw', { a: 'end' });
    tekst(s, D[0] + 12, D[1] + 18, 'D', { a: 'start', k: K.drijf });
    maat(s, Zw[0], 322, D[0], 322, K.moment, 'arm', { dy: 26 });
    boog(s, 72, 140, 38, -30, -150);
    tekst(s, 72, 84, 'oprichtend koppel', { k: K.moment, s: 13 });
    titel(s, 160, 24, 'Hellend: een koppel terug');
  };

  // Hoofdstuk 3: het hellend koppel.
  T.hellendkoppel = (h) => {
    const s = svg(h, 320, 360, 'Een zwaardboot van achteren. De wind duwt hoog in het zeil naar rechts, het water duwt laag tegen het zwaard naar links. Samen vormen ze een koppel dat de boot laat hellen.');
    const o = [150, 230], hoek = 8;
    rompAchter(s, o, hoek, 160);
    const P = draai(o, hoek);
    const Zp = P([10, -110]), Lp = P([0, 82]);
    lijn(s, 20, Zp[1], 300, Zp[1], '#9aa6bb', 2);
    lijn(s, 20, Lp[1], 300, Lp[1], '#9aa6bb', 2);
    pijl(s, Zp[0], Zp[1], Zp[0] + 85, Zp[1], K.kracht);
    pijl(s, Lp[0], Lp[1], Lp[0] - 85, Lp[1], K.kracht);
    punt(s, Zp[0], Zp[1], K.kracht, 7);
    punt(s, Lp[0], Lp[1], K.lp, 7);
    tekst(s, Zp[0] + 44, Zp[1] - 12, 'zeilkracht', { k: K.kracht, s: 13 });
    tekst(s, Lp[0] - 44, Lp[1] + 22, 'lateraalkracht', { k: K.kracht, s: 13 });
    maat(s, 40, Zp[1], 40, Lp[1], K.moment, 'arm', { a: 'start', dx: 8 });
    boog(s, 100, 110, 34, 210, 330);
    tekst(s, 100, 62, 'hellend koppel', { k: K.moment, s: 13 });
    pijl(s, 20, 30, 80, 30, K.werk, 4);
    tekst(s, 88, 35, 'wind', { k: K.werk, s: 14, a: 'start' });
  };

  // Hoofdstuk 4: fietsen.
  T.fiets = (h) => {
    const s = svg(h, 580, 290, 'Een fietser van bovenaf. Links is het windstil: je voelt alleen vaartwind recht van voren. Rechts waait de wind van links: samen met de vaartwind voel je wind schuin van voren.');
    const fiets = (cx, cy) => {
      el('rect', { x: cx - 5, y: cy - 50, width: 10, height: 100, rx: 5, fill: '#1d2747' }, s);
      lijn(s, cx - 22, cy - 30, cx + 22, cy - 30, '#1d2747', 5, null);
      el('circle', { cx, cy: cy - 4, r: 14, fill: '#f2c9a0', stroke: '#1d2747', 'stroke-width': 2 }, s);
    };
    titel(s, 140, 24, 'Windstil');
    fiets(140, 200);
    pijl(s, 105, 230, 105, 160, K.fg, 3);
    tekst(s, 96, 200, 'je fietst', { a: 'end', s: 13, k: K.muted });
    pijl(s, 170, 70, 170, 155, K.vaart);
    tekst(s, 182, 112, 'vaartwind', { a: 'start', k: K.vaart, s: 14 });
    tekst(s, 140, 275, 'je voelt wind recht van voren', { s: 13, k: K.muted });
    lijn(s, 290, 40, 290, 280, '#d5e3ea', 2, null);
    titel(s, 440, 24, 'Wind van links');
    fiets(440, 200);
    const S0 = [320, 70], M = [425, 70], E = [425, 160];
    pijl(s, S0[0], S0[1], M[0], M[1], K.werk);
    pijl(s, M[0], M[1], E[0], E[1], K.vaart);
    pijl(s, S0[0], S0[1], E[0], E[1], K.schijn, 7);
    tekst(s, 372, 58, 'werkelijke wind', { k: K.werk, s: 14 });
    tekst(s, 437, 112, 'vaartwind', { a: 'start', k: K.vaart, s: 14 });
    tekst(s, 360, 140, 'schijnbare', { a: 'end', k: K.schijn, s: 14 });
    tekst(s, 360, 157, 'wind', { a: 'end', k: K.schijn, s: 14 });
    tekst(s, 440, 275, 'je voelt wind schuin van voren', { s: 13, k: K.muted });
  };

  const tekenAlles = () => {
    document.querySelectorAll('[data-basis]').forEach((h) => {
      const f = T[h.dataset.basis];
      if (f && !h.firstChild) f(h);
    });
  };

  /* ---------- Zelftest: tel de eerste antwoorden in de snelle check ---------- */
  function zelftest() {
    const check = document.getElementById('check');
    if (!check) return;
    const st = [...check.querySelectorAll('.stelling')].filter((x) => !x.hidden);
    if (!st.length) return;
    const box = document.createElement('div');
    box.className = 'zelftest';
    box.innerHTML = '<p class="stand"></p><button type="button" class="btn secondary" hidden>Opnieuw</button>';
    check.appendChild(box);
    const stand = box.querySelector('.stand'), opnieuw = box.querySelector('button');
    const antw = new Map();
    const toon = () => {
      const n = st.length, gedaan = antw.size, goed = [...antw.values()].filter(Boolean).length;
      box.classList.remove('klaar', 'nog');
      if (gedaan < n) { stand.textContent = `${gedaan} van ${n} beantwoord.`; opnieuw.hidden = gedaan === 0; return; }
      opnieuw.hidden = false;
      if (goed >= n - 1) {
        box.classList.add('klaar');
        stand.textContent = `${goed} van ${n} goed. Je bent klaar met dit hoofdstuk.`;
      } else {
        box.classList.add('nog');
        stand.textContent = `${goed} van ${n} goed. Lees de uitleg bij de fout beantwoorde stellingen, speel nog even met het interactieve deel en probeer het daarna opnieuw.`;
      }
    };
    st.forEach((x) => x.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      if (antw.has(x)) return;
      antw.set(x, b.dataset.kies === x.dataset.waar);
      toon();
    })));
    opnieuw.addEventListener('click', () => {
      antw.clear();
      st.forEach((x) => x.classList.remove('af', 'goed', 'fout'));
      toon();
    });
    toon();
  }

  const init = () => { tekenAlles(); zelftest(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
