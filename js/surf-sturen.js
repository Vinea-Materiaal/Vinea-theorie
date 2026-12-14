/* Surf, zeilsturing en boardsturing. In de les isoleren we steeds één sturend effect. */
(() => {
  'use strict';
  const { C, el, arrow, arc, point, text, V, RAD } = AH;
  const rand = { stroke: C.fg, 'stroke-width': 2, 'stroke-linejoin': 'round' };

  function lijn(g, [x1, y1], [x2, y2], stroke, width = 2, dash = null) {
    el('line', { x1, y1, x2, y2, stroke, 'stroke-width': width, 'stroke-dasharray': dash }, g);
  }

  function maat(g, a, b, kleur = C.moment) {
    const n = V.mul(V.perp(V.norm(V.sub(b, a))), 6);
    lijn(g, a, b, kleur, 3);
    for (const p of [a, b]) lijn(g, V.add(p, n), V.sub(p, n), kleur, 2.5);
  }

  // Dezelfde mastvoet en hetzelfde draaipunt bij beide standen.
  const kantelen = document.querySelector('[data-sturen="kantelen"]');
  if (kantelen) {
    const s = AH.svg(kantelen, {
      viewBox: [0, 0, 470, 274], label: 'Tuig naar achteren om op te loeven, naar voren om af te vallen.',
    });
    el('rect', { x: 0, y: 198, width: 470, height: 75, fill: C.water, opacity: 0.6 }, s);
    for (const kant of [-1, 1]) {
      const g = el('g', { transform: 'translate(' + (kant < 0 ? 116 : 354) + ' 192)' }, s);
      const hoek = 19 * kant;
      text(g, 0, -173, kant < 0 ? 'Oploeven' : 'Afvallen', { cls: 'lbl big' });
      el('path', { d: 'M-85 8 L-90 32 L-81 29 L-72 8 M-8 9 L-10 53 Q-2 57 4 53 L9 9Z', fill: '#d9dee8', ...rand }, g);
      el('path', { d: 'M-97 0 H54 Q85 0 101 -9 Q96 11 63 12 H-88Z', fill: '#fff', ...rand }, g);
      const tuig = el('g', { transform: 'translate(24 0) rotate(' + hoek + ')' }, g);
      el('path', { d: 'M0 -3 Q-4 -99 0 -151 L-19 -147 Q-63 -89 -79 -34Z', fill: C.sail, ...rand }, tuig);
      el('path', { d: 'M-3 -148 L-19 -145 L-41 -111 L-4 -109Z', fill: C.lp }, tuig);
      el('path', { d: 'M-3 -12 L-3 -27 L-72 -34Z', fill: C.water }, tuig);
      el('path', { d: 'M-4 -109L-42 -111M-4 -85L-56 -87M-4 -62L-65 -64', fill: 'none', stroke: C.muted }, tuig);
      lijn(tuig, [0, 0], [0, -153], C.fg, 4);
      lijn(tuig, [0, -38], [-82, -34], C.fg, 4);
      const zp = V.add([24, 0], V.rot([-24, -71], hoek));
      lijn(g, zp, [zp[0], 6], C.kracht, 2, '5 4');
      maat(g, [0, 6], [zp[0], 6]);
      point(g, { color: C.kracht }).set(zp);
      point(g, { color: C.moment }).set([0, 6]);
      text(g, zp[0] + kant * 23, zp[1], 'Zp', { fill: C.kracht, size: 16 });
      text(g, -kant * 23, 28, 'Dp', { fill: C.moment, size: 16 });
      text(g, 0, 68, kant < 0 ? 'Zp achter Dp' : 'Zp vóór Dp', { size: 16 });
    }
  }

  AH.viz('zeillab', ({ stage, controls }) => {
    const s = AH.svg(stage, { viewBox: [0, 0, 462, 370], bg: C.water,
      label: 'Plank van bovenaf. Verplaats het drukpunt en vergelijk het moment om het draaipunt.' });
    const x = 209, y = 190, schaal = 1.6;
    Surf.plank(s, x, y, 270, 89);
    const g = el('g', {}, s);
    // De sleepcirkel blijft bij hertekenen bestaan zodat de vinger de stip vasthoudt.
    const sleep = el('circle', { r: 23, fill: 'transparent' }, s);

    const koers = AH.choice(controls, { label: 'Situatie', value: 'half', options: [
      { value: 'half', label: 'Halve wind' }, { value: 'voor', label: 'Voor de wind' }, { value: 'plane', label: 'In planee' },
    ] });
    const plek = AH.slider(controls, { label: 'Drukpunt', min: -40, max: 40, step: 5, value: -20, fmt: (v) => {
      if (!v) return 'midden';
      const kant = koers.value === 'voor' ? (v < 0 ? 'links' : 'rechts') : (v < 0 ? 'achter' : 'voor');
      return Math.abs(v) + ' cm ' + kant;
    } });
    const kracht = AH.slider(controls, { label: 'Dwarskracht', min: 0, max: 150, step: 10, value: 100, fmt: (v) => v + ' N' });
    const uit = AH.readouts(controls);
    const arm = uit.add('Arm', C.moment);
    const moment = uit.add('Moment', C.moment);
    const resultaat = AH.verdict(controls);
    AH.legend(controls, [[C.werkelijk, 'wind'], [C.kracht, 'drukpunt (Zp) en kracht'], [C.moment, 'draaipunt (Dp), arm en moment']]);

    function teken() {
      g.replaceChildren();
      const voor = koers.value === 'voor', plane = koers.value === 'plane';
      // In planee ligt Dp in dit voorbeeld 30 cm verder naar achteren.
      const dp = [x, y + (plane ? 30 * schaal : 0)];
      const zp = voor ? [x + plek.value * schaal, y - 32] : [x + 39, y - plek.value * schaal];
      const voet = [x, y - 0.12 * 270];
      const mast = V.add(zp, voor ? [-70, 13] : [-38, -48]);
      const eind = V.add(zp, voor ? [81, 13] : [17, 91]);
      const bocht = V.add(zp, voor ? [-5.5, -13] : [10.5, -21.5]);
      el('path', { d: 'M' + voet + 'L' + mast + 'Q' + bocht + ' ' + eind + 'Z', fill: C.sail, 'fill-opacity': 0.87, ...rand }, g);
      lijn(g, voet, mast, C.fg, 4);
      point(g, { color: C.fg, r: 5 }).set(voet);
      arrow(g, { color: C.werkelijk, width: 5 }).set(voor ? [58, 282] : [24, 86], voor ? [58, 208] : [103, 86]);
      text(g, 61, voor ? 303 : 65, 'wind', { fill: C.werkelijk, size: 17 });

      // Arm tot de werklijn, loodrecht op de kracht. Positief draait rechtsom.
      const projectie = voor ? [zp[0], dp[1]] : [dp[0], zp[1]];
      const cm = voor ? -plek.value : plek.value + (plane ? 30 : 0);
      const M = kracht.value * cm / 100;
      lijn(g, voor ? [zp[0], 20] : [73, zp[1]], voor ? [zp[0], 298] : [431, zp[1]], C.kracht, 1.8, '6 5');
      if (cm) maat(g, dp, projectie);
      arrow(g, { color: C.kracht, width: 5 }).set(zp, V.add(zp, voor ? [0, -kracht.value * 0.88] : [kracht.value, 0]));
      point(g, { color: C.kracht, r: 8 }).set(zp);
      point(g, { color: C.moment }).set(dp);
      text(g, dp[0] - 18, dp[1] + (voor ? 19 : 0), 'Dp', { fill: C.moment, anchor: 'end', size: 18 });
      text(g, zp[0] + 15, zp[1] - 17, 'Zp', { fill: C.kracht, anchor: 'start', size: 18 });
      AH.attr(sleep, { cx: zp[0], cy: zp[1] });
      if (M) arc(g, { width: 4 }).set([x, y], 151, 0, Math.sign(M) * 32);
      const effect = !M ? 'Geen draaiing' : voor ? (M > 0 ? 'Naar rechts' : 'Naar links') : M > 0 ? 'Afvallen' : 'Oploeven';
      text(g, x, 348, effect, { fill: C.moment, cls: 'lbl big' });
      arm.set(Math.abs(cm) + ' cm');
      moment.set(AH.fmt(Math.abs(M), Number.isInteger(M) ? 0 : 1) + ' Nm');
      if (!kracht.value) resultaat.set('Er is geen kracht. Het moment is dus nul.');
      else if (!cm) resultaat.set('De werklijn gaat door het draaipunt. De arm is nul.', 'good');
      else if (voor) resultaat.set(M > 0 ? 'Je duwt links naar voren. De neus draait naar rechts.' : 'Je duwt rechts naar voren. De neus draait naar links.');
      else resultaat.set(M > 0 ? 'De dwarskracht duwt de neus naar lij. Je valt af.' : 'De dwarskracht duwt de achterkant naar lij. Je loeft op.');
    }
    AH.drag(sleep, s, ([px, py]) => {
      const afstand = koers.value === 'voor' ? px - x : y - py;
      plek.value = Math.round(afstand / schaal / 5) * 5;
      teken();
    });
    koers.on(() => {
      kracht.setLabel(koers.value === 'voor' ? 'Kracht vooruit' : 'Dwarskracht');
      plek.value = plek.value; // Zelfde afstand, met de richtingsnaam van de nieuwe koers.
      teken();
    });
    plek.on(teken);
    kracht.on(teken);
    teken();
  });

  // Meer van de gebogen rail onder water bij een lichte helling.
  const waterlijn = document.querySelector('[data-sturen="waterlijn"]');
  if (waterlijn) {
    const s = AH.svg(waterlijn, { viewBox: [0, 0, 458, 276],
      label: 'De ingedrukte loefrail raakt over een langere afstand het water dan bij een vlakke plank.' });
    for (const laag of [false, true]) {
      const g = el('g', { transform: laag ? 'translate(0 137)' : '' }, s);
      const h = laag ? 53 : 69;
      const a = laag ? 34 : 93, b = laag ? 394 : 331;
      text(g, 24, 20, laag ? 'Loefrail iets ingedrukt' : 'Plank vlak', { cls: 'lbl big', anchor: 'start' });
      el('rect', { x: 0, y: h, width: 458, height: 130 - h, fill: C.water, opacity: 0.56 }, g);
      el('path', { d: 'M64 60 L50 110 Q60 111 70 102 L92 67Z', ...rand, fill: '#d9dee8' }, g);
      el('path', { d: 'M28 42 Q285 74 432 21 Q400 82 195 73 Q29 74 28 42Z', ...rand, fill: '#fff' }, g);
      el('rect', { x: 0, y: h, width: 458, height: 130 - h, fill: C.waterDeep, opacity: 0.35 }, g);
      lijn(g, [0, h], [458, h], C.drijf, 1.5);
      for (const x of [a, b]) lijn(g, [x, h], [x, 99], C.lp, 1.5, '4 3');
      maat(g, [a, 95], [b, 95], C.lp);
      text(g, (a + b) / 2, 114, laag ? 'langere waterlijn' : 'waterlijn', { fill: C.lp, size: 16 });
    }
  }

  AH.viz('boardlab', ({ stage, controls }) => {
    const s = AH.svg(stage, { viewBox: [0, 0, 500, 356],
      label: 'Bovenaanzicht en achteraanzicht. Vergelijk de invloed van de ingedrukte rail bij drie vaarsituaties.', bg: C.sky });
    el('rect', { x: 0, y: 0, width: 250, height: 356, fill: C.water }, s);
    el('rect', { x: 250, y: 173, width: 250, height: 183, fill: C.water }, s);
    text(s, 125, 21, 'Van boven', { cls: 'lbl big' });
    text(s, 375, 21, 'Van achteren', { cls: 'lbl big' });
    text(s, 42, 84, 'wind', { fill: C.werkelijk, size: 17 });
    arrow(s, { color: C.werkelijk, width: 4 }).set([12, 103], [73, 103]);
    text(s, 41, 154, 'loef', { size: 17 });
    text(s, 212, 154, 'lij', { size: 17 });
    Surf.plank(s, 125, 181, 232, 80);
    const g = el('g', {}, s);

    const stand = AH.choice(controls, { label: 'Situatie', value: 'zwaard', options: [
      { value: 'zwaard', label: 'Met zwaard' }, { value: 'zonder', label: 'Weinig wind, zonder zwaard' }, { value: 'plane', label: 'In planee' },
    ] });
    const helling = AH.slider(controls, { label: 'Helling', min: -24, max: 24, step: 3, value: -18,
      fmt: v => v ? Math.abs(v) + '° naar ' + (v < 0 ? 'loef' : 'lij') : 'vlak' });
    const uit = AH.readouts(controls);
    const rail = uit.add('Ingedrukt', C.kracht);
    const neus = uit.add('Neus', C.moment);
    const advies = AH.verdict(controls);
    AH.legend(controls, [[C.kracht, 'voetdruk'], [C.lp, 'waterweerstand'], [C.drijf, 'waterkracht in planee'], [C.moment, 'draaipunt, arm en moment']]);

    function teken() {
      g.replaceChildren();
      const hoek = helling.value, i = Math.sign(hoek), sin = Math.sin(hoek * RAD);
      const zwaard = stand.value === 'zwaard', plane = stand.value === 'plane';
      const dp = [125, plane ? 251 : 185], draai = plane ? i : zwaard ? -i : 0;
      const kant = i < 0 ? 'loef' : 'lij';
      const gevolg = !i ? 'Rechtdoor' : !draai ? 'Weinig draaiing' : draai < 0 ? 'Oploeven' : 'Afvallen';
      rail.set(i ? (i < 0 ? 'Loefrail' : 'Lijrail') : 'Geen van beide');
      neus.set(gevolg);
      text(g, 125, 328, gevolg, { fill: C.moment, cls: 'lbl big' });

      // Dwarsdoorsnede van achteren. Links is loef in beide tekeningen.
      const achter = [375, 172];
      const doorsnede = el('g', { transform: 'translate(' + achter + ') rotate(' + hoek + ')' }, g);
      if (zwaard) {
        lijn(g, achter, [375, 305], C.muted, 1.5, '5 4');
        el('path', { d: 'M-8 9 L-5 128 Q0 134 5 128 L8 9Z', fill: '#fff', ...rand }, doorsnede);
        point(doorsnede, { color: C.lp, r: 6 }).set([0, 80]);
      }
      el('path', { d: 'M-90 4 Q-90 -12 -70 -13 Q-5 -19 70 -13 Q90 -12 90 4 Q89 14 67 14 L-67 14 Q-89 14 -90 4Z',
        fill: C.hull, ...rand }, doorsnede);
      el('rect', { x: 250, y: 173, width: 250, height: 183, fill: C.waterDeep, opacity: 0.26 }, g);
      lijn(g, [250, 173], [500, 173], C.drijf, 1.5);
      if (i) {
        const voet = V.add(achter, V.rot([i * 73, -13], hoek));
        arrow(g, { color: C.kracht, width: 5 }).set(V.add(voet, [0, -58]), voet);
        point(g, { color: C.kracht, r: 5 }).set([125 + i * (plane ? 30 : 39), plane ? 240 : 185]);
      }

      if (plane) {
        // De dynamische waterkracht staat hier loodrecht op de gekantelde bodem.
        // Teken de horizontale component ook in het bovenaanzicht.
        const bovenzijde = [375, 67];
        const punt = [375 + 105 * Math.tan(hoek * RAD), 67];
        if (i) {
          lijn(g, achter, bovenzijde, C.drijf, 2, '5 4');
          arrow(g, { color: C.lp, width: 3 }).set(bovenzijde, punt);
          const kracht = [125, 187];
          maat(g, dp, kracht);
          lijn(g, [41, 187], [209, 187], C.lp, 1.7, '5 4');
          arrow(g, { color: C.lp, width: 5 }).set(kracht, [125 + 200 * Math.tan(hoek * RAD), 187]);
          text(g, 154, 218, 'arm', { fill: C.moment, size: 16 });
        }
        arrow(g, { color: C.drijf, width: 5 }).set(achter, punt);
        text(g, 375, 274, i ? 'Omhoog en opzij' : 'Recht omhoog', { fill: C.drijf, size: 17 });
      } else {
        if (i) {
          // De extra weerstand aan de ingedrukte rail is veel kleiner dan die op het zwaard.
          const randX = 125 + i * 39;
          arrow(g, { color: C.lp, width: 3 }).set([randX, 185], [randX, 185 + (zwaard ? 64 : 42) * Math.abs(sin)]);
        }
        if (zwaard) {
          const zx = 125 - 80 * sin;
          if (i) maat(g, dp, [zx, 185]);
          arrow(g, { color: C.lp, width: 5 }).set([zx, 185], [zx, 254]);
          point(g, { color: C.lp, r: 6 }).set([zx, 185]);
          if (i) text(g, (125 + zx) / 2, 166, 'arm', { fill: C.moment, size: 16 });
        } else {
          text(g, 375, 266, i ? 'Meer rail in het water' : 'Plank vlak', { size: 17 });
        }
      }

      point(g, { color: C.moment, r: 6 }).set(dp);
      text(g, plane ? 125 : 125 + (i || 1) * 22, dp[1] + (plane ? 23 : 21), 'Dp', { fill: C.moment, size: 16 });
      if (draai) arc(g, { width: 4 }).set([125, 181], 132, 0, draai * 32);
      text(g, 375, 328, plane ? 'In planee' : zwaard ? 'Zwaard neer' : 'Zonder zwaard', { size: 17 });
      if (!i) advies.set('De plank ligt vlak. Druk een rail in en kijk naar de neus.');
      else if (zwaard) advies.set('Het zwaard remt aan ' + (i < 0 ? 'lij' : 'loef') + '. De neus draait van de ingedrukte rail af.');
      else if (plane) advies.set('Het water duwt de plank naar ' + kant + '. Je draait naar de ingedrukte rail toe.');
      else advies.set(i < 0 ? 'De loefrail geeft extra zijvlak. Je kunt minder afdrijven zonder veel te draaien.' : 'Bij weinig vaart is het sturende effect klein. Probeer de loefrail om hoogte te houden.');
    }
    stand.on(teken);
    helling.on(teken);
    teken();
  });
})();
