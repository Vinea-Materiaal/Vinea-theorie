/*
 * Neerhouder en onderlijkstrekker aan de wind (Vinea theorie, toepassing thema 4). Een kleiner
 * trimbord voor de Vago met alleen grootschoot, neerhouder en onderlijkstrekker, zodat je ziet
 * wat die twee lijnen met het zeil doen. Gestippeld: hetzelfde zeil met de lijn die je het laatst
 * bewoog helemaal los. Twee knoppen zetten de lijnen zoals bij zeer zachte en zeer harde wind.
 * Vorm uit het zeilvormmodel (zeilvorm.js, regels per lijn als schatting).
 */
AH.viz('lijnen', ({ stage, controls }) => {
  const full = AHZ.BOATS.vago;
  const KEYS = ['grootschoot', 'neerhouder', 'onderlijk'];
  const rest = Object.fromEntries(full.ropes.map((r) => [r.key, r.start]));
  // Dezelfde boot, met alleen deze drie lijnen; de andere blijven op hun beginstand.
  const boat = { ...full, ropes: full.ropes.filter((r) => KEYS.includes(r.key)), shape: (s, load) => full.shape({ ...rest, ...s }, load) };
  const WIND = { zacht: 0.35, matig: 1, hard: 2.2 };   // druk op het zeil, 1 = ± 10 knopen
  let load = WIND.matig, last = 'neerhouder';

  const view = AHZ.view(stage, { boat: full, mode: 'shape', pickSail: false, jibLines: false });
  const wind = AH.choice(controls, {
    label: 'Wind',
    value: 'matig',
    options: [{ value: 'zacht', label: 'Zeer zacht' }, { value: 'matig', label: 'Matig' }, { value: 'hard', label: 'Zeer hard' }],
  });
  const ropes = AHZ.ropes(controls, boat, () => {}, { chips: true });
  KEYS.forEach((k) => ropes.sliders[k].on(() => { last = k; update(); }));
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  AH.button(btns, { label: 'Zet zoals bij zeer zachte wind', secondary: true, onClick: () => preset('zacht') });
  AH.button(btns, { label: 'Zet zoals bij zeer harde wind', secondary: true, onClick: () => preset('hard') });
  const table = AHZ.shapeTable(controls);
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[AHZ.LEVEL_COLOR.boven, 'boven'], [AHZ.LEVEL_COLOR.midden, 'midden'], [AHZ.LEVEL_COLOR.onder, 'onder'], ['#8b95a7', 'gestippeld: deze lijn los']]);

  // Aan de wind, zoals in de tabel op de pagina.
  const PRESET = {
    zacht: { grootschoot: 0.8, neerhouder: 0.05, onderlijk: 0.25 },
    hard: { grootschoot: 0.95, neerhouder: 0.95, onderlijk: 1 },
  };
  function preset(w) {
    ropes.set(PRESET[w]);
    wind.value = w;
    load = WIND[w];
    last = 'preset-' + w;
    update();
  }
  wind.on((v) => { load = WIND[v]; update(); });

  const SAY = {
    grootschoot: 'Grootschoot: de hoek van het zeil. Aangetrokken trekt hij de giek ook omlaag, dan gaat het achterlijk dicht (minder twist). Vier je hem, dan gaat de giek omhoog als de neerhouder los is.',
    neerhouder: 'Neerhouder: houdt de giek omlaag, ook als je viert. Kijk naar de twist: met een strakke neerhouder blijft het achterlijk dicht. Strak buigt hij ook de mast, dan wordt het zeil in het midden vlakker.',
    onderlijk: 'Onderlijkstrekker: kijk naar de onderste doorsnede. Strak = vlak onderin, los = bol onderin. Bovenin verandert bijna niets.',
    'preset-zacht': 'Zeer zachte wind: neerhouder los en onderlijk bijna los. Het zeil is bol (kracht) en bovenin staat het een beetje open, zodat de zwakke stroming blijft aanliggen.',
    'preset-hard': 'Zeer harde wind: alles strak. Vlak onderin en in het midden, het zeil maakt minder kracht en minder helling. Vier je nu de schoot, dan gaat de giek naar buiten en niet omhoog.',
  };

  function update() {
    const v = ropes.values();
    const shape = boat.shape(v, load);
    const ghost = KEYS.includes(last) ? boat.shape({ ...v, [last]: 0 }, load) : null;
    view.set({ shape, ghost });
    table.set(shape.main, 'main');
    verdict.set(SAY[last]);
  }
  update();
});
