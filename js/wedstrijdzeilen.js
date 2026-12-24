/*
 * Wedstrijdzeilen (algemene kennis): eigen tekeningen en de oefening "Vlaggen en aftellen".
 *   <svg data-baan="naam"> → baan met stapsgewijze uitleg per rak
 *   <svg data-ws="naam">  → tekening (startlijn, tijdlijn, regels 10–13 en VMG)
 *   <span data-vlag="P">   → kleine seinvlag (P, X, V1 = eerste vervangwimpel, AP, B = protest, K = klassevlag)
 *   <div data-ws-drill>    → oefening met kaarten (vraag, keuzes, uitleg)
 * Wind komt in alle tekeningen van boven. Koersen in graden, met de klok mee vanaf boven.
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const RAD = Math.PI / 180;
  const KL = { fg: '#1d2747', muted: '#5b6b80', water: '#d2ebef', teal: '#00848e', paars: '#6c2888', oranje: '#e07a12', groen: '#2e9e4f', rood: '#c8202f', geel: '#f6c445', wind: '#27516a' };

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
    const g = el('g', { transform: `translate(${x} ${y}) rotate(${h}) scale(${schaal * 42 / 51})` }, s);
    el('use', { href: '#ws-romp', color: kleur }, g);
    const rel = norm(-h), zijde = rel > 0 ? -1 : 1;
    const a = Math.min(80, Math.abs(rel) / 2) * RAD;
    const bx = zijde * Math.sin(a) * 29, by = -12 + Math.cos(a) * 29;
    el('path', { d: `M0 -12 Q${bx / 2 + zijde * Math.cos(a) * 9} ${(by - 12) / 2 + Math.sin(a) * 7} ${bx} ${by} Z`,
      fill: '#fff', stroke: KL.fg, 'stroke-width': 1.6 }, g);
    el('circle', { cx: 0, cy: -12, r: 2.4, fill: KL.fg }, g);
    if (label) {
      const lx = x + (label === 'A' ? -42 : 32);
      el('circle', { cx: lx, cy: y, r: 11, fill: KL.fg }, s);
      txt(s, lx, y + 5, label, { fill: '#fff', 'font-size': 14 });
    }
    return g;
  }
  const boei = (s, x, y, r = 8) => el('circle', { cx: x, cy: y, r, fill: KL.geel, stroke: KL.fg, 'stroke-width': 1.5 }, s);
  const water = (s, w, h) => el('rect', { x: 0, y: 0, width: w, height: h, fill: KL.water, rx: 10 }, s);
  const bijschrift = (s, x, y, regels, kleur, anchor = 'start') => regels.forEach((r, i) => txt(s, x, y + i * 16, r, { fill: kleur, 'text-anchor': anchor, 'font-size': 13 }));

  /* De lijnen tonen de volgorde, niet de slagen van het kruisrak.
     Een rak loopt vanaf de vorige ronding tot en met de volgende ronding.
     Per rak: pad, positie van de pijl op het pad, uitleg. */
  const startRak = 'Kruis vanaf de startlijn op naar 1. Houd de boei bij het ronden aan bakboord.';
  const oversteek = 'Vaar van 1 naar 2. Houd ook boei 2 aan bakboord en val af naar de gate.';
  const trapezium = {
    merken: [[242, 70, '1'], [80, 104, '2'], [49, 300, '3'], [106, 300, '3'], [242, 270, '4']],
    lijnen: [[190, 310, 338, 'Start', 250, 361], [134, 200, 171, 'Finish', 167, 130]],
  };
  const banen = {
    // World Sailing, Appendix S, L2 en TW3.
    updown: {
      merken: [[171, 83, '1'], [84, 260, '2s'], [164, 260, '2p']],
      lijnen: [[78, 258, 334, 'Start / finish', 168, 371]],
      rakken: [
        ['M222 348 V83 A51 51 0 0 0 120 83', .37, startRak],
        ['M120 83 V260 C120 313 196 313 196 260', .38, 'Vaar voor de wind tussen 2s en 2p door. Hier kies je 2p. Houd die boei links en draai terug naar de wind.'],
        ['M196 260 V83 A25 25 0 0 0 146 83', .34, 'Kruis opnieuw op naar 1. Rond de bovenboei weer aan bakboord.'],
        ['M146 83 L130 348', .46, 'Vaar voor de wind door naar de finish. Je hoeft nu geen gateboei te ronden.'],
      ],
    },
    olympisch: {
      merken: [[190, 108, '1'], [105, 192, '2'], [190, 276, '3']],
      lijnen: [[159, 293, 345, 'Start', 226, 368], [142, 288, 44, 'Finish', 182, 32]],
      rakken: [
        ['M257 362 V108 C257 41 185 60 147 98', .39, startRak],
        ['M147 98 L79 166 A37 37 0 0 0 79 218', .43, 'Vaar met ruime wind naar de zijboei 2. Gijp bij de boei om koers te zetten naar 3.'],
        ['M79 218 L172 294 A25 25 0 0 0 215 276', .29, 'Vaar het tweede ruime rak naar 3 en loef op. De driehoek is nu klaar.'],
        ['M215 276 V108 A25 25 0 0 0 165 108', .38, 'Kruis weer op naar 1. Rond de boei verder door dan de eerste keer.'],
        ['M165 108 C165 186 145 222 145 276 A45 45 0 0 0 235 276', .26, 'Vaar nu rechtstreeks naar 3. Je slaat de zijboei over. Rond 3 aan bakboord.'],
        ['M235 276 V22', .49, 'Kruis door tot je de finishlijn boven 1 passeert. Je hoeft 1 niet opnieuw te ronden.'],
      ],
    },
    // Dutch Youth Regatta 2019, baan B. Beide klassen gebruiken dezelfde kaart.
    binnen: {
      ...trapezium,
      rakken: [
        ['M290 360 V70 C290 18 218 18 218 70', .43, startRak],
        ['M218 70 V270 A24 24 0 0 0 266 270', .29, 'Val af en vaar naar 4. Rond 4 aan bakboord. Je blijft aan de startkant van de baan.'],
        ['M266 270 V70 Q266 40 236 46', .4, 'Kruis terug naar 1. Dit keer ga je na de ronding naar de andere kant van de baan.'],
        ['M236 46 L75 80 Q50 85 55 112', .42, oversteek],
        ['M55 112 L80 300 A26 26 0 0 0 132 300', .38, 'Vaar voor de wind naar gate 3 en tussen de twee boeien door. Rond hier de rechterboei op de kaart.'],
        ['M132 300 L178 146', .48, 'Kruis op naar de finish, rechts van 2 op de kaart.'],
      ],
    },
    buiten: {
      ...trapezium,
      rakken: [
        ['M290 360 V70 C290 37 268 27 236 34', .36, startRak],
        ['M236 34 L73 68 Q35 76 43 112', .4, oversteek],
        ['M43 112 L68 300 C68 356 139 356 139 300', .38, 'Vaar tussen de boeien van gate 3 en rond hier de rechterboei op de kaart. Je gaat terug naar 2.'],
        ['M139 300 L106 104 C101 70 52 75 58 112', .36, 'Kruis op naar 2. Blijf op deze helft van de baan en rond 2 weer aan bakboord.'],
        ['M58 112 L84 300 A22 22 0 0 0 128 300', .39, 'Vaar nogmaals tussen de boeien van gate 3. Rond hier weer de rechterboei op de kaart.'],
        ['M128 300 L178 146', .48, 'Kruis op naar de finish. Je hoeft niet meer terug naar 2.'],
      ],
    },
  };

  function tekenBaan(s) {
    const { merken, lijnen, rakken } = banen[s.dataset.baan];
    s.setAttribute('viewBox', '0 0 332 380');
    water(s, 332, 380);
    windPijl(s, 34, 33);
    for (const [links, rechts, y, naam, tx, ty] of lijnen) {
      el('path', { d: 'M' + links + ' ' + y + ' H' + rechts, stroke: KL.fg, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, s);
      boei(s, links, y, 5);
      el('use', { href: '#ws-rib', transform: 'translate(' + rechts + ' ' + y + ') scale(.59)' }, s);
      txt(s, tx, ty, naam, { 'font-size': 16 });
    }
    for (const [x, y, nummer] of merken) {
      boei(s, x, y, 13);
      txt(s, x, y + 5.5, nummer, { 'font-size': 16 });
    }
    const lagen = rakken.map(([d, fractie], i) => {
      const kleur = i < rakken.length / 2 ? KL.paars : '#006e78';
      const g = el('g', { fill: kleur, 'stroke-linecap': 'round' }, s);
      el('path', { d, stroke: KL.water, fill: 'none', 'stroke-width': 8, 'stroke-linecap': 'butt' }, g);
      const lijn = el('path', { d, stroke: kleur, fill: 'none', 'stroke-width': 3.5 }, g);
      // Plaats de pijl op het rechte deel van het rak, in de lokale vaarrichting.
      const lengte = lijn.getTotalLength() * fractie;
      const a = lijn.getPointAtLength(lengte), b = lijn.getPointAtLength(lengte + 1);
      const hoek = Math.atan2(b.y - a.y, b.x - a.x) / RAD;
      el('path', { d: 'M10 0 L-8 -7 L-8 7 Z', transform: 'translate(' + a.x + ' ' + a.y + ') rotate(' + hoek + ')' }, g);
      return g;
    });

    const figuur = s.closest('figure');
    const balk = document.createElement('div');
    balk.className = 'ws-rakken';
    const volg = document.createElement('button'), alles = document.createElement('button');
    volg.type = alles.type = 'button';
    alles.textContent = 'Hele baan';
    balk.append(volg, alles);
    const melding = document.createElement('p');
    melding.setAttribute('aria-live', 'polite');
    figuur.querySelector('figcaption').append(balk, melding);
    let actief;
    function toon(n) {
      actief = n;
      lagen.forEach((g, i) => g.setAttribute('opacity', n === -1 || n === i ? 1 : .15));
      volg.textContent = n === -1 ? 'Volg de baan' : n === rakken.length - 1 ? 'Opnieuw' : 'Volgend rak';
      alles.hidden = n === -1;
      melding.textContent = n === -1 ? '' : 'Rak ' + (n + 1) + ' van ' + rakken.length + '. ' + rakken[n][2];
    }
    volg.addEventListener('click', () => toon((actief + 1) % rakken.length));
    alles.addEventListener('click', () => { toon(-1); volg.focus({ preventScroll: true }); });
    toon(-1);
  }

  /* ---------- Tekeningen ---------- */
  const TEKEN = {
    // Schuine startlijn: het startschip ligt verder naar loef
    startlijn(s) {
      s.setAttribute('viewBox', '0 0 412 280'); water(s, 412, 280);
      pijl(s, 362, 32, 362, 72, KL.wind, 4); txt(s, 362, 24, 'wind', { fill: KL.wind, 'font-size': 16 });
      const pin = [58, 226], schip = [258, 146];
      el('path', { d: `M${pin[0]} ${pin[1]} H${schip[0] + 50}`, stroke: KL.muted, 'stroke-width': 1.5, 'stroke-dasharray': '2 4' }, s);
      txt(s, 210, 250, 'haaks op de wind', { fill: KL.muted, 'font-size': 16 });
      el('path', { d: `M${pin[0]} ${pin[1]} L${schip[0]} ${schip[1]}`, stroke: KL.fg, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, s);
      boei(s, pin[0], pin[1], 9); txt(s, pin[0], pin[1] + 32, 'startboei', { 'font-size': 16 });
      el('use', { href: '#ws-rib', transform: `translate(${schip}) scale(1.25)` }, s);
      txt(s, schip[0], 98, 'startschip', { 'font-size': 16 });
      el('path', { d: `M${schip[0] + 50} ${schip[1]} V${pin[1]}`, stroke: KL.groen, 'stroke-width': 3 }, s);
      el('path', { d: `M${schip[0] + 22} ${schip[1]} h28`, stroke: KL.groen, 'stroke-width': 1.5, 'stroke-dasharray': '2 3' }, s);
      ['al hoogte', 'gewonnen'].forEach((q, i) => txt(s, schip[0] + 57, 182 + 20 * i, q, { fill: KL.groen, 'text-anchor': 'start', 'font-size': 16 }));
      boot(s, schip[0] - 42, schip[1] + 38, 315, KL.teal, '', 0.9);
      txt(s, schip[0] - 28, schip[1] - 8, '★ gunstig', { fill: KL.groen, 'text-anchor': 'end', 'font-size': 16 });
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
      txt(s, 77, 212, 'wind van links', { 'font-size': 12 });
      txt(s, 225, 212, 'wind van rechts', { 'font-size': 12 });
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
    vmg(s) {
      // Dezelfde instellingen als bij de keuze erboven en het model eronder.
      const polar = AHW.boatPolar(AH.boatKey, AHW.tws('matig'), false);
      const schaal = 188 * AHM.KN / polar.at(65);
      s.setAttribute('viewBox', '0 0 362 316');
      water(s, 362, 316);
      windPijl(s, 321, 29);
      txt(s, 86, 24, 'naar de bovenboei');
      pijl(s, 63, 180, 63, 37, KL.fg, 1.8);
      const rijen = [[30, '#425e90'], [45, KL.paars], [65, '#006971']];
      for (const [i, [hoek, kleur]] of rijen.entries()) {
        const v = polar.at(hoek) / AHM.KN, hoogte = v * Math.cos(hoek * RAD);
        const x = 63 + v * schaal * Math.sin(hoek * RAD), y = 180 - hoogte * schaal;
        pijl(s, 63, 180, x, y, kleur, 3.5);
        el('path', { d: `M63 ${y} H${x}`, stroke: kleur, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, s);
        el('circle', { cx: 63, cy: y, r: 4, fill: kleur }, s);
        txt(s, x + 7, y, hoek + '°', { fill: kleur, 'text-anchor': 'start', 'font-size': 15 });
        const rij = 245 + i * 27;
        txt(s, 65, rij, hoek + '°', { fill: kleur, 'font-size': 15 });
        txt(s, 174, rij, AH.fmt(v, 1) + ' kn', { 'font-size': 15 });
        txt(s, 290, rij, AH.fmt(hoogte, 1) + ' kn', { 'font-size': 15 });
      }
      for (const [x, titel] of [[65, 'Hoek'], [174, 'Vaart'], [290, 'VMG']]) txt(s, x, 218, titel);
    },
  };
  const ICOON = {
    offshore: '<rect width="80" height="80" rx="10" fill="#d2ebef"/><path d="M0 56 q10 -8 20 0 t20 0 t20 0 t20 0 V80 H0 Z" fill="#7fc6cf"/><path d="M28 52 H58 L54 58 H32 Z" fill="#6c2888"/><path d="M44 50 V18 L62 48 Z" fill="#fff" stroke="#1d2747"/>',
    fleet: '<rect width="80" height="80" rx="10" fill="#d2ebef"/>' + [[16, 30], [34, 22], [52, 32], [24, 54], [44, 50], [62, 56]].map(([x, y]) => `<path d="M${x} ${y} l4 -12 l4 12 z" fill="#fff" stroke="#1d2747"/>`).join(''),
    match: '<rect width="80" height="80" rx="10" fill="#d2ebef"/><path d="M22 54 l8 -26 l8 26 z" fill="#e07a12" stroke="#1d2747"/><path d="M44 54 l8 -26 l8 26 z" fill="#00848e" stroke="#1d2747"/><text x="40" y="73" font-size="17" text-anchor="middle" font-weight="800" fill="#1d2747">1 : 1</text>',
    team: '<rect width="80" height="80" rx="10" fill="#d2ebef"/>' + [[12, '#e07a12'], [26, '#e07a12'], [44, '#00848e'], [58, '#00848e']].map(([x, c]) => `<path d="M${x} 52 l5 -18 l5 18 z" fill="${c}" stroke="#1d2747"/>`).join('') + '<text x="40" y="72" font-size="17" text-anchor="middle" font-weight="800" fill="#1d2747">2 : 2</text>',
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
      uitleg: 'De eerste vervangwimpel = algemene terugroep: het comité kan bijvoorbeeld niet alle vroege starters herkennen. Eén minuut na het zakken volgt het nieuwe waarschuwingssein.' },
    { vlag: 'AP', vraag: 'Vóór de start gaat deze wimpel omhoog. Wat betekent dat?', opties: ['Uitstel: de start wordt later', 'Algemene terugroep', 'Protest', 'Voorbereidingssein'], goed: 0,
      uitleg: 'AP = uitstel, bijvoorbeeld omdat de wind draait of wegvalt. Normaal volgt één minuut na het zakken het waarschuwingssein, tenzij er opnieuw uitstel of afbreken wordt aangegeven.' },
    { vlag: 'B', vraag: 'Een boot zet na een aanvaring deze vlag uit en roept iets naar jou. Wat betekent dat?', opties: ['De boot protesteert tegen jou', 'De boot geeft op', 'De boot heeft hulp nodig', 'De boot was te vroeg gestart'], goed: 0,
      uitleg: 'Met de rode vlag en de roep “Protest!” laat de boot weten dat hij wil protesteren. Voorkom eerst verder contact. Kijk bij de uitleg over straffen wat je daarna kunt doen.' },
    { vraag: 'Het is 3 minuten voor de start. Welke vlaggen hangen bij het startschip?', opties: ['Klassevlag en P-vlag', 'Alleen de klassevlag', 'Alleen de P-vlag', 'Geen vlaggen'], goed: 0,
      uitleg: 'Tussen 4 en 1 minuut hangen allebei. Na 1 minuut alleen nog de klassevlag.' },
    { vraag: 'Het is 30 seconden voor de start. Welke vlag hangt er nog?', opties: ['Alleen de klassevlag', 'Klassevlag en P-vlag', 'Alleen de P-vlag', 'Geen vlaggen'], goed: 0,
      uitleg: 'P is op 1 minuut gezakt; de klassevlag zakt pas bij het startsein.' },
  ];
  const schud = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  function drill(root) {
    let volgorde = schud(KAARTEN.map((_, i) => i)), pos = 0, goed = 0, gedaan = 0;
    const verhaal = root.querySelector('.verhaal'), keuzes = root.querySelector('.keuzes'), uitleg = root.querySelector('.uitleg'), teller = root.querySelector('.teller');
    const volgende = root.querySelector('[data-actie="volgende"]');
    function toon() {
      volgende.disabled = true;
      volgende.textContent = pos === volgorde.length - 1 ? 'Nieuwe ronde' : 'Volgende kaart';
      const k = KAARTEN[volgorde[pos]];
      verhaal.innerHTML = (k.vlag ? `<span class="ws-vlag-groot">${vlagSvg(k.vlag, 66)}</span>` : '') + `<span>${k.vraag}</span>`;
      verhaal.tabIndex = -1;
      uitleg.hidden = true; uitleg.innerHTML = '';
      const opts = schud(k.opties.map((t, i) => ({ t, i })));
      keuzes.innerHTML = '';
      opts.forEach(({ t, i }) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
        b.addEventListener('click', () => {
          volgende.disabled = false;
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
    volgende.addEventListener('click', () => {
      pos++; if (pos >= volgorde.length) { volgorde = schud(volgorde); pos = 0; goed = 0; gedaan = 0; }
      toon();
      verhaal.focus();
    });
    toon();
  }

  // Elke proef houdt zijn eigen voortgang. De vlaggen en de zelftest tellen apart.
  function proef(root, stappen) {
    if (!root) return;   // de proef staat op de andere pagina (wedstrijdzeilen of wedstrijdtactiek)
    const fig = root.querySelector('svg'), kop = root.querySelector('h3');
    const opties = root.querySelector('.keuzes'), feedback = root.querySelector('.ws-feedback');
    const verder = root.querySelector('.ws-volgende');
    let index = 0;
    function toon() {
      const stap = stappen[index];
      const label = stap.teken(fig);
      fig.setAttribute('aria-label', label);
      root.querySelector('figcaption').textContent = label;
      root.querySelector('.ws-stap').textContent = 'Kies zelf · ' + (index + 1) + ' van ' + stappen.length;
      kop.textContent = stap.vraag;
      feedback.replaceChildren();
      opties.replaceChildren();
      verder.hidden = true;
      for (const [tekst, goed, uitleg] of stap.keuzes) {
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.textContent = tekst;
        knop.addEventListener('click', () => {
          if (!verder.hidden) return;
          knop.classList.add(goed ? 'goed' : 'fout');
          feedback.classList.toggle('ws-fout', !goed);
          feedback.textContent = (goed ? 'Goed. ' : 'Probeer nog eens. ') + uitleg;
          if (goed) {
            for (const b of opties.children) {
              b.setAttribute('aria-disabled', 'true');
              if (b !== knop) b.disabled = true;
            }
            verder.textContent = stap.verder || 'Opnieuw oefenen';
            verder.hidden = false;
          }
        });
        opties.append(knop);
      }
    }
    verder.addEventListener('click', () => {
      index = (index + 1) % stappen.length;
      toon();
      kop.focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
    });
    toon();
  }

  function startbeeld(s, hoek) {
    s.replaceChildren();
    s.setAttribute('viewBox', '0 0 340 226');
    water(s, 340, 226);
    const rechts = hoek > 0;
    const dx = 88 * Math.tan(hoek * RAD);
    pijl(s, 170 + dx, 38, 170, 126, KL.wind, 5);
    txt(s, 170, 24, rechts ? 'Wind van rechtsboven' : 'Wind van linksboven');
    el('path', { d: 'M45 155 H295', stroke: KL.fg, 'stroke-width': 2, 'stroke-dasharray': '7 5' }, s);
    boei(s, 45, 155, 10);
    txt(s, 45, 204, 'Boei');
    el('use', { href: '#ws-rib', transform: 'translate(295 155) scale(.9)' }, s);
    txt(s, 285, 204, 'Startschip');
    txt(s, 170, 176, 'startlijn', { fill: KL.muted, 'font-size': 12 });
    return 'Startboei links, startschip rechts. De wind komt 8° van ' + (rechts ? 'rechts.' : 'links.');
  }

  // Romplengte 42. De dwarslijn loopt door het uiteinde van het roer (57 van 51 schaaleenheden).
  function ronding(s, laat, eerder = false) {
    s.replaceChildren();
    s.setAttribute('viewBox', '0 0 350 386');
    water(s, 350, 386);
    const x = 213, y = 247, r = 3 * 42;
    const boeg = y - Math.sqrt(r * r - 80 * 80) - (eerder ? 32 : 0);
    const hek = boeg - 57 * 42 / 51, boegB = hek + (laat ? -13 : 15);
    el('circle', { cx: x, cy: y, r, stroke: KL.paars, 'stroke-width': 2, fill: '#fff', 'fill-opacity': .45, 'stroke-dasharray': '6 5' }, s);
    windPijl(s, 46, 34);
    txt(s, 282, 124, 'zonegrens', { fill: KL.paars });
    boei(s, x, y, 10);
    txt(s, x, y + 34, 'benedenboei');
    el('path', { d: 'M133 210 V244 Q133 320 214 320 Q297 320 297 242', fill: 'none', stroke: KL.teal, 'stroke-width': 2, 'stroke-dasharray': '5 5' }, s);
    pijl(s, 297, 244, 297, 214, KL.teal);
    el('path', { d: 'M80 ' + hek + ' H164 M186 ' + hek + ' H222', stroke: KL.fg, 'stroke-dasharray': '3 3', 'stroke-width': 1.5 }, s);
    boot(s, 133, boeg - 26 * 42 / 51, 180, KL.teal, 'A');
    boot(s, 175, boegB - 26 * 42 / 51, 180, KL.paars, 'B');
    txt(s, 232, hek + 4, 'dwarslijn A', { 'text-anchor': 'start' });
    txt(s, 34, 235, 'vaart');
    pijl(s, 32, 246, 32, 285, KL.fg, 3);
    return (eerder ? 'Vlak vóór de zone. ' : 'De boeg van A bereikt de zone. ') +
      'B vaart rechts van A. De boeg van B ligt ' + (laat ? 'achter' : 'voorbij') + ' de dwarslijn bij het roer van A.';
  }

  function proeven() {
    const rechts = s => startbeeld(s, 8);
    proef(document.querySelector('[data-proef="lijn"]'), [
      { teken: rechts, vraag: 'Bij welk uiteinde begin je hoger?', verder: 'Leg je keuze uit',
        keuzes: [
          ['Bij de boei', false, 'Volg de windpijl terug naar waar de wind vandaan komt. Welk uiteinde ligt aan die kant?'],
          ['Bij het startschip', true, 'Je begint daar verder tegen de wind in.'],
        ] },
      { teken: rechts, vraag: 'Hoe laat je dit op het water zien?', verder: 'Draai de wind',
        keuzes: [
          ['Ik leg mijn boeg in de wind en kijk welk uiteinde vóór me ligt.', true, 'Kijk vanuit het midden van de lijn. Het startschip ligt iets vóór je.'],
          ['Ik kijk waar de meeste boten liggen.', false, 'Drukte vertelt je weinig over de hoek van de lijn. Gebruik de windrichting.'],
        ] },
      { teken: s => startbeeld(s, -8), vraag: 'De wind draait. Waar ligt het voordeel nu?',
        keuzes: [
          ['Bij de boei', true, 'Nu ligt de boei verder naar loef. Controleer het hieronder met de windschuif.'],
          ['Bij het startschip', false, 'De wind komt nu van links. Kijk opnieuw naar de twee uiteinden.'],
        ] },
    ]);
    proef(document.querySelector('[data-proef="ronden"]'), [
      { teken: s => ronding(s, false, true), vraag: 'Wie ligt aan de binnenkant van de komende bocht?', verder: 'Vaar naar de zone',
        keuzes: [
          ['A', false, 'Beide boten houden de boei links in hun vaarrichting. Welke boot past tussen de andere en de boei?'],
          ['B', true, 'B vaart tussen A en de boei. Kijk nu wat er gebeurt als A de zone bereikt.'],
        ] },
      { teken: s => ronding(s, false), vraag: 'Waarom moet A hier ruimte geven aan B?', verder: 'Laat B iets later komen',
        keuzes: [
          ['B overlapt aan de binnenkant als A de zone bereikt.', true, 'De boeg van B is al voorbij de dwarslijn bij het roer van A. A moet B de boei laten ronden.'],
          ['Wie binnen ligt, krijgt altijd ruimte, ook zonder overlap bij de zone.', false, 'Kijk wanneer de eerste romp de cirkel raakt. Waar ligt de boeg van B ten opzichte van het roer van A?'],
        ] },
      { teken: s => ronding(s, true), vraag: 'B komt nu pas ín de zone naast A. Wie geeft merktekenruimte?',
        keuzes: [
          ['A geeft ruimte aan B', false, 'Op het beslissende moment ligt B volledig achter de dwarslijn. De overlap ontstaat pas daarna.'],
          ['B geeft ruimte aan A', true, 'Zodra A de zone bereikt, ligt B nog vrij achter. In deze situatie blijft B ruimte geven, ook na het ontstaan van overlap.'],
        ] },
    ]);

    // Dezelfde polar en afronding als onder #v11-1.
    const P = AHW.boatPolar(AH.boatKey, AHW.tws('matig'), false);
    const snel = t => P.at(t) / AHM.KN;
    const kn = v => AH.fmt(v, 1) + ' kn';
    const hoogte = t => kn(snel(t) * Math.cos(t * RAD));
    const teken = s => {
      s.replaceChildren();
      s.setAttribute('viewBox', '0 0 336 210');
      water(s, 336, 210);
      windPijl(s, 168, 31);
      for (const [t, x, kleur] of [[45, 75, KL.paars], [65, 244, KL.teal]]) {
        const lengte = 76 * snel(t) / snel(65);
        boot(s, x, 127, t, kleur, '', 1.1);
        pijl(s, x + Math.sin(t * RAD) * 29, 127 - Math.cos(t * RAD) * 29,
          x + Math.sin(t * RAD) * lengte, 127 - Math.cos(t * RAD) * lengte, kleur, 4);
        txt(s, x, 176, t + '° · ' + kn(snel(t)), { 'font-size': 15 });
      }
      return AH.BOAT_NAMES[AH.boatKey].name + ' bij matige wind. Op 45° vaar je ' + kn(snel(45)) + ', op 65° ' + kn(snel(65)) + '.';
    };
    proef(document.querySelector('[data-proef="hoogte"]'), [
      { teken, vraag: 'Welke koers levert in een minuut meer hoogte op?', verder: 'Verklaar het verschil',
        keuzes: [
          ['45°', true, 'Je VMG is ' + hoogte(45) + ' op 45° en ' + hoogte(65) + ' op 65°.'],
          ['65°', false, 'Je vaart harder, maar hoeveel van die vaart gaat opzij? Vergelijk het deel van elke pijl dat omhoog wijst.'],
        ] },
      { teken, vraag: 'Wat zeg je tegen de cursist die nog hoger wil varen?',
        keuzes: [
          ['Hoe hoger, hoe beter.', false, 'Knijp je te hoog, dan verliezen je zeilen druk. Wat doet dat met je vaart?'],
          ['Kijk of je genoeg vaart houdt om meer hoogte te winnen.', true, 'Zoek met de schuif in het model de beste combinatie van koers en snelheid.'],
        ] },
    ]);
  }

  function init() {
    document.querySelectorAll('svg[data-baan]').forEach(tekenBaan);
    document.querySelectorAll('svg[data-ws]').forEach((s) => { const f = TEKEN[s.dataset.ws]; if (f) f(s); });
    document.querySelectorAll('[data-vlag]').forEach((e) => { e.innerHTML = vlagSvg(e.dataset.vlag, +(e.dataset.w || 48)); });
    document.querySelectorAll('svg[data-icoon]').forEach((s) => { s.setAttribute('viewBox', '0 0 80 80'); s.innerHTML = ICOON[s.dataset.icoon]; });
    document.querySelectorAll('[data-ws-drill]').forEach(drill);
    proeven();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
