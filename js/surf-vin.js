/* Surf, basis 4 en toepassing 4. Dezelfde voorbeeldvin en dezelfde liftschaal in beide proeven. */
(() => {
  'use strict';
  const { C, V, RAD, el, svg, text, arrow, point, fmt } = AH;
  const lijn = (s, d, stroke = C.muted, width = 2, dash = null, fill = 'none') =>
    el('path', { d, fill, stroke, 'stroke-width': width, 'stroke-dasharray': dash, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, s);
  const pijl = (s, a, b, color, width = 4) => arrow(s, { color, width }).set(a, b);
  const label = (s, x, y, t, fill = C.fg, anchor = 'middle') => text(s, x, y, t, { fill, anchor, size: 17 });

  function figuur(naam, hoogte, titel, teken) {
    const host = document.querySelector('[data-vin="' + naam + '"]');
    if (host) teken(svg(host, { viewBox: [0, 0, 440, hoogte], label: titel, bg: C.sky }));
  }

  figuur('drift', 334, 'De neus wijst recht vooruit, de plank vaart iets naar lij. De vin zit achter en het zwaard onder het midden.', (s) => {
    Surf.plank(s, 197, 217, 196, 60);
    pijl(s, [45, 54], [114, 123], C.werkelijk, 6);
    label(s, 43, 31, 'wind');
    pijl(s, [197, 217], [197, 20], C.fg, 3);
    label(s, 181, 30, 'neus', C.fg, 'end');
    pijl(s, [197, 217], [265, 20], C.lp, 4);
    label(s, 280, 28, 'koers door', C.lp, 'start');
    label(s, 280, 48, 'het water', C.lp, 'start');
    lijn(s, 'M197 91 A126 126 0 0 1 238 98 M229 95 L268 109', C.moment);
    label(s, 274, 110, 'drifthoek', C.moment, 'start');
    for (const [t, y, h] of [['zwaard', 222, 19], ['vin', 296, 12]]) {
      el('rect', { x: 193, y: y - h / 2, width: 8, height: h, fill: C.lp, rx: 3 }, s);
      lijn(s, 'M191 ' + y + ' h-66');
      label(s, 116, y, t, C.fg, 'end');
    }
    lijn(s, 'M228 236 h57');
    label(s, 294, 236, 'rail', C.fg, 'start');
  });

  // Gespiegeld profiel, afgeronde voorrand. De koorde loopt van (0,0) tot (230,0).
  function profiel(s, x, y, hoek) {
    const g = el('g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + hoek + ')' }, s);
    lijn(g, 'M0 0 C0 -22 88 -26 230 0 C88 26 0 22 0 0Z', C.fg, 2, null, '#fff');
    lijn(g, 'M0 0 H230', C.muted, 1.5, '5 4');
  }

  figuur('rake', 276, 'De vin van opzij met de lengte, het oppervlak en de hoek naar achteren.', (s) => {
    lijn(s, 'M20 24 H420 V43 H20Z', C.fg, 2, null, '#fff');
    lijn(s, 'M127 43 H236 L282 239 Q264 251 240 239Z', C.fg, 2.5, null, C.water);
    lijn(s, 'M127 43 V242', C.muted, 2, '5 5');
    lijn(s, 'M127 126 A83 83 0 0 0 168.5 115', C.moment, 3);
    label(s, 150, 146, 'rake', C.moment);
    lijn(s, 'M281 243 H331 M324 43 V243 M318 243 H330 M318 43 H330');
    label(s, 336, 145, 'lengte', C.fg, 'start');
    lijn(s, 'M214 111 l55 -24 h23');
    label(s, 301, 85, 'oppervlak', C.fg, 'start');
    label(s, 258, 261, 'punt');
    pijl(s, [25, 187], [101, 187], C.drijf);
    label(s, 63, 206, 'water', C.drijf);
  });

  figuur('profiel', 276, 'De ronde voorrand en dunne achterrand. De kracht op de vin is de som van lift en weerstand.', (s) => {
    profiel(s, 99, 164, 10);
    pijl(s, [14, 164], [91, 164], C.drijf);
    label(s, 47, 145, 'water', C.drijf);
    lijn(s, 'M99 164 H409', C.muted, 1.5, '5 5');
    lijn(s, 'M301 164 A202 202 0 0 1 298 199 M300 181 L333 138', C.moment, 2.5);
    label(s, 366, 126, 'invalshoek', C.moment);
    lijn(s, 'M161 52 H198 V175', C.muted, 1.5, '5 4');
    pijl(s, [161, 175], [161, 52], C.lp, 5);
    pijl(s, [161, 175], [198, 175], C.kracht);
    pijl(s, [161, 175], [198, 52], C.fg);
    label(s, 145, 52, 'lift', C.lp, 'end');
    label(s, 208, 43, 'totale kracht', C.fg, 'start');
    lijn(s, 'M201 172 L226 122', C.kracht, 1.5);
    label(s, 245, 110, 'weerstand', C.kracht);
    lijn(s, 'M99 167 L77 225 M325 204 L357 227 M221 186 V222');
    label(s, 75, 244, 'voorrand');
    label(s, 221, 244, 'koorde', C.muted);
    label(s, 359, 244, 'achterrand');
  });

  figuur('spin', 265, 'Bij een spin-out schuift de tail naar lij. De wind komt van links.', (s) => {
    lijn(s, 'M188 29 C225 29 221 159 207 224 Q188 230 169 224 C155 159 151 29 188 29Z', C.muted, 2.5, '7 6');
    Surf.plank(s, 230, 120, 200, 61, -25);
    pijl(s, [28, 54], [133, 87], C.werkelijk, 6);
    label(s, 68, 42, 'wind');
    label(s, 110, 178, 'eerst', C.muted);
    lijn(s, 'M140 183 L163 191');
    pijl(s, [190, 219], [269, 219], C.kracht, 5);
    label(s, 348, 213, 'tail naar lij', C.kracht);
    label(s, 225, 21, 'neus', C.fg, 'start');
  });

  // F = ½ ρ v² A C_L. Rekenvoorbeeld in zoet water, met een lineair begin en verlies na overtrekken.
  const maximum = (kn, cm2) => 0.5 * 1000 * (kn * 1852 / 3600) ** 2 * (cm2 / 10000) * 0.8;
  const lift = (kn, hoek) => maximum(kn, 400) * (hoek <= 10 ? hoek / 10 : Math.exp(-0.2 * (hoek - 10)));

  AH.viz('lift', ({ stage, controls }) => {
    const s = svg(stage, { viewBox: [0, 0, 440, 363], label: 'Water langs de vin van boven. De grafiek toont de lift bij verschillende invalshoeken.', bg: C.water });
    const stroom = el('g', {}, s);
    const grafiek = AH.chart(s, { x: 48, y: 228, w: 369, h: 92, xr: [0, 16], yr: [0, 300],
      xticks: [0, 4, 8, 12, 16], yticks: [0, 100, 200, 300], xlabel: 'invalshoek (°)', ylabel: 'lift (N)' });
    const kromme = grafiek.line(C.lp);
    const dot = grafiek.dot(C.moment);
    const vaart = AH.slider(controls, { label: 'Snelheid', min: 2, max: 8, step: 0.5, value: 6, fmt: v => fmt(v, 1) + ' kn' });
    const hoek = AH.slider(controls, { label: 'Invalshoek', min: 0, max: 16, value: 4, fmt: v => v + '°' });
    const result = AH.readouts(controls).add('Lift van de vin', C.lp);
    const uitleg = AH.verdict(controls);

    function teken() {
      const a = hoek.value, v = vaart.value, kracht = lift(v, a);
      const los = a > 10;
      stroom.replaceChildren();
      // Schematische stroomlijnen langs beide zijden. Achter de loslaatgrens verschijnen wervels.
      const dy = 230 * Math.sin(a * RAD);
      for (const kant of [-1, 1]) {
        for (const afstand of [10, 26, 42]) {
          const y = 93 + afstand * kant;
          const eind = y + dy * (1 - afstand / 72) * (los && kant < 0 ? 0.18 : 1);
          const midden = y + kant * 23 + dy * 0.18;
          lijn(stroom, 'M0 ' + y + ' C82 ' + y + ' 84 ' + midden + ' 167 ' + midden +
            ' S352 ' + eind + ' 440 ' + (eind + dy * 0.2), '#6598bf', 2);
        }
      }
      if (los) {
        for (let x = 278; x < 422; x += 50) {
          AH.arc(stroom, { color: C.drijf, width: 2 }).set([x, 93 + dy * 0.38], 11, 0, 300);
        }
      }
      profiel(stroom, 99, 93, a);
      pijl(stroom, [18, 93], [91, 93], C.drijf);
      label(stroom, 49, 70, 'water', C.drijf);
      if (a) {
        const y = 93 + 63 * Math.sin(a * RAD);
        pijl(stroom, [162, y], [162, 26], C.lp, 5);
        label(stroom, 146, 26, 'lift', C.lp, 'end');
        label(stroom, 288, 41, los ? 'wervels' : 'lage druk', C.drijf);
        label(stroom, 179, 162, 'hoge druk', C.kracht);
      } else {
        label(stroom, 225, 35, 'gelijke druk aan beide kanten', C.muted);
      }
      kromme.set(Array.from({ length: 65 }, (_, i) => [i / 4, lift(v, i / 4)]));
      dot.set(a, kracht);
      result.set(fmt(kracht, 1) + ' N');
      uitleg.set(!a ? 'Het water stroomt recht langs de vin. Er is geen lift.' :
        los ? 'De stroming laat los. De vin levert minder lift en remt sterker.' :
        'De stroming volgt de vin. De lift wijst naar loef. De grafiek laat zien hoe groot die lift is.', los ? 'bad' : '');
    }
    vaart.on(teken);
    hoek.on(teken);
    teken();
  });

  AH.viz('balans', ({ stage, controls }) => {
    const s = svg(stage, { viewBox: [0, 0, 480, 340], label: 'De zeilkracht en de kracht van het water, ontbonden langs en dwars op de plank.', bg: C.water });
    Surf.plank(s, 225, 170, 265, 78);
    lijn(s, 'M225 138 Q269 149 288 256', C.fg, 5);
    pijl(s, [35, 40], [111, 116], C.werkelijk, 6);
    label(s, 66, 27, 'wind');
    const krachten = el('g', {}, s);
    const weerstand = AH.slider(controls, { label: 'Weerstand', min: 50, max: 150, step: 10, value: 100, fmt: v => v + ' N' });
    const delen = AH.toggle(controls, { label: 'Ontbinden', value: true });
    const r = AH.readouts(controls);
    r.add('Voortstuwing', C.kracht).set('100 N');
    const som = r.add('Kracht die overblijft');
    const uitleg = AH.verdict(controls);
    AH.button(controls, { label: 'Terug in balans', secondary: true, onClick() {
      weerstand.value = 100;
      delen.value = true;
      teken();
    } });

    // De werklijn door Zp en Lp is dezelfde bij een vaste snelheid.
    function teken() {
      krachten.replaceChildren();
      const net = 100 - weerstand.value;
      const zp = [257, 157], lp = [225, 173];
      const zeil = [401, 85], water = [81, 173 + weerstand.value * 0.72];
      if (delen.value) {
        for (const [a, b, kleur] of [[zp, zeil, C.kracht], [lp, water, C.drijf]]) {
          lijn(krachten, 'M' + a[0] + ' ' + b[1] + ' H' + b[0] + ' V' + a[1], C.muted, 1.5, '6 5');
          pijl(krachten, a, [a[0], b[1]], kleur);
          pijl(krachten, a, [b[0], a[1]], kleur);
        }
        label(krachten, 264, 52, 'voortstuwing', C.kracht);
        label(krachten, 365, 178, 'dwarskracht', C.kracht);
        label(krachten, 144, 151, 'lateraalkracht', C.drijf);
        label(krachten, 213, water[1] + 24, 'weerstand', C.drijf);
      }
      pijl(krachten, zp, zeil, '#8f1424', 6);
      pijl(krachten, lp, water, C.lp, 6);
      label(krachten, 406, 65, 'zeilkracht', '#8f1424');
      label(krachten, 75, water[1] + 24, 'waterkracht', C.lp);
      point(krachten, { color: C.lp, label: 'Lp', dx: -25, dy: -13 }).set(lp);
      point(krachten, { color: C.kracht, label: 'Zp', dx: 9, dy: 17 }).set(zp);
      som.set(net === 0 ? '0 N' : Math.abs(net) + ' N ' + (net > 0 ? 'vooruit' : 'achteruit'));
      uitleg.set(net === 0 ? 'Alle krachten heffen elkaar op. Je vaart met vaste snelheid.' :
        net > 0 ? 'De voortstuwing is groter dan de weerstand. Je versnelt.' : 'De weerstand is groter dan de voortstuwing. Je remt af.');
    }
    weerstand.on(teken);
    delen.on(teken);
    teken();
  });

  AH.viz('powerrailen', ({ stage, controls }) => {
    const s = svg(stage, { viewBox: [0, 0, 450, 280], label: 'Van achteren. Door de lijrail in te drukken kantelt de vin en wijst een deel van de lift omhoog.', bg: C.sky });
    el('rect', { x: 0, y: 87, width: 450, height: 193, fill: C.water }, s);
    label(s, 48, 28, 'loef');
    label(s, 406, 28, 'lij');
    pijl(s, [86, 27], [167, 27], C.werkelijk);
    label(s, 127, 13, 'wind');
    const g = el('g', {}, s);
    const helling = AH.slider(controls, { label: 'Lijrail omlaag', min: 0, max: 20, value: 12, fmt: v => v + '°' });
    const r = AH.readouts(controls);
    r.add('Lift van de vin', C.lp).set('300 N');
    const opzij = r.add('Naar loef', C.drijf);
    const omhoog = r.add('Omhoog', C.moment);
    const uitleg = AH.verdict(controls);

    function teken() {
      const a = helling.value;
      g.replaceChildren();
      const dek = el('g', { transform: 'translate(284 83) rotate(' + a + ')' }, g);
      lijn(dek, 'M-8 9 L-4 166 Q0 172 4 166 L8 9Z', C.fg, 2, null, C.muted);
      lijn(dek, 'M-124 0 C-124 -23 124 -23 124 0 Q124 11 105 13 H-105 Q-124 11 -124 0Z', C.fg, 2.5, null, '#fff');
      lijn(dek, 'M-90 -11 Q-80 -37 -60 -15 M60 -15 Q80 -37 90 -11', C.fg, 5);
      lijn(dek, 'M-61 -3 H61', C.lp, 5);
      lijn(g, 'M0 87 H450', '#76b4d7', 1.5, '7 4');
      const p = V.add([284, 83], V.rot([0, 100], a));
      const q = V.add(p, V.rot([-202, 0], a));
      if (a) {
        pijl(g, p, [q[0], p[1]], C.drijf);
        pijl(g, [q[0], p[1]], q, C.moment);
        label(g, q[0], q[1] - 18, 'omhoog', C.moment);
      }
      pijl(g, p, q, C.lp, 5);
      point(g, { color: C.lp, r: 5 }).set(p);
      label(g, p[0] + 27, p[1] + 25, 'vin');
      label(g, (p[0] + q[0]) / 2, p[1] + 21, 'naar loef', a ? C.drijf : C.lp);
      opzij.set(fmt(300 * Math.cos(a * RAD)) + ' N');
      omhoog.set(fmt(300 * Math.sin(a * RAD)) + ' N');
      uitleg.set(a ? 'De lift wijst schuin omhoog. Een kleiner deel werkt nog naar loef.' : 'De vin staat rechtop. De lift werkt helemaal naar loef.');
    }
    helling.on(teken);
    teken();
  });

  AH.viz('grip', ({ stage, controls }) => {
    const s = svg(stage, { viewBox: [0, 0, 440, 306], label: 'Maximale lift en gevraagde tegendruk als functie van de snelheid.', bg: C.sky });
    const grafiek = AH.chart(s, { x: 48, y: 34, w: 365, h: 225, xr: [0, 12], yr: [0, 650],
      xticks: [0, 2, 4, 6, 8, 10, 12], yticks: [0, 100, 200, 300, 400, 500, 600], xlabel: 'snelheid (kn)', ylabel: 'kracht (N)' });
    const max = grafiek.line(C.lp, { width: 4 });
    const vraag = grafiek.line(C.kracht, { width: 3 });
    const meting = grafiek.line(C.muted, { width: 2, dash: '5 4' });
    const punt = grafiek.dot(C.lp);
    const last = grafiek.dot(C.kracht);
    const maat = AH.choice(controls, { label: 'Vinoppervlak', value: 400,
      options: [{ value: 200, label: '200 cm²' }, { value: 400, label: '400 cm²' }] });
    const vaart = AH.slider(controls, { label: 'Snelheid', min: 2, max: 12, step: 0.5, value: 8, fmt: v => fmt(v, 1) + ' kn' });
    const druk = AH.slider(controls, { label: 'Gevraagde tegendruk', min: 50, max: 350, step: 10, value: 200, fmt: v => v + ' N' });
    const grens = AH.readouts(controls).add('Maximale lift', C.lp);
    const uitleg = AH.verdict(controls);
    AH.legend(controls, [[C.lp, 'maximale lift'], [C.kracht, 'gevraagde tegendruk']]);
    function teken() {
      const v = vaart.value, cap = maximum(v, maat.value);
      max.set(Array.from({ length: 49 }, (_, i) => [i / 4, maximum(i / 4, maat.value)]));
      vraag.set([[0, druk.value], [12, druk.value]]);
      meting.set([[v, 0], [v, Math.max(druk.value, cap)]]);
      punt.set(v, cap);
      last.set(v, druk.value);
      grens.set(fmt(cap, 1) + ' N');
      uitleg.set(cap < druk.value ? 'Je vraagt meer dan de vin kan leveren. Ontlast je achterste voet om een spin-out te voorkomen.' :
        'De vin kan genoeg lift leveren. Lukt het ook als je iets langzamer vaart?', cap < druk.value ? 'bad' : 'good');
    }
    maat.on(teken);
    vaart.on(teken);
    druk.on(teken);
    teken();
  });
})();
