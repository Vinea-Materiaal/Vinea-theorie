/* Surf, basis 5 en toepassing 3. Zijaanzichten met de neus naar rechts.
 * De standen en de verdeling van de draagkracht zijn schematisch. */
(() => {
  'use strict';
  const { C, V, el, text, arrow } = AH;
  const lijn = (g, d, stroke, breedte, fill = 'none') =>
    el('path', { d, fill, stroke, 'stroke-width': breedte, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);

  function water(s, y) {
    el('rect', { x: 0, y, width: 480, height: 190, fill: C.water }, s);
    lijn(s, `M0 ${y}H480`, C.waterDeep, 2);
    for (const [x, dy] of [[22, 24], [72, 12], [221, 19], [327, 34], [397, 12], [428, 31]]) {
      lijn(s, `M${x} ${y + dy}h24`, '#fff', 2);
    }
  }

  // Lokale oorsprong op de achterste onderrand. Mastvoet op (205, -20).
  function plank(g) {
    lijn(g, 'M19 -2 L13 48 Q18 57 29 42 L47 -2Z', C.fg, 2, '#657796');
    lijn(g, 'M0 -16 Q51 -21 205 -20 Q276 -20 331 -38 Q346 -40 340 -27 Q300 0 220 0 H4Z', C.fg, 2.5, '#fff');
    lijn(g, 'M10 -8 L206 -9 Q272 -9 310 -23', C.lp, 4);
    lijn(g, 'M28 -19 Q42 -37 57 -20 M102 -20 Q116 -39 131 -20', C.fg, 4);
    lijn(g, 'M194 -22H216', C.fg, 5);
  }

  // Oorsprong bij de mastvoet. Het onderlijk sluit bij ongeveer 12° achterover.
  function tuig(g) {
    lijn(g, 'M0 -8 L-126 -35 L-170 -126 Q-149 -264 -52 -365 L-12 -375 Q8 -300 0 -8Z', C.fg, 2, C.sail);
    lijn(g, 'M-14 -365 L-50 -355 Q-89 -312 -110 -265 L-13 -295Z', C.lp, 1, C.lp);
    lijn(g, 'M-16 -268 L-116 -244 L-128 -214 L-15 -239Z', C.accent, 1, C.accent);
    lijn(g, 'M-15 -212 L-140 -188 L-158 -126 L-122 -54 L-14 -30Z', C.muted, 1.5, '#d8edf8');
    lijn(g, 'M-7 -322 L-83 -307 M-4 -276 L-111 -253 M-3 -224 L-141 -198 M-1 -164 L-164 -147 M0 -70 H-142', C.muted, 1.5);
    lijn(g, 'M0 0 Q8 -300 -12 -375', C.fg, 5);
    lijn(g, 'M0 -126 H-170', C.fg, 6);
  }

  AH.viz('surf-plane', ({ root, stage, controls }) => {
    const s = AH.svg(stage, { viewBox: [0, 0, 480, 346], bg: C.sky, label: 'De natte lengte van de plank en de verdeling van de draagkracht bij toenemende snelheid' });
    const fasen = ['Stil', 'Weinig vaart', 'Aanplaneren', 'In planee', 'Vol in planee'];
    const snelheid = AH.slider(controls, { label: 'Snelheid', min: 0, max: 4, value: 2, fmt: i => fasen[i] });
    const uit = AH.readouts(controls);
    const lengte = uit.add('Nat deel', C.lp);
    const draagt = uit.add('Meeste steun', C.drijf);
    const oordeel = AH.verdict(controls);
    const WL = 98;
    water(s, WL);
    const sporen = AH.waterMarks(s, { box: [0, WL + 6, 480, 165], n: 20 });
    const bord = el('g', {}, s);
    plank(bord);
    const maat = el('g', {}, s);
    const vaart = arrow(s, { color: C.fg, width: 4 });
    const fase = text(s, 22, 24, '', { anchor: 'start', size: 19 });
    el('rect', { x: 0, y: 203, width: 480, height: 143, fill: '#f3f7f9' }, s);
    const pijlen = [C.kracht, C.drijf, C.lp].map((kleur, i) => {
      text(s, 80 + 160 * i, 325, ['Zwaartekracht', 'Drijfkracht', 'Lift'][i], { fill: kleur, size: 17 });
      return arrow(s, { color: kleur, width: 6 });
    });
    pijlen[0].set([80, 217], [80, 303]);
    const nul = text(s, 400, 294, '0', { size: 17, fill: C.lp });
    function teken() {
      const i = snelheid.value;
      const lift = [0, 0.1, 0.45, 0.75, 0.9][i];
      const nat = [304, 288, 246, 157, 104][i];
      const hoek = [0, 1, 2.8, 3.5, 3.5][i];
      // Laat de getekende bodem precies bij de maatstreep de waterlijn snijden.
      const t = nat <= 220 ? 0 : (160 - Math.sqrt(25600 - 160 * (nat - 220))) / 80;
      const [x, y] = V.rot([nat, -27 * t * t], -hoek);
      AH.attr(bord, { transform: `translate(62 ${WL - y}) rotate(${-hoek})` });
      maat.replaceChildren();
      for (const p of [62, 62 + x]) {
        el('line', { x1: p, x2: p, y1: WL + 4, y2: 176, stroke: C.lp, 'stroke-width': 2, 'stroke-dasharray': '4 5' }, maat);
      }
      lijn(maat, `M62 164v10 m0 -5 h${x} m0 -5v10`, C.lp, 3);
      text(maat, 62 + x / 2, 188, 'nat deel', { fill: C.lp, size: 17 });
      vaart.set([302, 24], [302 + i * 38, 24]);
      fase.textContent = fasen[i];
      pijlen[1].set([240, 303], [240, 303 - 86 * (1 - lift)]);
      pijlen[2].set([400, 303], [400, 303 - 86 * lift]);
      nul.style.display = i ? 'none' : '';
      lengte.set(['lang', 'lang', 'korter', 'kort', 'zeer kort'][i]);
      draagt.set(lift < 0.5 ? 'drijfkracht' : 'lift');
      oordeel.set([
        'Zonder vaart draagt de drijfkracht het hele gewicht.',
        'De plank duwt water opzij. De lift is nog klein.',
        'Het water duwt de bodem omhoog. De neus komt vrij en de drijfkracht neemt af.',
        'Je glijdt op het achterste deel. De lift draagt het meeste gewicht.',
        'Er raakt nog maar weinig bodem het water. De vin blijft onder water.',
      ][i]);
    }
    snelheid.on(teken);
    teken();
    if (!AH.reduceMotion) AH.loop(root, dt => sporen.update(dt, [-55 * snelheid.value, 0]));
    else sporen.update(0, [0, 0]);
  });

  AH.viz('downforce', ({ stage, controls }) => {
    const s = AH.svg(stage, { viewBox: [0, 0, 480, 298], bg: C.sky, label: 'De surfer belast de plank via de giek, de trapeze of rechtstreeks via de voorste voet' });
    water(s, 228);
    plank(el('g', { transform: 'translate(77 234)' }, s));
    const g = el('g', { transform: 'translate(282 214)' }, s);
    tuig(g);
    // Surfer van opzij, voorste voet rechts.
    lijn(g, 'M-162 -6 L-147 -41 L-127 -66 L-87 -42 L-60 -6', C.fg, 13);
    lijn(g, 'M-164 -5h11 M-62 -5h15', C.fg, 9);
    lijn(g, 'M-127 -66 L-148 -110', C.accent, 24);
    lijn(g, 'M-145 -105 L-94 -112 L-42 -126 M-145 -105 L-150 -119 L-122 -126', C.fg, 9);
    for (const [x, y, r] of [[-153, -134, 13], [-122, -126, 5], [-42, -126, 5]]) {
      el('circle', { cx: x, cy: y, r, fill: '#f2c29b', stroke: C.fg, 'stroke-width': 2 }, g);
    }
    lijn(g, 'M-140 -68 L-116 -80', C.fg, 10);
    const koord = lijn(g, '', C.muted, 3);
    const ingang = arrow(g, { color: C.kracht, width: 5 });
    const druk = arrow(g, { color: C.kracht, width: 5 });
    const naam = text(g, 0, 0, '', { fill: C.kracht, size: 17 });
    const plek = text(g, 0, 0, '', { fill: C.kracht, size: 17 });
    const keuze = AH.choice(controls, {
      label: 'Hoe geef je druk?', value: 0,
      options: ['Handen', 'Trapeze', 'Voorste voet'].map((label, value) => ({ label, value })),
    });
    const route = AH.readouts(controls).add('Druk op het dek');
    const uitleg = AH.verdict(controls);
    function teken(i) {
      const voet = i === 2;
      const x = voet ? -56 : 0;
      AH.attr(koord, { d: i === 1 ? 'M-105 -126 L-116 -80 L-74 -126' : 'M-105 -126 Q-90 -39 -74 -126', stroke: i === 1 ? C.kracht : C.muted });
      ingang.set([i ? -90 : -42, -126], [i ? -90 : -42, -79]).show(!voet);
      druk.set([x, 0], [x, 51]);
      AH.attr(naam, { x: i === 0 ? -42 : -88, y: -152, text: ['handen', 'trapeze', ''][i] });
      AH.attr(plek, { x, y: 66, text: voet ? 'voetdruk' : 'mastvoetdruk' });
      route.set(voet ? 'onder de voet' : 'bij de mastvoet');
      uitleg.set([
        'Laat je heupen zakken en hang met lange armen aan de giek. De mast geeft de druk door.',
        'Hang in je trapeze. De strakke koorden trekken de giek omlaag, ook als je de handen ontspant.',
        'Duw met je voorste voet op de plank. Zo verplaats je druk naar voren zonder tussenkomst van de mast.',
      ][i]);
    }
    keuze.on(teken);
    teken(keuze.value);
  });

  // Halve wind, dezelfde schaal voor beide surfers als in het rekenvoorbeeld bij Wind.
  document.querySelectorAll('[data-plane-vaart]').forEach(host => {
    const v = +host.dataset.planeVaart;
    const s = AH.svg(host, { viewBox: [0, 0, 376, 342], bg: C.sky, label: `Halve wind bij ${v} knopen vaart en 12 knopen wind van links` });
    const mast = [200, 202];
    const hoek = Math.atan2(12, v) / AH.RAD;
    Surf.plank(s, mast[0], mast[1] + .12 * 196, 196, 63);
    const zeil = el('g', { transform: `translate(${mast}) rotate(${15 - hoek})` }, s);
    lijn(zeil, 'M0 0 Q28 25 0 116 Q-28 25 0 0', C.muted, 2);
    lijn(zeil, 'M0 0 Q31 34 0 116', C.fg, 4);
    const y = mast[1] - v * 10;
    const start = [80, y], kop = [200, y];
    arrow(s, { color: C.werkelijk, width: 5 }).set(start, kop);
    arrow(s, { color: C.vaart, width: 5 }).set(kop, mast);
    arrow(s, { color: C.schijn, width: 5 }).set(start, mast);
    text(s, 140, y - 17, 'werkelijke wind', { fill: C.werkelijk, size: 16 });
    text(s, 219, y + 13, 'vaartwind', { fill: C.vaart, anchor: 'start', size: 16 });
    text(s, 219, y + 33, v + ' kn', { fill: C.vaart, anchor: 'start', size: 16 });
    text(s, 85, y + 60, 'schijnbare wind', { fill: C.schijn, size: 16 });
    AH.arc(s, { color: C.schijn, width: 2 }).set(mast, 36, 0, -hoek);
    text(s, 159, 183, Math.round(hoek) + '°', { fill: C.schijn, size: 16 });
  });

  AH.viz('gap', ({ stage, controls }) => {
    const s = AH.svg(stage, { viewBox: [0, 0, 480, 380], bg: C.sky, label: 'Kantel het tuig achterover en vergelijk de plek van het zeilpunt met die van het draaipunt' });
    water(s, 319);
    const g = el('g', { transform: 'translate(282 306) scale(.75)' }, s);
    plank(el('g', { transform: 'translate(-205 20)' }, g));
    const zeil = el('g', {}, g);
    tuig(zeil);
    const d = V.rot([-64, -168], -12)[0];
    const hulp = el('line', { stroke: C.moment, 'stroke-width': 3, 'stroke-dasharray': '6 5' }, g);
    const zp = AH.point(g, { r: 8, label: 'Zp', color: C.zp }).labelPos(-15, -12, 'end');
    AH.point(g, { r: 8, label: 'Dp', color: C.moment }).labelPos(0, 41, 'middle').set([d, 10]);
    g.querySelectorAll('text').forEach(t => { t.style.fontSize = '22px'; });
    const ruimte = lijn(g, '', C.moment, 3);
    const label = text(s, 121, 278, '', { fill: C.moment, anchor: 'end', size: 16 });
    const stand = AH.slider(controls, { label: 'Tuig naar achteren', min: 0, max: 12, value: 0, fmt: v => v === 0 ? 'rechtop' : v === 12 ? 'laag' : 'schuin' });
    const uit = AH.readouts(controls);
    const punt = uit.add('Zeilpunt', C.zp);
    const effect = uit.add('Neus wil', C.moment);
    const oordeel = AH.verdict(controls);
    function teken() {
      const a = -stand.value, p = V.rot([-64, -168], a), onderlijk = V.rot([-126, -35], a);
      AH.attr(zeil, { transform: `rotate(${a})` });
      AH.attr(hulp, { x1: p[0], y1: p[1], x2: p[0], y2: 10 });
      zp.set(p);
      const [x, y] = onderlijk;
      AH.attr(ruimte, { d: `M${x} ${y}h-60 M${x - 60} ${y}V0h60` });
      AH.attr(label, { y: 306 + y * .375, text: a === -12 ? 'bijna dicht' : 'ruimte' });
      punt.set(a === -12 ? 'boven Dp' : 'vóór Dp');
      effect.set(a === -12 ? 'rechtdoor' : 'afvallen');
      oordeel.set(a === -12 ? 'Onderlijk dicht bij het dek. Het afvallende moment is hier verdwenen.' :
        a === 0 ? 'De zeilkracht duwt de neus naar lij. Om rechtdoor te varen moet je bijsturen.' :
        'Het zeilpunt gaat naar achteren. De arm wordt kleiner en je hoeft minder bij te sturen.');
    }
    stand.on(teken);
    teken();
  });
})();
