/* Surf, basis 7. Schematische zeilvorm binnen het trimbereik van één freeridezeil.
 * Geen maatadvies: de twee standen zijn voorbeelden, geen meetwaarden voor een bepaald tuig. */
AH.viz('trimbord', ({ stage, controls }) => {
  const { C, el, text, RAD } = AH;
  const s = AH.svg(stage, { viewBox: [0, 0, 540, 386], bg: C.sky, label: 'Surfzeil van opzij met twee doorsneden van bovenaf' });
  const rij = AH.htmlEl('div', { class: 'btns' }, controls);
  const standen = ['minimaal', 'licht', 'midden', 'strak', 'maximaal'];
  const lijn = (label) => AH.slider(controls, { label, min: 0, max: 4, step: 1, value: 2, fmt: v => standen[v], onInput: teken });
  const neer = lijn('Neerhaler');
  const uit = lijn('Uithaal');
  const info = AH.readouts(controls);
  const bolling = info.add('Bolling bij de giek', C.lp);
  const twist = info.add('Twist', C.moment);
  const advies = AH.verdict(controls);
  AH.legend(controls, [[C.kracht, 'neerhaler'], [C.werkelijk, 'uithaal'], [C.schijn, 'boven'], [C.lp, 'bij de giek']]);

  function stel(n, u) {
    neer.value = n;
    uit.value = u;
    teken();
  }
  AH.button(rij, { label: 'Zachte wind', secondary: true, onClick: () => stel(1, 1) });
  AH.button(rij, { label: 'Harde wind', secondary: true, onClick: () => stel(4, 3) });

  const tekening = el('g', {}, s);
  const pad = (p, d, stroke, breedte, fill = 'none', extra = {}) => el('path',
    { d, fill, stroke, 'stroke-width': breedte, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra }, p);

  function tuig(n, u) {
    const g = tekening;
    const buiging = 13 + 19 * n;
    const mast = t => 55 + 43 * (1 - t) - 4 * t * (1 - t) * buiging;
    const top = 149 - n * 9;
    const oog = 207 + 17 * u;
    const licht = 168 - 30 * n;
    const voorlijk = `M55 341 Q${76.5 - 2*buiging} 191 98 41`;
    const achterlijk = `L${top} 45 Q192 99 ${oog} 242`;
    // Zeil met mastslurf, venster en een losser achterlijk aan de top.
    pad(g, voorlijk + achterlijk + ' L55 341Z', C.fg, 2, C.sail);
    pad(g, `M98 41 ${achterlijk} Q${licht} 101 ${top - 22 - n * 22} 43Z`, C.waterDeep, 0, C.water);
    pad(g, `M${mast(.48)+12} 184 L${oog-33} 181 L${oog-11} 240 L69 313Z`, C.muted, 1.4, C.sky);
    pad(g, `M${mast(.5)} 191 L${mast(.5)+8} 191 Q${mast(.18)+1} 95 108 42 L98 41 Q${mast(.18)-10} 95 ${mast(.5)} 191Z`, C.lp, 0, C.lp);
    for (const [y, x] of [[74, top + 16], [141, 185 + u * 7], [182, 195 + u * 12], [284, oog - (oog - 55) * 42 / 99]]) {
      pad(g, `M${mast((y-41)/300)} ${y} L${x} ${y}`, C.muted, 1.4);
    }
    const m = mast(.615);
    pad(g, `M${m} 225 Q104 249 234 242`, C.fg, 5);
    pad(g, `M${m} 225 Q130 219 234 242`, C.fg, 2.5);
    pad(g, voorlijk, C.fg, 5);
    pad(g, 'M9 350 Q27 360 52 360 H233 L227 371 Q94 374 54 371 Q22 369 9 350Z', C.fg, 2, '#fff');
    pad(g, 'M55 338 V360', C.fg, 6);
    pad(g, 'M64 337 L61 357', C.kracht, 4);
    pad(g, `M${oog} 242 H235`, C.werkelijk, 5);
    el('circle', { cx: oog, cy: 242, r: 4, fill: C.fg }, g);
    AH.arrow(g, { color: C.kracht, width: 3 }).set([77, 322], [77, 355]);
    AH.arrow(g, { color: C.werkelijk, width: 3 }).set([oog-23, 257], [237, 257]);
    for (const [y, x, kleur] of [[107, 171, C.schijn], [232, oog, C.lp]]) {
      pad(g, `M${mast((y-41)/300)} ${y} H${x} M${x} ${y} H273`, kleur, 4, 'none', { 'stroke-dasharray': '7 5' });
    }
  }

  function doorsnede(y, hoek, diepte, kleur, naam) {
    const x = 299, lengte = 211;
    text(tekening, x, y-61, naam, { size: 18, fill: kleur, anchor: 'start' });
    const g = el('g', { transform: `translate(${x} ${y})` }, tekening);
    if (hoek) {
      pad(g, `M0 0 H${lengte}`, C.muted, 1.8, 'none', { 'stroke-dasharray': '6 5' });
      const r = 104;
      pad(g, `M0 0 H${r} A${r} ${r} 0 0 1 ${r*Math.cos(hoek*RAD)} ${r*Math.sin(hoek*RAD)}Z`, C.moment, 1, '#e8dafa');
      text(g, 66, 66, 'twist', { fill: C.moment, size: 16 });
    }
    const koorde = el('g', { transform: `rotate(${hoek})` }, g);
    pad(koorde, `M0 0 H${lengte}`, kleur, 1.7);
    pad(koorde, `M0 0 Q87 ${2*diepte} ${lengte} 0`, kleur, 4.5);
    if (!hoek) {
      pad(koorde, `M96 0 V${diepte}`, C.moment, 3);
      text(koorde, 96, 56, 'bolling', { fill: C.moment, size: 16 });
    }
    el('circle', { cx: 0, cy: 0, r: 5, fill: C.fg }, g);
  }

  function teken() {
    const n = neer.value / 4, u = uit.value / 4;
    const diepte = 35 - 8*n - 14*u;
    const hoek = 5 + 15*n;
    tekening.replaceChildren();
    tuig(n, u);
    doorsnede(107, hoek, (24 - 11*n - 3*u), C.schijn, 'Boven in het zeil');
    doorsnede(277, 0, diepte, C.lp, 'Bij de giek');
    const bol = diepte > 28, vlak = diepte < 20;
    bolling.set(bol ? 'bol' : vlak ? 'vlak' : 'gemiddeld');
    twist.set(n < .5 ? 'weinig' : n > .5 ? 'veel' : 'gemiddeld');
    if (n > .5) advies.set(vlak
      ? 'Vlak bij de giek en open in de top. Zo houd je bij harde wind meer controle.'
      : 'De top loost druk. Bij de giek houd je nog bolling en dus trekkracht.');
    else if (n < .5) advies.set(bol
      ? 'Bol bij de giek, met weinig twist. Bij zachte wind helpt de top mee om vaart te maken.'
      : 'De top staat vrij dicht. Vier de uithaal wat als je bij de giek trekkracht mist.');
    else advies.set('Kijk wat er met de top gebeurt als je de neerhaler verder aantrekt.');
  }
  teken();
});
