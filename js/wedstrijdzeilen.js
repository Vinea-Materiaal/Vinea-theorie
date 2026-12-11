/*
 * Wedstrijdzeilen (algemene kennis): eigen tekeningen en de oefening "Vlaggen en aftellen".
 *   <svg data-ws="naam">  → tekening (banen, startlijn, tijdlijn, regels 10–13 en 18, VMG)
 *   <span data-vlag="P">   → kleine seinvlag (P, X, V1 = eerste vervangwimpel, AP, B = protest, K = klassevlag)
 *   <div data-ws-drill>    → oefening met kaarten (vraag, keuzes, uitleg)
 * Wind komt in alle tekeningen van boven. Koersen in graden, met de klok mee vanaf boven.
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const RAD = Math.PI / 180;
  const KL = { fg: '#1d2747', muted: '#5b6b80', water: '#d2ebef', teal: '#00848e', paars: '#6c2888', oranje: '#e07a12', groen: '#2e9e4f', rood: '#c8202f', geel: '#f6c445', wind: '#f08a24' };

  /* ---------- Vlaggen ---------- */
  const VLAG = {
    P: { naam: 'P-vlag', svg: '<rect width="36" height="24" fill="#21468b"/><rect x="11" y="7" width="14" height="10" fill="#fff"/>' },
    X: { naam: 'X-vlag', svg: '<rect width="36" height="24" fill="#fff" stroke="#bbb"/><rect x="14" width="8" height="24" fill="#21468b"/><rect y="8" width="36" height="8" fill="#21468b"/>' },
    V1: { naam: 'Eerste vervangwimpel', svg: '<path d="M0 0 L36 12 L0 24 Z" fill="#21468b"/><path d="M0 5 L22 12 L0 19 Z" fill="#ffce00"/>' },
    AP: { naam: 'Uitstelwimpel (AP)', svg: '<path d="M0 0 L36 12 L0 24 Z" fill="#fff" stroke="#bbb"/><path d="M0 0 L7 2.3 V21.7 L0 24 Z M14 4.7 L21 7 V17 L14 19.3 Z M28 9.3 L36 12 L28 14.7 Z" fill="#c8202f"/>' },
    B: { naam: 'Protestvlag (rood)', svg: '<path d="M0 0 H36 L28 12 L36 24 H0 Z" fill="#c8202f"/>' },
    K: { naam: 'Klassevlag', svg: '<rect width="36" height="24" fill="#fff" stroke="#bbb"/><text x="18" y="17.5" text-anchor="middle" font-size="15" font-weight="800" fill="#6c2888" font-family="sans-serif">V</text>' },
  };
  const vlagSvg = (code, w = 36) => `<svg class="ws-vlag" viewBox="-1 -1 38 26" width="${w}" height="${(w * 26) / 38}" role="img" aria-label="${VLAG[code].naam}">${VLAG[code].svg}</svg>`;

  /* ---------- Hulp ---------- */
  const el = (tag, at, p) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; };
  const txt = (p, x, y, s, at = {}) => { const t = el('text', { x, y, 'font-size': 13, 'font-weight': 700, fill: KL.fg, 'text-anchor': 'middle', ...at }, p); t.textContent = s; return t; };
  const norm = (a) => ((a + 540) % 360) - 180;
  const dir = (h) => [Math.sin(h * RAD), -Math.cos(h * RAD)];

  function pijlDefs(s, id, kleur) {
    const d = el('defs', {}, s);
    const m = el('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 12, markerHeight: 12, markerUnits: 'userSpaceOnUse', orient: 'auto' }, d);
    el('path', { d: 'M0 0 L10 5 L0 10 Z', fill: kleur }, m);
    return `url(#${id})`;
  }
  let uid = 0;
  const pijl = (s, x1, y1, x2, y2, kleur, w = 2.5, extra = {}) => {
    const id = `ws-p${++uid}`;
    const m = pijlDefs(s, id, kleur);
    return el('path', { d: `M${x1} ${y1} L${x2} ${y2}`, stroke: kleur, 'stroke-width': w, fill: 'none', 'marker-end': m, ...extra }, s);
  };
  const windPijl = (s, x, y) => { pijl(s, x, y, x, y + 40, KL.wind, 4); txt(s, x, y - 6, 'wind', { fill: KL.wind }); };

  // Een boot van boven, boeg in de richting h. Giek aan lij (wind van boven). kleur = romp.
  function boot(s, x, y, h, kleur, label, schaal = 1) {
    const g = el('g', { transform: `translate(${x} ${y}) rotate(${h}) scale(${schaal})` }, s);
    el('path', { d: 'M0 -22 C8 -12 9 6 7 20 L-7 20 C-9 6 -8 -12 0 -22 Z', fill: kleur, stroke: '#1d2747', 'stroke-width': 1.2 }, g);
    const rel = norm(0 - h);                       // waar de wind vandaan komt, gezien vanaf de boeg
    const zijde = rel > 0 ? -1 : 1;                // wind van stuurboord → giek naar bakboord (links)
    const a = Math.min(80, Math.max(10, Math.abs(rel) / 2)) * RAD;
    const bx = zijde * Math.sin(a) * 22, by = -8 + Math.cos(a) * 22;
    el('path', { d: `M0 -8 Q${bx / 2 + zijde * Math.cos(a) * 7} ${(by - 8) / 2 + Math.sin(a) * 5} ${bx} ${by} Z`, fill: '#fff', stroke: '#1d2747', 'stroke-width': 1, 'stroke-linejoin': 'round' }, g);
    el('circle', { cx: 0, cy: -8, r: 2.4, fill: '#1d2747' }, g);
    if (label) {
      const t = txt(s, x, y + 5, label, { fill: '#fff', 'font-size': 13 });
      t.setAttribute('font-weight', 800);
    }
    return g;
  }
  const boei = (s, x, y, r = 8) => el('circle', { cx: x, cy: y, r, fill: KL.geel, stroke: KL.fg, 'stroke-width': 1.5 }, s);
  const water = (s, w, h) => el('rect', { x: 0, y: 0, width: w, height: h, fill: KL.water, rx: 10 }, s);
  const bijschrift = (s, x, y, regels, kleur, anchor = 'start') => regels.forEach((r, i) => txt(s, x, y + i * 16, r, { fill: kleur, 'text-anchor': anchor, 'font-size': 13 }));

  /* ---------- Tekeningen ---------- */
  const TEKEN = {
    // Op-en-neer met gate beneden
    updown(s) {
      s.setAttribute('viewBox', '0 0 260 300'); water(s, 260, 300); windPijl(s, 230, 22);
      boei(s, 130, 46); txt(s, 160, 50, '1', { 'text-anchor': 'start' });
      boei(s, 108, 236); boei(s, 152, 236); txt(s, 130, 262, 'gate', {});
      el('path', { d: 'M60 280 H200', stroke: KL.fg, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, s);
      txt(s, 130, 296, 'start en finish', { 'font-size': 11 });
      pijl(s, 112, 272, 124, 66, KL.paars, 2.5);
      pijl(s, 138, 66, 151, 218, KL.teal, 2.5);
      txt(s, 82, 170, 'kruisen', { fill: KL.paars, 'font-size': 12 });
      txt(s, 188, 160, 'voor de', { fill: KL.teal, 'font-size': 12 }); txt(s, 188, 175, 'wind', { fill: KL.teal, 'font-size': 12 });
    },
    // Oud olympisch: driehoek, dan op en neer ("appelflap, worst")
    olympisch(s) {
      s.setAttribute('viewBox', '0 0 260 300'); water(s, 260, 300); windPijl(s, 230, 22);
      boei(s, 130, 46); boei(s, 46, 150); boei(s, 130, 250);
      txt(s, 152, 50, '1'); txt(s, 30, 154, '2'); txt(s, 152, 260, '3');
      el('path', { d: 'M70 285 H190', stroke: KL.fg, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, s);
      txt(s, 130, 298, 'start', { 'font-size': 11 });
      pijl(s, 124, 238, 128, 66, KL.paars, 2.5);
      pijl(s, 120, 56, 58, 138, KL.teal, 2.5);
      pijl(s, 58, 164, 118, 240, KL.teal, 2.5);
      txt(s, 210, 150, 'appelflap', { fill: KL.teal, 'font-size': 12 });
      txt(s, 210, 166, '+ worst', { fill: KL.teal, 'font-size': 12 });
    },
    // Inner/outer: trapezium met binnen- en buitenlus
    innerouter(s) {
      s.setAttribute('viewBox', '0 0 260 300'); water(s, 260, 300); windPijl(s, 230, 22);
      boei(s, 80, 50); boei(s, 190, 80); boei(s, 80, 240); boei(s, 190, 220);
      txt(s, 62, 54, '1'); txt(s, 210, 84, '2'); txt(s, 62, 252, '3'); txt(s, 210, 232, '4');
      pijl(s, 96, 54, 176, 76, KL.fg, 2);
      el('path', { d: 'M80 66 V224', stroke: KL.paars, 'stroke-width': 2.5, 'stroke-dasharray': '6 5', fill: 'none' }, s);
      el('path', { d: 'M190 96 V204', stroke: KL.teal, 'stroke-width': 2.5, 'stroke-dasharray': '6 5', fill: 'none' }, s);
      txt(s, 120, 150, 'binnen', { fill: KL.paars, 'font-size': 12 });
      txt(s, 230, 150, 'buiten', { fill: KL.teal, 'font-size': 12 });
      txt(s, 130, 290, 'twee klassen tegelijk', { 'font-size': 11 });
    },
    // Schuine startlijn: het startschip ligt verder naar loef
    startlijn(s) {
      s.setAttribute('viewBox', '0 0 480 300'); water(s, 480, 300); windPijl(s, 440, 22);
      const pin = [70, 240], schip = [320, 150];
      el('path', { d: `M${pin[0]} ${pin[1]} H${schip[0] + 50}`, stroke: KL.muted, 'stroke-width': 1.5, 'stroke-dasharray': '2 4' }, s);
      txt(s, 210, 262, 'haaks op de wind', { fill: KL.muted, 'font-size': 12 });
      el('path', { d: `M${pin[0]} ${pin[1]} L${schip[0]} ${schip[1]}`, stroke: KL.fg, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, s);
      boei(s, pin[0], pin[1], 9); txt(s, pin[0], pin[1] + 28, 'startboei', { 'font-size': 12 });
      el('path', { d: `M${schip[0] - 26} ${schip[1] - 6} H${schip[0] + 26} L${schip[0] + 18} ${schip[1] + 10} H${schip[0] - 22} Z`, fill: KL.paars }, s);
      el('rect', { x: schip[0] - 6, y: schip[1] - 22, width: 12, height: 16, fill: '#fff', stroke: KL.paars }, s);
      txt(s, schip[0] + 6, schip[1] + 30, 'startschip', { 'font-size': 12 });
      el('path', { d: `M${schip[0]} ${schip[1] - 22} V${schip[1] - 46}`, stroke: KL.fg, 'stroke-width': 2 }, s);
      el('path', { d: `M${schip[0]} ${schip[1] - 46} h16 v10 h-16 z`, fill: '#21468b' }, s);
      el('path', { d: `M${schip[0] + 5} ${schip[1] - 43} h6 v4 h-6 z`, fill: '#fff' }, s);
      el('path', { d: `M${schip[0] + 50} ${schip[1]} V${pin[1]}`, stroke: KL.groen, 'stroke-width': 3 }, s);
      el('path', { d: `M${schip[0] + 30} ${schip[1]} h28`, stroke: KL.groen, 'stroke-width': 1.5, 'stroke-dasharray': '2 3' }, s);
      bijschrift(s, schip[0] + 58, schip[1] + 40, ['al hoogte', 'gewonnen'], KL.groen);
      boot(s, schip[0] - 40, schip[1] + 34, 315, KL.teal, '', 0.9);
      txt(s, schip[0] - 64, schip[1] - 30, '★ gunstig', { fill: KL.groen, 'font-size': 14 });
    },
    // Tijdlijn van de startprocedure
    tijdlijn(s) {
      s.setAttribute('viewBox', '0 0 560 190');
      const x = (min) => ({ 5: 60, 4: 190, 1: 370, 0: 490 })[min];
      el('path', { d: `M${x(5) - 20} 120 H${x(4) + 60}`, stroke: KL.fg, 'stroke-width': 3 }, s);
      el('path', { d: `M${x(4) + 60} 120 H${x(1) - 60}`, stroke: KL.fg, 'stroke-width': 3, 'stroke-dasharray': '4 6' }, s);
      el('path', { d: `M${x(1) - 60} 120 H${x(0) + 30}`, stroke: KL.fg, 'stroke-width': 3 }, s);
      [[5, 'omhoog', 'K', 'waarschuwingssein'], [4, 'omhoog', 'P', 'voorbereidingssein'], [1, 'omlaag', 'P', 'nog 1 minuut'], [0, 'omlaag', 'K', 'START']].forEach(([m, wat, v, n]) => {
        const xx = x(m);
        el('circle', { cx: xx, cy: 120, r: 7, fill: m === 0 ? KL.groen : KL.paars }, s);
        txt(s, xx, 146, m === 0 ? '0:00' : `${m}:00`, { 'font-size': 14, 'font-weight': 800 });
        txt(s, xx, 164, n, { 'font-size': 11, fill: m === 0 ? KL.groen : KL.muted });
        const fo = el('foreignObject', { x: xx - 20, y: 34, width: 40, height: 30 }, s);
        fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml">${vlagSvg(v, 36)}</div>`;
        pijl(s, xx, wat === 'omhoog' ? 98 : 68, xx, wat === 'omhoog' ? 72 : 96, wat === 'omhoog' ? KL.teal : KL.oranje, 2.5);
        txt(s, xx, 22, wat === 'omhoog' ? 'omhoog' : 'omlaag', { 'font-size': 11, fill: wat === 'omhoog' ? KL.teal : KL.oranje });
      });
      txt(s, 520, 186, 'met elk sein een geluid', { 'font-size': 11, fill: KL.muted, 'text-anchor': 'end' });
    },
    regel10(s) {
      s.setAttribute('viewBox', '0 0 300 230'); water(s, 300, 230); windPijl(s, 270, 22);
      boot(s, 90, 160, 45, KL.oranje, 'A', 1.3); boot(s, 210, 160, 315, KL.groen, 'B', 1.3);
      pijl(s, 112, 138, 140, 110, KL.oranje, 2, { 'stroke-dasharray': '4 4' });
      pijl(s, 188, 138, 160, 110, KL.groen, 2, { 'stroke-dasharray': '4 4' });
      txt(s, 90, 206, 'bakboordboeg', { 'font-size': 12, fill: KL.oranje });
      txt(s, 210, 206, 'stuurboordboeg', { 'font-size': 12, fill: KL.groen });
    },
    regel11(s) {
      s.setAttribute('viewBox', '0 0 300 230'); water(s, 300, 230); windPijl(s, 270, 22);
      boot(s, 124, 112, 45, KL.oranje, 'A', 1.3); boot(s, 166, 156, 45, KL.groen, 'B', 1.3);
      txt(s, 76, 84, 'loef', { fill: KL.oranje }); txt(s, 220, 200, 'lij', { fill: KL.groen });
      txt(s, 76, 200, 'met overlap', { fill: KL.muted, 'font-size': 12 });
    },
    regel12(s) {
      s.setAttribute('viewBox', '0 0 300 230'); water(s, 300, 230); windPijl(s, 270, 22);
      boot(s, 96, 170, 45, KL.oranje, 'A', 1.3); boot(s, 176, 96, 45, KL.groen, 'B', 1.3);
      txt(s, 150, 214, 'vrij achter', { fill: KL.oranje, 'font-size': 12 });
      txt(s, 220, 140, 'vrij voor', { fill: KL.groen, 'font-size': 12 });
    },
    regel13(s) {
      s.setAttribute('viewBox', '0 0 300 230'); water(s, 300, 230); windPijl(s, 270, 22);
      boot(s, 100, 130, 0, KL.oranje, 'A', 1.3);
      el('path', { d: 'M72 100 A40 40 0 0 1 128 100', stroke: KL.oranje, 'stroke-width': 2, fill: 'none', 'stroke-dasharray': '4 3' }, s);
      boot(s, 200, 140, 315, KL.groen, 'B', 1.3);
      txt(s, 100, 200, 'gaat overstag', { fill: KL.oranje, 'font-size': 12 });
      txt(s, 210, 200, 'aan de wind', { fill: KL.groen, 'font-size': 12 });
    },
    regel18(s) {
      s.setAttribute('viewBox', '0 0 320 260'); water(s, 320, 260); windPijl(s, 290, 22);
      const b = [210, 168];
      el('circle', { cx: b[0], cy: b[1], r: 84, fill: 'none', stroke: KL.fg, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, s);
      boei(s, b[0], b[1], 9);
      txt(s, 12, 252, 'zone: 3 bootlengtes', { 'font-size': 12, fill: KL.muted, 'text-anchor': 'start' });
      el('path', { d: `M${b[0]} ${b[1]} L${b[0] - 84} ${b[1]}`, stroke: KL.muted, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, s);
      boot(s, 150, 98, 170, KL.groen, 'B'); boot(s, 112, 104, 170, KL.oranje, 'A');
      el('path', { d: `M156 124 Q176 196 ${b[0] - 2} ${b[1] + 20} Q236 172 234 122`, stroke: KL.groen, 'stroke-width': 2, fill: 'none', 'stroke-dasharray': '5 4' }, s);
      txt(s, 168, 62, 'binnen', { fill: KL.groen, 'font-size': 12 }); txt(s, 84, 66, 'buiten', { fill: KL.oranje, 'font-size': 12 });
    },
    vmg(s) {
      s.setAttribute('viewBox', '0 0 480 290'); water(s, 480, 290); windPijl(s, 450, 22);
      const O = [120, 255], k = 32;
      el('path', { d: `M${O[0]} ${O[1]} V30`, stroke: KL.muted, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, s);
      txt(s, O[0], 24, 'naar de bovenboei', { 'font-size': 12, fill: KL.muted });
      [[35, 4.0, KL.oranje, 'hoog, langzaam'], [45, 5.0, KL.groen, 'beste VMG'], [62, 5.6, KL.teal, 'laag, snel']].forEach(([a, v, c, n], i) => {
        const d = dir(a), e = [O[0] + d[0] * v * k, O[1] + d[1] * v * k];
        pijl(s, O[0], O[1], e[0], e[1], c, 3);
        el('path', { d: `M${e[0]} ${e[1]} H${O[0]}`, stroke: c, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, s);
        const vm = (v * Math.cos(a * RAD)).toFixed(1).replace('.', ',');
        txt(s, 320, 74 + i * 52, `${n}`, { 'text-anchor': 'start', fill: c });
        txt(s, 320, 92 + i * 52, `${a}° · ${String(v).replace('.', ',')} kn → VMG ${vm} kn`, { 'text-anchor': 'start', fill: KL.fg, 'font-size': 12, 'font-weight': 400 });
      });
      boot(s, O[0], O[1], 45, KL.paars, '', 0.7);
      txt(s, 320, 248, 'Voorbeeldgetallen.', { 'text-anchor': 'start', fill: KL.muted, 'font-size': 11, 'font-weight': 400 });
    },
  };
  const ICOON = {
    offshore: '<rect width="80" height="80" rx="10" fill="#d2ebef"/><path d="M0 56 q10 -8 20 0 t20 0 t20 0 t20 0 V80 H0 Z" fill="#7fc6cf"/><path d="M28 52 H58 L54 58 H32 Z" fill="#6c2888"/><path d="M44 50 V18 L62 48 Z" fill="#fff" stroke="#1d2747"/>',
    fleet: '<rect width="80" height="80" rx="10" fill="#d2ebef"/>' + [[16, 30], [34, 22], [52, 32], [24, 54], [44, 50], [62, 56]].map(([x, y]) => `<path d="M${x} ${y} l4 -12 l4 12 z" fill="#fff" stroke="#1d2747"/>`).join(''),
    match: '<rect width="80" height="80" rx="10" fill="#d2ebef"/><path d="M22 54 l8 -26 l8 26 z" fill="#e07a12" stroke="#1d2747"/><path d="M44 54 l8 -26 l8 26 z" fill="#00848e" stroke="#1d2747"/><text x="40" y="72" font-size="11" text-anchor="middle" font-weight="800" fill="#1d2747">1 : 1</text>',
    team: '<rect width="80" height="80" rx="10" fill="#d2ebef"/>' + [[12, '#e07a12'], [26, '#e07a12'], [44, '#00848e'], [58, '#00848e']].map(([x, c]) => `<path d="M${x} 52 l5 -18 l5 18 z" fill="${c}" stroke="#1d2747"/>`).join('') + '<text x="40" y="70" font-size="11" text-anchor="middle" font-weight="800" fill="#1d2747">2 : 2</text>',
  };

  /* ---------- Oefening: vlaggen en aftellen ---------- */
  const KAARTEN = [
    { vlag: 'P', vraag: 'Deze vlag gaat omhoog. Wat betekent dat?', opties: ['Voorbereidingssein: nog 4 minuten', 'Waarschuwingssein: nog 5 minuten', 'Individuele terugroep', 'De start is uitgesteld'], goed: 0,
      uitleg: 'De P-vlag is het voorbereidingssein. Hij gaat 4 minuten voor de start omhoog en op 1 minuut weer omlaag.' },
    { vlag: 'K', vraag: 'De klassevlag van jouw klasse gaat omhoog. Hoeveel tijd heb je nog tot de start?', opties: ['5 minuten', '4 minuten', '1 minuut', 'Je bent gestart'], goed: 0,
      uitleg: 'De klassevlag is het waarschuwingssein: nog 5 minuten. Hij gaat bij de start weer omlaag.' },
    { vlag: 'P', vraag: 'De P-vlag gaat omlaag, met een lang geluid. Wat betekent dat?', opties: ['Nog 1 minuut', 'De start is nu', 'De start is uitgesteld', 'Nog 4 minuten'], goed: 0,
      uitleg: 'P omlaag = nog 1 minuut. Vanaf nu gaat het om tijd, plaats en snelheid op de lijn.' },
    { vlag: 'K', vraag: 'De klassevlag gaat omlaag. Wat gebeurt er nu?', opties: ['Het startsein: je mag over de lijn', 'Nog 1 minuut', 'Algemene terugroep', 'De wedstrijd is afgebroken'], goed: 0,
      uitleg: 'Klassevlag omlaag (met geluid) is het startsein.' },
    { vlag: 'X', vraag: 'Vlak na het startsein gaat deze vlag omhoog. Wat betekent dat?', opties: ['Individuele terugroep: één of meer boten waren te vroeg', 'Algemene terugroep: iedereen opnieuw', 'De start is uitgesteld', 'Er wordt geprotesteerd'], goed: 0,
      uitleg: 'X = individuele terugroep. Was jij te vroeg, dan vaar je helemaal terug achter de lijn en start je opnieuw. De rest vaart door.' },
    { vlag: 'V1', vraag: 'Vlak na het startsein gaat deze wimpel omhoog, met twee geluiden. Wat nu?', opties: ['Algemene terugroep: de hele start overnieuw', 'Individuele terugroep', 'Nog 1 minuut', 'De baan wordt ingekort'], goed: 0,
      uitleg: 'De eerste vervangwimpel = algemene terugroep: te veel boten te vroeg of onduidelijk wie. Iedereen keert terug; 1 minuut nadat de wimpel zakt begint een nieuwe procedure.' },
    { vlag: 'AP', vraag: 'Vóór de start gaat deze wimpel omhoog. Wat betekent dat?', opties: ['Uitstel: de start wordt later', 'Algemene terugroep', 'Protest', 'Voorbereidingssein'], goed: 0,
      uitleg: 'AP = uitstel, bijvoorbeeld omdat de wind draait of wegvalt. 1 minuut nadat hij zakt begint de procedure opnieuw.' },
    { vlag: 'B', vraag: 'Een boot zet na een aanvaring deze vlag uit en roept iets naar jou. Wat betekent dat?', opties: ['De boot protesteert tegen jou', 'De boot geeft op', 'De boot heeft hulp nodig', 'De boot was te vroeg gestart'], goed: 0,
      uitleg: 'Rode vlag + "protest" roepen = protest. Je kunt een strafrondje draaien (vaak twee keer rond) of het later laten uitzoeken.' },
    { vraag: 'Het is 3 minuten voor de start. Welke vlaggen hangen bij het startschip?', opties: ['Klassevlag en P-vlag', 'Alleen de klassevlag', 'Alleen de P-vlag', 'Geen vlaggen'], goed: 0,
      uitleg: 'Tussen 4 en 1 minuut hangen allebei. Na 1 minuut alleen nog de klassevlag.' },
    { vraag: 'Het is 30 seconden voor de start. Welke vlag hangt er nog?', opties: ['Alleen de klassevlag', 'Klassevlag en P-vlag', 'Alleen de P-vlag', 'Geen vlaggen'], goed: 0,
      uitleg: 'P is op 1 minuut gezakt; de klassevlag zakt pas bij het startsein.' },
  ];
  const schud = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  function drill(root) {
    let volgorde = schud(KAARTEN.map((_, i) => i)), pos = 0, goed = 0, gedaan = 0;
    const verhaal = root.querySelector('.verhaal'), keuzes = root.querySelector('.keuzes'), uitleg = root.querySelector('.uitleg'), teller = root.querySelector('.teller');
    function toon() {
      const k = KAARTEN[volgorde[pos]];
      verhaal.innerHTML = (k.vlag ? `<span class="ws-vlag-groot">${vlagSvg(k.vlag, 66)}</span>` : '') + `<span>${k.vraag}</span>`;
      uitleg.hidden = true; uitleg.innerHTML = '';
      const opts = schud(k.opties.map((t, i) => ({ t, i })));
      keuzes.innerHTML = '';
      opts.forEach(({ t, i }) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
        b.addEventListener('click', () => {
          gedaan++; if (i === k.goed) goed++;
          keuzes.querySelectorAll('button').forEach((x) => { x.disabled = true; });
          b.classList.add(i === k.goed ? 'goed' : 'fout');
          if (i !== k.goed) keuzes.querySelectorAll('button')[opts.findIndex((o) => o.i === k.goed)].classList.add('goed');
          uitleg.hidden = false; uitleg.innerHTML = `<b>${i === k.goed ? 'Goed.' : 'Niet goed.'}</b> ${k.uitleg}`;
          teller.textContent = `Kaart ${pos + 1} van ${volgorde.length} · ${goed} van ${gedaan} goed`;
        });
        keuzes.appendChild(b);
      });
      teller.textContent = `Kaart ${pos + 1} van ${volgorde.length}` + (gedaan ? ` · ${goed} van ${gedaan} goed` : '');
    }
    root.querySelector('[data-actie="volgende"]').addEventListener('click', () => {
      pos++; if (pos >= volgorde.length) { volgorde = schud(volgorde); pos = 0; goed = 0; gedaan = 0; }
      toon();
    });
    toon();
  }

  function init() {
    document.querySelectorAll('svg[data-ws]').forEach((s) => { const f = TEKEN[s.dataset.ws]; if (f) f(s); });
    document.querySelectorAll('[data-vlag]').forEach((e) => { e.innerHTML = vlagSvg(e.dataset.vlag, +(e.dataset.w || 48)); });
    document.querySelectorAll('svg[data-icoon]').forEach((s) => { s.setAttribute('viewBox', '0 0 80 80'); s.innerHTML = ICOON[s.dataset.icoon]; });
    document.querySelectorAll('[data-ws-drill]').forEach(drill);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
