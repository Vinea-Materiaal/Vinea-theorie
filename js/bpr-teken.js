/*
 * Vaarregels (BPR): de tekeningen. Alles zelf getekend als SVG (geen plaatjes uit boeken).
 * window.BT geeft SVG-tekst terug; elementen met data-teken="soort:waarde" worden bij het laden
 * gevuld, bijvoorbeeld <span class="tk" data-teken="bord:A.1"></span>.
 *
 *   bord:CODE        verkeerstekens (A.1, A.2, A.4, A.5, A.9, A.13, A.15, B.5, B.6, B.9, C.1, C.2,
 *                    C.5, D.1a, D.1b, E.1, E.5, E.zeil, E.sport, E.neven, E.hoofd, blauwbord)
 *   ton:SOORT        rood, groen, rood2, groen3, scheiding-gelijk, scheiding-groen, scheiding-rood,
 *                    noord, oost, zuid, west, gevaar, aanv-rood, aanv-groen, steek-rood, steek-groen,
 *                    geel
 *   dag:SOORT        kegel, bal, ruit, cilinder, gelebol, blauwekegel, rodebal, groeneruiten
 *   nacht:SOORT@HOEK wat je 's nachts ziet van een schip (zie SCHEPEN), HOEK = peiling van jou
 *                    vanaf zijn boeg in graden (0 = hij komt recht op je af, 90 = je ziet zijn SB)
 *   sector:SOORT     bovenaanzicht met de lichtsectoren
 *   brug:SOORT       brugopening met lichten (zie BRUG)
 *   koersen          de drie koerssectoren
 */
