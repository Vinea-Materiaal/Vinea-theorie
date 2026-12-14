/* Aero hydro surf 1 en 2. Bovenaanzicht met de neus omhoog, behalve bij de punten.
 * Dezelfde pijlen, kleuren, bediening en windberekening als in de boothoofdstukken. */
(() => {
  'use strict';
  const { C, V, el, svg, text, arrow, point, fmt } = AH;
  const ZEIL = '#8f1424';

  function lijn(s, a, b, kleur = C.muted, stippel = '6 5', dik = 1.8) {
    el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: kleur, 'stroke-width': dik, 'stroke-dasharray': stippel }, s);
  }

  // Bovenaanzicht van het zeil. Geef ook het punt halverwege het profiel terug.
  function zeil(s, voet, hoek, lengte, bol = 0.1) {
    const richting = V.dir(180 - hoek);
    const eind = V.add(voet, V.mul(richting, lengte));
    const midden = V.lerp(voet, eind, 0.5);
    const bocht = V.mul(V.perp(richting), -lengte * bol);
    const buiging = V.add(midden, V.mul(bocht, 2));
    lijn(s, voet, eind, C.muted, null, 2);
    el('path', { d: 'M' + voet + ' Q' + buiging + ' ' + eind, fill: C.sail, stroke: C.fg, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
    point(s, { r: 5 }).set(voet);
    return V.add(midden, bocht);
  }

  const punten = document.getElementById('surf-punten');
  if (punten) {
    const s = svg(punten, { viewBox: [0, 0, 460, 335], label: 'Lesplank van opzij. Het drukpunt ligt in het zeil, het draaipunt bij het zwaard en het lateraalpunt onder water.' });
    el('rect', { x: 0, y: 254, width: 460, height: 81, fill: C.water, opacity: 0.65 }, s);
    const rand = { stroke: C.fg, 'stroke-width': 2.3, 'stroke-linejoin': 'round' };
    // Onderwaterschip en dek.
    el('path', { d: 'M220 254 L236 254 L225 319 Q221 326 207 322 Z M69 252 L89 252 L63 294 L56 293Z', fill: '#d9dee8', ...rand }, s);
    el('path', { d: 'M55 242 Q380 249 405 228 Q409 244 357 256 Q149 266 55 254Z', fill: '#fff', ...rand }, s);
    el('path', { d: 'M81 242 Q95 221 112 243 M127 243 Q143 216 160 243', fill: 'none', ...rand }, s);
    // Profiel van het tuig.
    el('path', { d: 'M258 239 Q264 102 235 16 L203 21 Q181 94 128 175 L242 230Z', fill: C.sail, ...rand }, s);
    el('path', { d: 'M252 92 L187 68 L201 30 L231 26Z M159 163 L175 137 L251 162 L251 209Z', fill: C.water }, s);
    el('path', { d: 'M257 152 L172 130 M253 102 L183 82 M244 60 L197 44', fill: 'none', stroke: C.muted, 'stroke-width': 1.5 }, s);
    el('path', { d: 'M258 244 Q264 102 235 16 M259 164 L128 175', fill: 'none', stroke: C.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
    text(s, 405, 214, 'neus →', { anchor: 'end', fill: C.muted, size: 15 });
    for (const [x, y, kleur, naam] of [[220, 127, C.kracht, 'Zp · drukpunt'], [226, 251, C.moment, 'Dp · draaipunt'], [216, 293, C.lp, 'Lp · lateraalpunt']]) {
      lijn(s, [x, y], [284, y], kleur, '4 3', 2);
      point(s, { color: kleur, r: 7 }).set([x, y]);
      text(s, 290, y, naam, { anchor: 'start', fill: kleur, size: 18 });
    }
  }

  AH.viz('surf-kracht', ({ stage, controls }) => {
    const s = svg(stage, { viewBox: [0, 0, 480, 340], bg: C.water, label: 'De zeilkracht vanuit het zeilpunt ontbonden langs en dwars op de plank.' });
    Surf.plank(s, 132, 190, 240, 76);
    text(s, 132, 33, 'neus ↑', { size: 17 });
    const g = el('g', {}, s);
    const kracht = AH.slider(controls, { label: 'Zeilkracht', min: 75, max: 200, step: 5, value: 150, fmt: v => v + ' N' });
    const hoek = AH.slider(controls, { label: 'Hoek met de lengteas', min: 15, max: 75, value: 60, fmt: v => v + '°' });
    const hulp = AH.toggle(controls, { label: 'Hulplijnen en delen tonen', value: true });
    const uit = AH.readouts(controls);
    const voor = uit.add('Voortstuwing', C.vaart);
    const opzij = uit.add('Verleierkracht', C.kracht);
    const uitleg = AH.verdict(controls);

    function teken() {
      g.replaceChildren();
      const f = V.mul(V.dir(hoek.value), kracht.value);
      const z = zeil(g, [132, 161.2], 90 - hoek.value, 118);
      const e = V.add(z, V.mul(f, 0.72));
      if (hulp.value) {
        lijn(g, [z[0], e[1]], e);
        lijn(g, [e[0], z[1]], e);
        arrow(g, { color: C.vaart, width: 5 }).set(z, [z[0], e[1]]);
        arrow(g, { color: C.kracht, width: 5 }).set(z, [e[0], z[1]]);
        text(g, z[0] - 14, (z[1] + e[1]) / 2, 'voortstuwing', { fill: C.vaart, anchor: 'end', size: 17 });
        text(g, (z[0] + e[0]) / 2 + 40, z[1] + 25, 'verleierkracht', { fill: C.kracht, size: 17 });
      }
      arrow(g, { color: ZEIL, width: 6 }).set(z, e);
      text(g, e[0] + 6, e[1] - 10, 'zeilkracht', { fill: ZEIL, anchor: 'start', size: 17 });
      point(g, { color: ZEIL }).set(z);
      text(g, z[0] - 12, z[1] + 18, 'Zp', { fill: ZEIL, anchor: 'end', size: 17 });
      voor.set(fmt(-f[1]) + ' N');
      opzij.set(fmt(f[0]) + ' N');
      uitleg.set(hoek.value === 45 ? 'De twee delen zijn even groot.' : hoek.value > 45 ? 'Je voelt vooral de kracht naar lij.' : 'Het grootste deel duwt je vooruit.');
    }
    [kracht, hoek, hulp].forEach(k => k.on(teken));
    teken();
  });

  AH.viz('surf-moment', ({ stage, controls }) => {
    const s = svg(stage, { viewBox: [0, 0, 480, 350], bg: C.water, label: 'Een kracht om een vast draaipunt of twee tegengestelde krachten met de arm ertussen.' });
    const x = 240, y = 182;
    Surf.plank(s, x, y, 240, 76);
    const g = el('g', {}, s);
    const soort = AH.choice(controls, { value: 'enkel', options: [{ value: 'enkel', label: 'Eén duw' }, { value: 'paar', label: 'Koppel' }] });
    const kracht = AH.slider(controls, { label: 'Kracht per duw', min: 20, max: 80, step: 5, value: 40, fmt: v => v + ' N' });
    const plaats = AH.slider(controls, { label: 'Eerste duw', min: -1.25, max: 1.25, step: 0.25, value: 0.5,
      fmt: v => v === 0 ? 'Midden' : fmt(Math.abs(v), 2) + (v > 0 ? ' m voor' : ' m achter') });
    const uit = AH.readouts(controls);
    const arm = uit.add('Arm', C.moment), moment = uit.add('Moment', C.moment);
    const uitleg = AH.verdict(controls);

    function teken() {
      g.replaceChildren();
      const paar = soort.value === 'paar';
      const d = plaats.value;
      const a = Math.abs(d) * (paar ? 2 : 1);
      const y1 = y - d * 80, y2 = paar ? y + d * 80 : y;
      function duw(hoogte, kant, naam) {
        lijn(g, [23, hoogte], [457, hoogte]);
        arrow(g, { width: 6 }).set([x, hoogte], [x + kant * kracht.value * 1.65, hoogte]);
        point(g, { color: C.kracht, r: 5 }).set([x, hoogte]);
        text(g, x + kant * 105, hoogte + (hoogte <= y ? -16 : 16), naam, { fill: C.kracht, size: 17 });
      }
      duw(y1, 1, paar ? 'kracht 1' : 'kracht');
      if (paar) duw(y2, -1, 'kracht 2');
      else lijn(g, [80, y], [x, y]);
      text(g, 23, y1 + (y1 <= y ? -16 : 16), 'werklijn', { anchor: 'start', fill: C.muted, size: 17 });
      if (a) {
        lijn(g, [80, y1], [80, y2], C.moment, null, 3);
        for (const h of [y1, y2]) lijn(g, [73, h], [87, h], C.moment, null, 3);
        text(g, 66, (y1 + y2) / 2, 'arm', { fill: C.moment, anchor: 'end', size: 17 });
        const kant = Math.sign(d);
        AH.arc(g, { width: 4 }).set([x, y], 139, -28 * kant, 28 * kant);
      }
      point(g, { color: C.moment, r: 6 }).set([x, y]);
      text(g, x + 12, y + (d === 0 ? 20 : 0), 'Dp', { fill: C.moment, anchor: 'start', size: 17 });
      text(g, x, 20, d === 0 ? 'geen draaiing' : d > 0 ? 'rechtsom' : 'linksom', { fill: C.moment, size: 18 });
      arm.set(fmt(a, 2) + ' m');
      moment.set(fmt(kracht.value * a, 2).replace(/,00$/, '') + ' Nm');
      uitleg.set(!a ? 'De werklijn gaat door het draaipunt. De arm is nul.' : paar ? 'De arm van het koppel is de hele afstand tussen de werklijnen.' : 'Meet de arm loodrecht van het draaipunt tot de werklijn.');
    }
    [soort, kracht, plaats].forEach(k => k.on(teken));
    teken();
  });

  const driehoek = document.getElementById('surf-driehoek');
  if (driehoek) {
    const s = svg(driehoek, { viewBox: [0, 0, 460, 270], bg: C.water, label: 'Aan de wind. De vaartwind staat aan de punt van de werkelijke wind. De schijnbare wind is de derde pijl van de driehoek.' });
    Surf.plank(s, 348, 148, 182, 58);
    zeil(s, [348, 126], 16, 95);
    text(s, 348, 27, 'vaarrichting ↑', { size: 17 });
    const a = [56, 44], b = [182, 170], c = [182, 259];
    arrow(s, { color: C.werkelijk, width: 6 }).set(a, b);
    arrow(s, { color: C.vaart, width: 6 }).set(b, c);
    arrow(s, { color: C.schijn, width: 6 }).set(a, c);
    text(s, 128, 79, 'werkelijke wind', { fill: C.werkelijk, anchor: 'start', size: 17 });
    text(s, 195, 215, 'vaartwind', { fill: C.vaart, anchor: 'start', size: 17 });
    text(s, 122, 184, 'schijnbare', { fill: C.schijn, anchor: 'end', size: 17 });
    text(s, 122, 205, 'wind', { fill: C.schijn, anchor: 'end', size: 17 });
  }

  AH.viz('surf-wind', ({ root, stage, controls }) => {
    const box = [0, 0, 520, 340];
    const s = svg(stage, { viewBox: box, bg: C.water, label: 'Windendriehoek en de zeilstand op een surfplank. De blauwe pijl wijst met de schijnbare wind mee.' });
    const water = AH.waterMarks(s, { box, n: 35 });
    const lucht = AH.windStreaks(s, { box, n: 25, color: C.schijn });
    const mast = [403, 161];
    Surf.plank(s, mast[0], mast[1] + 21, 175, 55);
    text(s, 15, 25, 'werkelijke wind', { fill: C.werkelijk, anchor: 'start', size: 18 });
    text(s, 159, 25, '+', { size: 18 });
    text(s, 177, 25, 'vaartwind', { fill: C.vaart, anchor: 'start', size: 18 });
    text(s, mast[0], 25, 'vaarrichting ↑', { size: 18 });
    const g = el('g', {}, s);

    const kies = AH.choice(controls, { value: 'voor', options: [
      { value: 'voor', label: 'Vóór planee' }, { value: 'in', label: 'In planee' },
    ] });
    const koers = AH.slider(controls, { label: 'Koers t.o.v. de wind', min: 0, max: 180, step: 5, value: 90, fmt: v => v + '°' });
    const werkelijk = AH.slider(controls, { label: 'Werkelijke wind', min: 0, max: 24, value: 12, fmt: v => v + ' kn' });
    const vaart = AH.slider(controls, { label: 'Snelheid van de plank', min: 0, max: 30, value: 4, fmt: v => v + ' kn' });
    const uit = AH.readouts(controls);
    const schijn = uit.add('Schijnbare wind', C.schijn);
    const hoek = uit.add('Hoek met de neus', C.schijn);
    const uitleg = AH.verdict(controls);
    AH.legend(controls, [[C.werkelijk, 'werkelijke wind'], [C.vaart, 'vaartwind'], [C.schijn, 'schijnbare wind']]);

    let stroming;
    function stroom(dt) {
      water.update(dt, [0, 10 * vaart.value]);
      lucht.update(dt, stroming);
    }

    function teken() {
      const k = koers.value, w = werkelijk.value, v = vaart.value;
      const { awa, aws } = AHM.apparent(w, k, v);
      const stil = aws < 0.01;
      const wind = V.mul(V.dir(180 - k), w);
      const som = V.add(wind, [0, v]);
      stroming = V.mul(som, 10);
      g.replaceChildren();

      // De drie pijlen gebruiken dezelfde schaal, ook bij beide planeevoorbeelden.
      const laag = Math.min(0, wind[1]), hoog = Math.max(0, som[1]);
      const schaal = Math.min(13, 230 / (wind[0] || 1), 226 / (hoog - laag || 1));
      const a = [140 - wind[0] * schaal / 2, 170 - (laag + hoog) * schaal / 2];
      const b = V.add(a, V.mul(wind, schaal)), c = V.add(a, V.mul(som, schaal));
      // Bij (bijna) samenvallende pijlen de vectoren uit elkaar schuiven.
      const smal = wind[0] * schaal < 40 || v * wind[0] * schaal / (aws || 1) < 14;
      // Bij stilstand vallen werkelijke en schijnbare wind samen. Scheid ze dwars op de pijl.
      const ruimte = smal ? Math.min(63, a[0] - 12) : 0;
      const verschuiving = smal && !v && w ? V.mul(V.perp(V.norm(wind)), 18) : [ruimte, 0];
      const p = V.sub(a, verschuiving), q = V.sub(b, verschuiving);
      const r = V.add(a, verschuiving), t = V.add(c, verschuiving);
      if (smal && (w || v)) {
        lijn(g, p, r);
        lijn(g, q, b);
        lijn(g, c, t);
      }
      arrow(g, { color: C.werkelijk, width: 7 }).set(p, q);
      arrow(g, { color: C.vaart, width: 7 }).set(b, c);
      arrow(g, { color: C.schijn, width: 7 }).set(r, t);
      const snelheid = stil ? 'windstil' : fmt(aws, 1) + ' kn';
      const graden = stil ? '–' : Math.round(awa) + '°';
      text(g, 140, 315, 'schijnbare wind ' + snelheid, { fill: C.schijn, size: 18 });
      text(g, mast[0], 315, 'hoek ' + graden, { fill: C.schijn, size: 18 });

      if (!stil) {
        const van = V.dir(-awa);
        arrow(g, { color: C.schijn, width: 6 }).set(V.add(mast, V.mul(van, 108)), V.add(mast, V.mul(van, 36)));
        lijn(g, mast, V.add(mast, V.mul(van, 36)), C.schijn, '3 3');
        lijn(g, mast, [mast[0], 57], C.muted, '4 4');
        const boog = Array.from({ length: 41 }, (_, i) => V.add(mast, V.mul(V.dir(-awa * i / 40), 51)));
        el('path', { d: AH.pathD(boog), stroke: C.schijn, 'stroke-width': 3, fill: 'none' }, g);
      }
      // Schematische zeilstand, geen voorspelling van de haalbare snelheid.
      zeil(g, mast, stil ? 90 : AH.clamp(awa - 16, 0, 90), 88, stil || awa < 16 ? 0 : 0.1);
      schijn.set(snelheid);
      hoek.set(graden);
      if (stil) uitleg.set('Geen schijnbare wind. Je voelt geen druk in het zeil.');
      else if (!w) uitleg.set('Het is windstil op de kant. Je voelt alleen je eigen vaartwind.');
      else if (!v) uitleg.set('Je staat stil. De schijnbare wind is gelijk aan de werkelijke wind.');
      else if (k === 180) uitleg.set(v < w ? 'Voor de wind. De vaartwind gaat tegen de werkelijke wind in.' : 'Je haalt de wind in. Je voelt nu wind recht van voren.');
      else if (k < 35) uitleg.set('Zo dicht bij de wind kun je de vaart niet vasthouden.');
      else if (k > 90 && awa < 90) uitleg.set('Je vaart ruime wind en voelt toch wind schuin van voren.');
      else uitleg.set('Je voelt de wind meer van voren. Hij is ' + (Math.abs(aws - w) < 0.05 ? 'even sterk als' : aws > w ? 'sterker dan' : 'zwakker dan') + ' de werkelijke wind.');
      stroom(0);
    }
    kies.on(stand => {
      koers.value = 90;
      werkelijk.value = 12;
      vaart.value = stand === 'voor' ? 4 : 16;
      teken();
    });
    [koers, werkelijk, vaart].forEach(k => k.on(() => {
      kies.value = null;
      teken();
    }));
    teken();
    if (!AH.reduceMotion) AH.loop(root, stroom);
  });
})();