(() => {
  'use strict';

  const K = {
    rood: '#d62828', groen: '#1f9e4a', geel: '#f5c400', zwart: '#1d1d1d', blauw: '#1f5fbf',
    wit: '#ffffff', lijn: '#1d2747', water: '#bfe3f5', land: '#cfe6c2', grijs: '#8a94a8',
  };
  const LICHT = { w: '#fff6d8', r: '#ff3b30', g: '#2ee26b', y: '#ffd60a', b: '#4d8dff' };

  const svg = (vb, inner, cls = '', label = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" class="${cls}" role="img"${label ? ` aria-label="${label}"` : ''}>${inner}</svg>`;

  /* ---------- Verkeerstekens ---------- */

  // Witte plaat met rode rand (A en B en C), met of zonder schuine streep.
  const plaat = (inner, streep) =>
    `<rect x="4" y="4" width="92" height="92" rx="4" fill="#fff" stroke="${K.rood}" stroke-width="9"/>${inner}` +
    (streep ? `<line x1="12" y1="12" x2="88" y2="88" stroke="${K.rood}" stroke-width="8" stroke-linecap="round"/>` : '');
  const blauw = (inner) => `<rect x="3" y="3" width="94" height="94" rx="5" fill="${K.blauw}" stroke="#fff" stroke-width="3"/>${inner}`;
  const pijl = (x, y1, y2, w = 5) => {
    const op = y2 < y1, d = op ? 1 : -1;
    return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2 + d * 10}" stroke="${K.zwart}" stroke-width="${w}"/>` +
      `<path d="M${x - 8},${y2 + d * 12} L${x},${y2} L${x + 8},${y2 + d * 12} Z" fill="${K.zwart}"/>`;
  };
  const zeilbootje = (kleur) =>
    `<path d="M50,20 L50,70 L28,70 Z" fill="${kleur}"/><path d="M54,26 L54,70 L72,70 Z" fill="${kleur}"/>` +
    `<path d="M24,74 L78,74 L70,82 L32,82 Z" fill="${kleur}"/>`;
  const golf = (y) => `<path d="M24,${y} q7,-8 13,0 t13,0 t13,0 t13,0" fill="none" stroke="${K.zwart}" stroke-width="5" stroke-linecap="round"/>`;
  const ruit = (cx, cy, r) => `<path d="M${cx},${cy - r} L${cx + r},${cy} L${cx},${cy + r} L${cx - r},${cy} Z" fill="${K.geel}" stroke="${K.zwart}" stroke-width="1.5"/>`;

  const BORDEN = {
    'A.1': () => `<rect x="2" y="17" width="96" height="66" fill="${K.rood}" stroke="${K.lijn}" stroke-width="1.5"/><rect x="2" y="39" width="96" height="22" fill="#fff"/>`,
    'A.2': () => plaat(pijl(38, 78, 30) + pijl(62, 70, 22), true),
    'A.4': () => plaat(pijl(38, 78, 24) + pijl(62, 24, 78), true),
    'A.5': () => plaat(`<text x="50" y="72" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="58" fill="${K.zwart}">P</text>`, true),
    'A.9': () => plaat(golf(42) + golf(62), true),
    'A.13': () => plaat(`<text x="50" y="58" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="24" fill="${K.zwart}">sport</text>`, true),
    'A.15': () => plaat(`<g transform="translate(9,4) scale(0.82)">${zeilbootje(K.zwart)}</g>`, true),
    'B.5': () => plaat(`<rect x="22" y="44" width="56" height="12" rx="2" fill="${K.zwart}"/>`, false),
    'B.6': () => plaat(`<text x="50" y="60" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" fill="${K.zwart}">9</text><text x="50" y="80" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="13" fill="${K.zwart}">km/u</text>`, false),
    'B.9': () => plaat(`<rect x="16" y="22" width="68" height="16" fill="${K.zwart}"/><rect x="45" y="38" width="10" height="44" fill="${K.zwart}"/>`, false),
    'C.1': () => plaat(`<path d="M50,58 L78,88 L22,88 Z" fill="${K.zwart}"/><text x="50" y="44" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="24" fill="${K.zwart}">2,20</text>`, false),
    'C.2': (h = '2,50') => plaat(`<path d="M22,12 L78,12 L50,42 Z" fill="${K.zwart}"/><text x="50" y="72" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="24" fill="${K.zwart}">${h}</text>`, false),
    'C.5': () => plaat(`<path d="M12,22 L12,78 L44,50 Z" fill="${K.zwart}"/><text x="68" y="59" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="26" fill="${K.zwart}">12</text>`, false),
    'D.1a': () => ruit(50, 50, 40),
    'D.1b': () => ruit(27, 50, 23) + ruit(73, 50, 23),
    'E.1': () => `<rect x="2" y="17" width="96" height="66" fill="${K.groen}" stroke="${K.lijn}" stroke-width="1.5"/><rect x="34" y="17" width="32" height="66" fill="#fff"/>`,
    'E.5': () => blauw(`<text x="50" y="74" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="62" fill="#fff">P</text>`),
    'E.zeil': () => blauw(`<g transform="translate(9,4) scale(0.82)">${zeilbootje('#fff')}</g>`),
    'E.sport': () => blauw(`<text x="50" y="58" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="24" fill="#fff">SPORT</text>`),
    // Jij vaart op een nevenvaarwater (smal) en nadert het hoofdvaarwater (breed).
    'E.neven': () => blauw(`<rect x="12" y="20" width="76" height="20" fill="#fff"/><rect x="45" y="40" width="10" height="46" fill="#fff"/>`),
    // Jij vaart op het hoofdvaarwater (breed); rechts mondt een nevenvaarwater (smal) uit.
    'E.hoofd': () => blauw(`<rect x="34" y="10" width="20" height="80" fill="#fff"/><rect x="54" y="45" width="34" height="10" fill="#fff"/>`),
    // Het blauwe bord van een groot schip (met wit flikkerlicht): ik wil stuurboord langs stuurboord.
    'blauwbord': () => `<rect x="10" y="20" width="80" height="60" fill="${K.blauw}" stroke="#fff" stroke-width="4"/><circle cx="50" cy="50" r="9" fill="#fff"/>` +
      [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = a * Math.PI / 180; return `<line x1="${50 + 13 * Math.cos(r)}" y1="${50 + 13 * Math.sin(r)}" x2="${50 + 20 * Math.cos(r)}" y2="${50 + 20 * Math.sin(r)}" stroke="#fff" stroke-width="3"/>`; }).join(''),
  };
  const bord = (code, extra) => svg('0 0 100 100', BORDEN[code] ? BORDEN[code](extra) : '', 'tk-bord', `bord ${code}`);

  /* ---------- Betonning ---------- */
  // viewBox 0 0 60 100, waterlijn op y = 86.
  const water = `<path d="M0,86 q7.5,-4 15,0 t15,0 t15,0 t15,0 V100 H0 Z" fill="${K.water}"/>`;
  const banden = (x, y, w, h, kleuren) => {
    const bh = h / kleuren.length;
    return kleuren.map((c, i) => `<rect x="${x}" y="${y + i * bh}" width="${w}" height="${bh + 0.3}" fill="${c}"/>`).join('') +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${K.lijn}" stroke-width="1"/>`;
  };
  const kegel = (cx, cy, op, c = K.zwart) => op
    ? `<path d="M${cx - 7},${cy + 5} L${cx},${cy - 7} L${cx + 7},${cy + 5} Z" fill="${c}"/>`
    : `<path d="M${cx - 7},${cy - 5} L${cx},${cy + 7} L${cx + 7},${cy - 5} Z" fill="${c}"/>`;
  const num = (n, kleur = '#fff') => (n ? `<text x="30" y="72" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="15" fill="${kleur}">${n}</text>` : '');
  const stomp = (c, n) => `<path d="M17,50 L43,50 L45,86 L15,86 Z" fill="${c}" stroke="${K.lijn}" stroke-width="1"/>${num(n)}`;
  const spits = (c, n) => `<path d="M30,34 L45,86 L15,86 Z" fill="${c}" stroke="${K.lijn}" stroke-width="1"/>${num(n)}`;
  const spar = (kleuren) => banden(23, 34, 14, 52, kleuren) + `<line x1="30" y1="34" x2="30" y2="10" stroke="${K.zwart}" stroke-width="2"/>`;
  const TONNEN = {
    rood: (n) => stomp(K.rood, n),
    groen: (n) => spits(K.groen, n),
    'scheiding-gelijk': () => `<path d="M17,52 L43,52 L45,86 L15,86 Z" fill="${K.rood}" stroke="${K.lijn}" stroke-width="1"/>` +
      [58, 70, 82].map((y, i) => `<rect x="16" y="${y}" width="28" height="6" fill="${i % 2 ? K.rood : K.groen}"/>`).join('') +
      `<rect x="17" y="52" width="26" height="6" fill="${K.groen}"/><line x1="30" y1="52" x2="30" y2="34" stroke="${K.zwart}" stroke-width="2"/>` +
      `<circle cx="30" cy="28" r="7" fill="${K.groen}"/><path d="M23,28 A7,7 0 0 0 37,28 Z" fill="${K.rood}"/>`,
    'scheiding-groen': () => `<path d="M30,38 L45,86 L15,86 Z" fill="${K.rood}" stroke="${K.lijn}" stroke-width="1"/><path d="M30,38 L37.5,62 L22.5,62 Z" fill="${K.groen}"/>` +
      `<line x1="30" y1="38" x2="30" y2="26" stroke="${K.zwart}" stroke-width="2"/>${kegel(30, 20, true, K.groen)}`,
    'scheiding-rood': () => `<path d="M17,48 L43,48 L45,86 L15,86 Z" fill="${K.groen}" stroke="${K.lijn}" stroke-width="1"/><path d="M17,48 L43,48 L44,66 L16,66 Z" fill="${K.rood}"/>` +
      `<line x1="30" y1="48" x2="30" y2="34" stroke="${K.zwart}" stroke-width="2"/><rect x="23" y="20" width="14" height="14" fill="${K.rood}"/>`,
    noord: () => spar([K.zwart, K.geel]) + kegel(30, 12, true) + kegel(30, 26, true),
    zuid: () => spar([K.geel, K.zwart]) + kegel(30, 12, false) + kegel(30, 26, false),
    oost: () => spar([K.zwart, K.geel, K.zwart]) + kegel(30, 12, true) + kegel(30, 27, false),
    west: () => spar([K.geel, K.zwart, K.geel]) + kegel(30, 12, false) + kegel(30, 27, true),
    gevaar: () => spar([K.zwart, K.rood, K.zwart]) + `<circle cx="30" cy="13" r="5.5" fill="${K.zwart}"/><circle cx="30" cy="26" r="5.5" fill="${K.zwart}"/>`,
    'aanv-rood': () => banden(24, 30, 12, 56, [K.rood, '#fff', K.rood, '#fff', K.rood, '#fff', K.rood]) + `<rect x="22" y="16" width="16" height="14" fill="${K.rood}"/>`,
    'aanv-groen': () => banden(24, 30, 12, 56, [K.groen, '#fff', K.groen, '#fff', K.groen, '#fff', K.groen]) + `<path d="M30,14 L39,30 L21,30 Z" fill="${K.groen}"/>`,
    'steek-rood': () => `<line x1="30" y1="96" x2="30" y2="28" stroke="${K.lijn}" stroke-width="2.5"/><rect x="22" y="14" width="16" height="14" fill="${K.rood}"/>`,
    'steek-groen': () => `<line x1="30" y1="96" x2="30" y2="30" stroke="${K.lijn}" stroke-width="2.5"/><path d="M30,12 L39,30 L21,30 Z" fill="${K.groen}"/>`,
    geel: () => `<path d="M17,52 L43,52 L45,86 L15,86 Z" fill="${K.geel}" stroke="${K.lijn}" stroke-width="1"/>`,
  };
  const ton = (soort, n) => svg('0 0 60 100', water + (TONNEN[soort] ? TONNEN[soort](n) : ''), 'tk-ton', soort);

  /* ---------- Dagtekens ---------- */
  const DAG = {
    kegel: () => `<path d="M20,22 L80,22 L50,82 Z" fill="${K.zwart}"/>`,
    bal: () => `<circle cx="50" cy="50" r="30" fill="${K.zwart}"/>`,
    ruit: () => `<path d="M50,12 L84,50 L50,88 L16,50 Z" fill="${K.geel}" stroke="${K.lijn}" stroke-width="2"/>`,
    cilinder: () => `<rect x="30" y="14" width="40" height="72" fill="${K.geel}" stroke="${K.lijn}" stroke-width="2"/>` +
      `<rect x="30" y="18" width="40" height="7" fill="${K.zwart}"/><rect x="30" y="25" width="40" height="7" fill="#fff"/>` +
      `<rect x="30" y="68" width="40" height="7" fill="#fff"/><rect x="30" y="75" width="40" height="7" fill="${K.zwart}"/>` +
      `<rect x="30" y="14" width="40" height="72" fill="none" stroke="${K.lijn}" stroke-width="2"/>`,
    gelebol: () => `<circle cx="50" cy="50" r="30" fill="${K.geel}" stroke="${K.lijn}" stroke-width="2"/>`,
    blauwekegel: () => `<path d="M20,22 L80,22 L50,82 Z" fill="${K.blauw}"/>`,
    rodebal: () => `<circle cx="50" cy="50" r="30" fill="${K.rood}"/>`,
    groeneruiten: () => `<path d="M50,4 L70,26 L50,48 L30,26 Z" fill="${K.groen}"/><path d="M50,52 L70,74 L50,96 L30,74 Z" fill="${K.groen}"/>`,
  };
  const dag = (soort) => svg('0 0 100 100', DAG[soort] ? DAG[soort]() : '', 'tk-dag', soort);

  /* ---------- Lichten ---------- */
  // Positie per licht in het schip: x dwars (+ = stuurboord), y langs (+ = voor), h hoogte.
  // s: sector  'top' 225° vooruit, 'sb' 112,5° groen, 'bb' 112,5° rood, 'hek' 135° achteruit, 'rond' 360°.
  const L = (k, s, x, y, h, flits) => ({ k, s, x, y, h, flits });
  const SCHEPEN = {
    'klein-zeil': { naam: 'klein zeilschip', len: 9, l: [L('g', 'sb', 1.4, 3.5, 1), L('r', 'bb', -1.4, 3.5, 1), L('w', 'hek', 0, -4.5, 1.1)] },
    'klein-zeil-top': { naam: 'klein zeilschip (driekleurenlantaarn in de top)', len: 9, l: [L('g', 'sb', 0.15, 0, 9), L('r', 'bb', -0.15, 0, 9), L('w', 'hek', 0, -0.1, 9)] },
    'zeil-klein7': { naam: 'zeilschip korter dan 7 m', len: 5, l: [L('w', 'rond', 0, 0.5, 6)] },
    'klein-motor': { naam: 'klein motorschip', len: 8, l: [L('w', 'top', 0, 1.5, 3), L('g', 'sb', 1.3, 3, 1.3), L('r', 'bb', -1.3, 3, 1.3), L('w', 'hek', 0, -4, 1.3)] },
    'klein-motor-rond': { naam: 'klein motorschip (wit rondom + boordlichten)', len: 8, l: [L('w', 'rond', 0, -1, 3.2), L('g', 'sb', 1.3, 3, 1.3), L('r', 'bb', -1.3, 3, 1.3)] },
    'open-motor': { naam: 'open motorbootje (korter dan 7 m, max. 13 km/u)', len: 5, l: [L('w', 'rond', 0, -1, 1.6)] },
    'spierkracht': { naam: 'roeiboot of kano', len: 4, l: [L('w', 'rond', 0, 0, 1.2)] },
    'groot-motor': { naam: 'groot motorschip', len: 80, l: [L('w', 'top', 0, 26, 9), L('g', 'sb', 4.5, 6, 5), L('r', 'bb', -4.5, 6, 5), L('w', 'hek', 0, -38, 4.5)] },
    'groot-motor-110': { naam: 'groot motorschip langer dan 110 m', len: 120, l: [L('w', 'top', 0, 40, 9), L('w', 'top', 0, -20, 12), L('g', 'sb', 5, 10, 5), L('r', 'bb', -5, 10, 5), L('w', 'hek', 0, -58, 4.5)] },
    'groot-zeil': { naam: 'groot zeilschip', len: 40, l: [L('r', 'rond', 0, 2, 28), L('g', 'rond', 0, 2, 22.5), L('g', 'sb', 3, 8, 3), L('r', 'bb', -3, 8, 3), L('w', 'hek', 0, -18, 3)] },
    'snel': { naam: 'snel schip', len: 40, l: [L('w', 'top', 0, 10, 9), L('y', 'rond', -1.6, 0, 7, true), L('y', 'rond', 1.6, 0, 7, true), L('g', 'sb', 3, 6, 3.5), L('r', 'bb', -3, 6, 3.5), L('w', 'hek', 0, -18, 3.5)] },
    'gevaarlijk': { naam: 'schip met gevaarlijke stoffen', len: 80, l: [L('w', 'top', 0, 26, 9), L('b', 'rond', 0, -10, 6.3), L('g', 'sb', 4.5, 6, 5), L('r', 'bb', -4.5, 6, 5), L('w', 'hek', 0, -38, 4.5)] },
    'pont-niet': { naam: 'niet-vrijvarende veerpont', len: 30, l: [L('g', 'rond', 0, 0, 9), L('w', 'rond', 0, 0, 6.5)] },
    'pont-vrij': { naam: 'vrijvarende veerpont', len: 30, l: [L('g', 'rond', 0, 0, 9), L('w', 'rond', 0, 0, 6.5), L('g', 'sb', 4, 6, 3), L('r', 'bb', -4, 6, 3), L('w', 'hek', 0, -14, 3)] },
    'anker-klein': { naam: 'klein schip voor anker', len: 9, l: [L('w', 'rond', 0, 2, 6)] },
    'anker-groot': { naam: 'groot schip voor anker', len: 80, l: [L('w', 'rond', 0, 34, 9), L('w', 'rond', 0, -36, 6)] },
    'slepend': { naam: 'slepend motorschip', len: 30, l: [L('w', 'top', 0, 10, 8), L('w', 'top', 0, 10, 10.5), L('g', 'sb', 3, 4, 3), L('r', 'bb', -3, 4, 3), L('y', 'hek', 0, -14, 3)] },
  };
  const ziet = (sector, hoek) => {
    const a = Math.abs(hoek);
    if (sector === 'rond') return true;
    if (sector === 'top') return a <= 112.5;
    if (sector === 'hek') return a >= 112.5;
    if (sector === 'sb') return hoek >= 0 && hoek <= 112.5;
    if (sector === 'bb') return hoek <= 0 && hoek >= -112.5;
    return false;
  };
  const normHoek = (h) => { let a = ((h % 360) + 360) % 360; if (a > 180) a -= 360; return a; };

  // Wat zie je van schip `soort` als jij op peiling `hoek` (graden, met de klok mee vanaf zijn boeg) staat?
  // Dwars op het schip tekenen we de lichten breder uit elkaar dan in het echt (k), zodat je ze
  // ook bij een lang schip van voren nog los ziet.
  const breedte = (s) => Math.max(1, (s.len * 0.22) / Math.max(...s.l.map((l) => Math.abs(l.x)), 0.5));
  function zichtbaar(soort, hoek) {
    const s = SCHEPEN[soort]; if (!s) return [];
    const t = normHoek(hoek) * Math.PI / 180, k = breedte(s);
    const rx = -Math.cos(t), ry = Math.sin(t);       // rechts voor de kijker, in het schip
    return s.l.filter((l) => ziet(l.s, normHoek(hoek))).map((l) => ({ ...l, sx: l.x * k * rx + l.y * ry }));
  }
  // De lichten zoals je ze ziet in het donker, als SVG. Breedte schaalt met de lengte van het schip.
  function nachtBeeld(soort, hoek, { w = 320, h = 200, silhouet = false } = {}) {
    const s = SCHEPEN[soort]; if (!s) return svg(`0 0 ${w} ${h}`, '');
    const vis = zichtbaar(soort, hoek);
    const maxH = Math.max(...s.l.map((l) => l.h));
    const R = Math.max(...s.l.map((l) => Math.hypot(l.x * breedte(s), l.y)), s.len / 2, 3);
    const scx = (w * 0.4) / R, scy = (h * 0.6) / Math.max(maxH, 3);
    const cx = w / 2, by = h * 0.82;
    let inner = `<rect width="${w}" height="${h}" fill="#0b1630"/>` +
      `<rect y="${by}" width="${w}" height="${h - by}" fill="#0f2246"/>`;
    if (silhouet) {
      const t = normHoek(hoek) * Math.PI / 180, half = s.len / 2;
      const x1 = cx + (half * Math.sin(t)) * scx, x2 = cx - (half * Math.sin(t)) * scx;
      inner += `<line x1="${Math.min(x1, x2) - 4}" y1="${by}" x2="${Math.max(x1, x2) + 4}" y2="${by}" stroke="#2a3d66" stroke-width="6" stroke-linecap="round"/>`;
    }
    const r = Math.max(5, Math.min(9, w / 40));
    vis.forEach((l) => {
      const x = cx + l.sx * scx, y = by - l.h * scy;
      const c = LICHT[l.k];
      inner += `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="${c}" opacity="0.18"/>` +
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${l.flits ? ' class="flits"' : ''}/>`;
    });
    return svg(`0 0 ${w} ${h}`, inner, 'tk-nacht', `lichten van een ${s.naam}`);
  }

  // Bovenaanzicht met de sectoren van de lichten.
  const wig = (cx, cy, r, a1, a2, fill, op = 0.55) => {
    // hoeken in graden met de klok mee vanaf de boeg (boven)
    const p = (a) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
    const [x1, y1] = p(a1), [x2, y2] = p(a2);
    const groot = (a2 - a1) > 180 ? 1 : 0;
    return `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${groot} 1 ${x2},${y2} Z" fill="${fill}" fill-opacity="${op}" stroke="${fill}" stroke-width="1.5"/>`;
  };
  const SECTOR_KLEUR = { w: '#e9e3c4', r: K.rood, g: K.groen, y: K.geel, b: K.blauw };
  function sectorBeeld(soort, { maat = 260, labels = true, achtergrond = true } = {}) {
    const s = SCHEPEN[soort]; if (!s) return '';
    const c = maat / 2;
    let inner = achtergrond ? `<rect width="${maat}" height="${maat}" fill="#eef6fb" rx="12"/>` : '';
    const R = { top: c * 0.9, hek: c * 0.72, sb: c * 0.62, bb: c * 0.62, rond: c * 0.5 };
    const gedaan = new Set();
    s.l.forEach((l) => {
      const key = l.s + l.k;
      if (gedaan.has(key)) return; gedaan.add(key);
      const f = SECTOR_KLEUR[l.k];
      if (l.s === 'top') inner += wig(c, c, R.top, -112.5, 112.5, f, 0.5);
      if (l.s === 'hek') inner += wig(c, c, R.hek, 112.5, 247.5, f, 0.6);
      if (l.s === 'sb') inner += wig(c, c, R.sb, 0, 112.5, f, 0.6);
      if (l.s === 'bb') inner += wig(c, c, R.bb, -112.5, 0, f, 0.6);
      if (l.s === 'rond') inner += `<circle cx="${c}" cy="${c}" r="${R.rond}" fill="none" stroke="${f === '#e9e3c4' ? '#b9ae74' : f}" stroke-width="7" stroke-opacity="0.8"/>`;
    });
    inner += `<path d="M${c},${c - 30} C${c + 12},${c - 14} ${c + 11},${c + 16} ${c + 8},${c + 26} L${c - 8},${c + 26} C${c - 11},${c + 16} ${c - 12},${c - 14} ${c},${c - 30} Z" fill="#fff" stroke="${K.lijn}" stroke-width="2"/>`;
    if (labels) {
      const t = (x, y, txt, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="lbl small">${txt}</text>`;
      const heeft = (sec) => s.l.some((l) => l.s === sec);
      if (heeft('top')) inner += t(c, 16, 'toplicht 225°');
      if (heeft('sb')) inner += t(c + c * 0.62, c - 14, '112,5°', 'middle');
      if (heeft('bb')) inner += t(c - c * 0.62, c - 14, '112,5°', 'middle');
      if (heeft('hek')) inner += t(c, maat - 8, 'heklicht 135°');
      inner += t(c + 34, c + 4, 'SB', 'start') + t(c - 34, c + 4, 'BB', 'end');
    }
    return svg(`0 0 ${maat} ${maat}`, inner, 'tk-sector', `lichtsectoren van een ${s.naam}`);
  }

  // De drie koerssectoren rond een schip.
  function koersen(maat = 300) {
    const c = maat / 2, r = c * 0.92;
    let inner = `<rect width="${maat}" height="${maat}" fill="#eef6fb" rx="12"/>`;
    inner += wig(c, c, r, -112.5, 112.5, '#b9c7e6', 0.35) + wig(c, c, r, 112.5, 247.5, '#f6d6a8', 0.6);
    inner += wig(c, c, r, -6, 6, '#7c5cc4', 0.45);
    inner += `<path d="M${c},${c - 26} C${c + 10},${c - 12} ${c + 9},${c + 14} ${c + 7},${c + 22} L${c - 7},${c + 22} C${c - 9},${c + 14} ${c - 10},${c - 12} ${c},${c - 26} Z" fill="#fff" stroke="${K.lijn}" stroke-width="2"/>`;
    const t = (x, y, txt) => `<text x="${x}" y="${y}" text-anchor="middle" class="lbl small">${txt}</text>`;
    inner += t(c, 20, 'tegengesteld') + t(c - r * 0.62, c - 40, 'kruisend') + t(c + r * 0.62, c - 40, 'kruisend') +
      t(c, maat - 34, 'oplopend') + t(c, maat - 18, '(meer dan 22,5° achter dwars)');
    const p = (a, rr) => [c + rr * Math.sin(a * Math.PI / 180), c - rr * Math.cos(a * Math.PI / 180)];
    const [dx, dy] = p(90, r), [ex, ey] = p(112.5, r);
    inner += `<line x1="${c}" y1="${c}" x2="${dx}" y2="${dy}" stroke="${K.lijn}" stroke-dasharray="4 4"/>`;
    inner += `<text x="${dx - 4}" y="${dy - 6}" text-anchor="end" class="lbl small">dwars</text>`;
    inner += `<text x="${ex - 2}" y="${ey + 16}" text-anchor="end" class="lbl small">22,5°</text>`;
    return svg(`0 0 ${maat} ${maat}`, inner, 'tk-koers', 'koerssectoren');
  }

  /* ---------- Bruggen en sluizen ---------- */
  // lichten: lijst van kolommen bij de opening; elke kolom van boven naar onder: 'r','g','y'.
  // soort: 'beweeg' (gesloten beweegbare brug), 'vast' (vaste brug), 'sluis'.
  function brug({ soort = 'beweeg', links = [], rechts = [], midden = [], bord = null, hoogte = null, opening = '' } = {}) {
    const W = 320, H = 200;
    let inner = `<rect width="${W}" height="${H}" fill="#eef6fb"/>` +
      `<rect y="150" width="${W}" height="50" fill="${K.water}"/>`;
    if (soort === 'sluis') {
      inner += `<rect x="20" y="70" width="70" height="90" fill="#c9c2b4" stroke="${K.lijn}"/><rect x="230" y="70" width="70" height="90" fill="#c9c2b4" stroke="${K.lijn}"/>` +
        `<rect x="90" y="96" width="140" height="64" fill="#6b5a45" stroke="${K.lijn}"/><line x1="160" y1="96" x2="160" y2="160" stroke="${K.lijn}" stroke-width="2"/>` +
        `<text x="160" y="190" text-anchor="middle" class="lbl small">sluisdeuren</text>`;
    } else {
      inner += `<rect x="20" y="60" width="70" height="100" fill="#c9c2b4" stroke="${K.lijn}"/><rect x="230" y="60" width="70" height="100" fill="#c9c2b4" stroke="${K.lijn}"/>` +
        `<rect x="10" y="44" width="300" height="20" fill="${soort === 'vast' ? '#a7a29a' : '#7d8597'}" stroke="${K.lijn}"/>` +
        `<text x="160" y="190" text-anchor="middle" class="lbl small">${soort === 'vast' ? 'vaste brug' : 'beweegbare brug (gesloten)'}</text>`;
    }
    const lamp = (x, y, k) => `<circle cx="${x}" cy="${y}" r="9" fill="${{ r: K.rood, g: K.groen, y: K.geel }[k]}" stroke="${K.lijn}" stroke-width="1.5"/>`;
    const kolom = (x, ks, y0 = 82) => ks.map((k, i) => lamp(x, y0 + i * 22, k)).join('');
    inner += kolom(55, links) + kolom(265, rechts);
    if (midden.length) inner += midden.map((k, i) => lamp(160 + (i - (midden.length - 1) / 2) * 24, 78, k)).join('');
    if (bord) {
      const b = BORDEN[bord] ? BORDEN[bord](hoogte || undefined) : '';
      inner += `<g transform="translate(135,${soort === 'vast' ? 66 : 66}) scale(0.5)">${b}</g>`;
    }
    if (opening) inner += `<text x="160" y="140" text-anchor="middle" class="lbl">${opening}</text>`;
    return svg(`0 0 ${W} ${H}`, inner, 'tk-brug', 'brug of sluis');
  }
  const BRUG = {
    'rood': { links: ['r'], rechts: ['r'] },
    'roodgroen': { links: ['r', 'g'], rechts: ['r', 'g'] },
    'groen': { links: ['g'], rechts: ['g'] },
    'dubbelrood': { links: ['r', 'r'], rechts: ['r', 'r'] },
    'geel1': { links: ['r'], rechts: ['r'], midden: ['y'] },
    'geel2': { links: ['r'], rechts: ['r'], midden: ['y', 'y'] },
    'sluis-rood': { soort: 'sluis', links: ['r'], rechts: ['r'] },
    'sluis-roodgroen': { soort: 'sluis', links: ['r', 'g'], rechts: ['r', 'g'] },
    'sluis-groen': { soort: 'sluis', links: ['g'], rechts: ['g'] },
    'sluis-dubbelrood': { soort: 'sluis', links: ['r', 'r'], rechts: ['r', 'r'] },
    'sluis-dubbelgroen': { soort: 'sluis', links: ['g', 'g'], rechts: ['g', 'g'] },
    'vast-ruit1': { soort: 'vast', bord: 'D.1a' },
    'vast-ruit2': { soort: 'vast', bord: 'D.1b' },
    'vast-verboden': { soort: 'vast', bord: 'A.1' },
    'vast-hoogte': { soort: 'vast', bord: 'C.2', hoogte: '3,20' },
  };

  /* ---------- Schepen van bovenaf (voor de voorrangssituaties) ---------- */
  // kind: zeil | motor | spier | groot | surf | zeilmotor. kop: graden met de klok mee vanaf boven.
  // zeil: 'sb' | 'bb' (kant van het grootzeil) of null; fok: idem (voor de vlinderstand).
  // Romp met ronde boeg en smalle spiegel, dezelfde lijn als de lesboot op de andere pagina's.
  const ROMP = `<path d="M0,-19 C5.5,-13 8,-4 7.6,6 L6,15.5 Q0,17 -6,15.5 L-7.6,6 C-8,-4 -5.5,-13 0,-19 Z" fill="#fff" stroke="${K.lijn}" stroke-width="1.5" stroke-linejoin="round"/>`;
  const KUIP = '<path d="M-4.4,1 Q0,-2 4.4,1 L3.8,12 H-3.8 Z" fill="#e3e9f1"/>';
  function schip({ kind, x, y, kop = 0, zeil = null, fok = null, naam = '', schaal = 1, pijl = true }) {
    let romp = '', extra = '';
    if (kind === 'groot') {
      romp = `<rect x="-9" y="-46" width="18" height="92" rx="4" fill="#5b6785" stroke="${K.lijn}" stroke-width="1.5"/>` +
        `<path d="M-9,-38 Q0,-58 9,-38 Z" fill="#5b6785" stroke="${K.lijn}" stroke-width="1.5"/>` +
        `<rect x="-7" y="26" width="14" height="14" fill="#fff" stroke="${K.lijn}"/>` +
        [-30, -16, -2, 12].map((yy) => `<rect x="-6" y="${yy}" width="12" height="11" fill="#7b8499"/>`).join('');
    } else if (kind === 'motor' || kind === 'zeilmotor') {
      romp = `${ROMP}` +
        `<rect x="-4" y="-2" width="8" height="8" rx="1.5" fill="#d9dee8" stroke="${K.lijn}"/>` +
        `<rect x="-1.5" y="15" width="3" height="4" fill="${K.lijn}"/>`;
    } else if (kind === 'spier') {
      romp = `<path d="M0,-16 C4,-8 4,8 0,16 C-4,8 -4,-8 0,-16 Z" fill="#f4d58d" stroke="${K.lijn}" stroke-width="1.5"/>` +
        `<line x1="-11" y1="-3" x2="11" y2="3" stroke="${K.lijn}" stroke-width="2"/>` +
        `<ellipse cx="-11" cy="-3" rx="2" ry="4" fill="${K.lijn}"/><ellipse cx="11" cy="3" rx="2" ry="4" fill="${K.lijn}"/>`;
    } else if (kind === 'surf') {
      romp = `<path d="M0,-17 C4,-10 4,10 2,16 L-2,16 C-4,10 -4,-10 0,-17 Z" fill="#fff" stroke="${K.lijn}" stroke-width="1.5"/>`;
    } else {
      romp = ROMP + KUIP;
    }
    if (zeil && (kind === 'zeil' || kind === 'zeilmotor' || kind === 'surf')) {
      const d = zeil === 'sb' ? 1 : -1;
      const fd = (fok || zeil) === 'sb' ? 1 : -1;
      if (kind !== 'surf') extra += `<path d="M0,-15 Q${fd * 3},-9 ${fd * 5},-3" fill="none" stroke="#6a3fb5" stroke-width="2.5" stroke-linecap="round"/>`;
      extra += `<path d="M0,-4 Q${d * 8},3 ${d * 12},12" fill="none" stroke="#6a3fb5" stroke-width="3" stroke-linecap="round"/>` +
        `<circle cx="0" cy="-4" r="2" fill="${K.lijn}"/>`;
    }
    if (kind === 'zeilmotor') extra += `<rect x="-2.5" y="15" width="5" height="6" rx="1" fill="${K.zwart}"/>`;
    const lengte = kind === 'groot' ? 70 : 32;
    const pijlSvg = pijl ? `<line x1="0" y1="${-lengte / 2 - 8}" x2="0" y2="${-lengte / 2 - 30}" stroke="${K.lijn}" stroke-width="2" stroke-dasharray="4 3"/>` +
      `<path d="M-5,${-lengte / 2 - 28} L0,${-lengte / 2 - 38} L5,${-lengte / 2 - 28} Z" fill="${K.lijn}"/>` : '';
    // De naam staat dwars naast de romp, aan de kant zonder grootzeil: nooit over het schip heen.
    const kant = zeil === 'sb' ? -1 : 1, af = kant * ((kind === 'groot' ? 9 : kind === 'spier' ? 12 : 8) * schaal + (naam.length > 1 ? 17 : 12));
    const kr = kop * Math.PI / 180;
    const label = naam ? `<text x="${(x + af * Math.cos(kr)).toFixed(1)}" y="${(y + af * Math.sin(kr) + 5.5).toFixed(1)}" text-anchor="middle" class="lbl">${naam}</text>` : '';
    return `<g transform="translate(${x},${y}) rotate(${kop}) scale(${schaal})">${pijlSvg}${romp}${extra}</g>${label}`;
  }
  // Windpijl: komt van `van` (graden, 0 = van boven).
  function wind(x, y, van, len = 44) {
    return `<g transform="translate(${x},${y}) rotate(${van + 180})">` +
      `<line x1="0" y1="${len / 2}" x2="0" y2="${-len / 2 + 10}" stroke="#f08a24" stroke-width="4"/>` +
      `<path d="M-8,${-len / 2 + 12} L0,${-len / 2 - 2} L8,${-len / 2 + 12} Z" fill="#f08a24"/></g>` +
      `<text x="${x}" y="${y + len / 2 + 18}" text-anchor="middle" class="lbl small" fill="#c25e00">wind</text>`;
  }

  /* ---------- Vullen van placeholders ---------- */
  function teken(spec) {
    const [soort, rest = ''] = spec.split(':');
    if (soort === 'bord') return bord(rest);
    if (soort === 'ton') { const [t, n] = rest.split('#'); return ton(t, n); }
    if (soort === 'dag') return dag(rest);
    if (soort === 'nacht') { const [t, h = '0'] = rest.split('@'); return nachtBeeld(t, Number(h), { silhouet: true }); }
    if (soort === 'sector') return sectorBeeld(rest);
    if (soort === 'brug') return brug(BRUG[rest] || {});
    if (soort === 'koersen') return koersen();
    return '';
  }
  function vul(root = document) {
    root.querySelectorAll('[data-teken]').forEach((el) => {
      if (el.dataset.getekend) return;
      el.innerHTML = teken(el.dataset.teken);
      el.dataset.getekend = '1';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => vul());
  else vul();

  window.BT = { K, LICHT, SCHEPEN, BRUG, BORDEN, svg, bord, ton, dag, nachtBeeld, sectorBeeld, koersen, brug, schip, wind, zichtbaar, normHoek, teken, vul };
})();
