/*
 * Vinea-theorie: kopie van Zeilnerd 1.1, met de zes gevaren van een groot schip als balken
 * (zuiging, dode hoek, luwte, diepgang, manoeuvreren, remweg) en mooiere schepen (schip.js).
 *
 * 1.1 Beladen of leeg. The big ship from the side (AHS.side), loaded or empty, for three
 * kinds of ship. Readouts for draught, freeboard, height and mass; bars for the dangers that
 * change with the load: zuiging (drop of the water at 13 km/h on the Prinses
 * Margrietkanaal), remweg (noodstop from 13 km/h), dode hoek (for a boat 1 m high), wind on
 * the hull (side area) and luwte (height above the water).
 * With containers on deck the skipper raises the wheelhouse all the way (as the rules ask);
 * height, wind and luwte are for the ship without the raised wheelhouse, which is small.
 */
AH.viz('s1-1', ({ stage, controls }) => {
  const { C } = AH;
  // Twee indelingen. Op een telefoon staat het schip even groot, met minder lucht en water eromheen
  // en de diepgang onder het schip. Hoogtes zijn 2× groter getekend dan lengtes.
  const LAYOUTS = {
    breed: { W: 700, H: 282, WL: 212, X0: 50, SX: 5.4, SY: 11 },
    smal: { W: 400, H: 186, WL: 116, X0: 22, SX: 3.1, SY: 6.3 },
  };
  const V = 13 * AHS.KMH, PM = AHS.WATERS.pm;

  const s = AH.svg(stage, { viewBox: [0, 0, LAYOUTS.breed.W, LAYOUTS.breed.H], label: 'Een binnenvaartschip van opzij, beladen of leeg' });
  let D = null;
  function teken(smal) {
    const { W, H, WL, X0, SX, SY } = LAYOUTS[smal ? 'smal' : 'breed'];
    s.textContent = '';
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.el('rect', { x: 0, y: 0, width: W, height: WL, class: 'sky' }, s);
    const shipG = AH.el('g', {}, s);
    const ship = AHS.side(shipG, { sx: SX, sy: SY }).pose([X0, WL]);
    AH.el('rect', { x: 0, y: WL, width: W, height: H - WL, fill: C.water, opacity: 0.7 }, s);
    AH.el('line', { x1: 0, x2: W, y1: WL, y2: WL, stroke: C.waterDeep, 'stroke-width': 2 }, s);
    const dims = AH.el('g', {}, s);
    const dimLine = (color) => AH.el('path', { fill: 'none', stroke: color, 'stroke-width': 2.5 }, dims);
    const dT = dimLine(C.kracht), dH = dimLine(C.accent);
    const tT = AH.text(dims, 0, 0, '', { fill: C.kracht, anchor: 'start' });
    const tH = AH.text(dims, 0, 0, '', { fill: C.accent, anchor: 'end' });
    AH.text(s, W - 10, H - 8, 'hoogte 2× groter getekend', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    return { smal, X0, WL, SX, SY, ship, dT, dH, tT, tH };
  }

  /* ---------- Controls ---------- */
  const kind = AH.choice(controls, { label: 'Soort schip', value: 'vracht', options: [
    { value: 'vracht', label: 'vrachtschip' }, { value: 'container', label: 'containerschip' }, { value: 'passagier', label: 'passagiersschip' },
  ] });
  const load = AH.choice(controls, { label: 'Lading', value: 100, options: [{ value: 100, label: 'beladen' }, { value: 0, label: 'onbeladen' }] });
  const out = AH.readouts(controls);
  const rT = out.add('Diepgang', C.kracht);
  const rH = out.add('Boven water', C.accent);
  const rM = out.add('Gewicht');
  // De balken staan onder de tekening: zo valt er geen leeg vlak naast de bediening.
  const bars = AH.htmlEl('div', { class: 'gevaren onder', 'aria-label': 'De zes gevaren' }, stage);
  const bar = (name, max, fmt) => {
    const row = AH.htmlEl('div', { class: 'rij' }, bars);
    AH.htmlEl('span', { class: 'naam', text: name }, row);
    const b = AH.htmlEl('i', {}, AH.htmlEl('span', { class: 'balk' }, row));
    const w = AH.htmlEl('span', { class: 'waarde' }, row);
    return (v) => {
      const f = Math.min(1, (isFinite(v) ? v : max) / max);
      b.style.width = `${f * 100}%`;
      b.style.background = f < 0.35 ? C.vaart : f < 0.65 ? C.werkelijk : C.kracht;   // small, medium, large
      w.textContent = fmt(v);
    };
  };
  const m = (v) => (!isFinite(v) ? 'alles' : v > 500 ? '> 500 m' : `${Math.round(v)} m`);
  const bZ = bar('Zuiging', 0.35, (v) => `${Math.round(v * 100)} cm`);
  const bD = bar('Dode hoek', 250, m);
  const bL = bar('Luwte', 12, (v) => `${AH.fmt(v, 1)} m`);
  const bT = bar('Diepgang', 3.5, (v) => `${AH.fmt(v, 1)} m`);
  const bW = bar('Manoeuvreren', 900, (v) => (v < 315 ? 'goed' : v < 585 ? 'matig' : 'lastig'));
  const bR = bar('Remweg', 320, m);
  AH.htmlEl('p', { class: 'notitie', text: 'Zuiging: waterdaling bij 13 km/u in een kanaal. Dode hoek: voor een boot van 1 m hoog. Luwte: hoogte boven water. Manoeuvreren: wind op de romp tegenover het water onder de romp; hoe minder onder water, hoe meer het schip wegglijdt en afdrijft. Remweg: noodstop vanaf 13 km/u.' }, bars);
  const verdict = AH.verdict(controls);

  function update() {
    const { smal, X0, WL, SX, SY, ship, dT, dH, tT, tH } = D;
    const k = AHS.TYPES[kind.value], ld = load.value / 100;
    const lift = kind.value === 'container' && AHS.ship('container', ld).tiers > 0 ? k.lift : 0;
    ship.set({ kind: kind.value, load: ld, lift });
    const sh = ship.s, low = AHS.ship(kind.value, ld);
    // Dimension lines: draught at the stern, height at the bow.
    const xs = X0 + 26 * SX, xb = X0 + sh.L * SX + 14;
    AH.attr(dT, { d: `M${xs - 6} ${WL}H${xs + 6}M${xs} ${WL}V${WL + sh.T * SY}M${xs - 6} ${WL + sh.T * SY}H${xs + 6}` });
    if (smal) AH.attr(tT, { x: xs, y: WL + sh.T * SY + 18, 'text-anchor': 'middle' });
    else AH.attr(tT, { x: xs + 10, y: WL + Math.max(sh.T * SY / 2, 10) + 2 });
    tT.textContent = `diepgang ${AH.fmt(sh.T, 1)} m`;
    AH.attr(dH, { d: `M${xb - 6} ${WL}H${xb + 6}M${xb} ${WL}V${WL - low.top * SY}M${xb - 6} ${WL - low.top * SY}H${xb + 6}` });
    AH.attr(tH, { x: xb - 10, y: WL - low.top * SY - 12 });
    tH.textContent = `boven water ${AH.fmt(low.top, 1)} m`;

    rT.set(`${AH.fmt(sh.T, 1)} m`);
    rH.set(`${AH.fmt(low.top, 1)} m (romp ${AH.fmt(sh.fb, 1)} m)`);
    rM.set(`${Math.round(sh.mass / 1000 / 10) * 10} ton`);
    const z = AHS.schijf(V, PM.W, PM.D, sh.T, sh.B).z;
    bZ(z);
    const blind = AHS.blindAhead(sh, 1);
    bD(blind);
    bL(low.top);
    bT(sh.T);
    bW(low.windArea / Math.max(0.6, sh.T) * 1.6);
    bR(AHS.stop(sh, V).dist);

    const l = load.value;
    if (kind.value === 'passagier') verdict.set('Een passagiersschip ligt vol of leeg ongeveer even diep. De schipper zit voorin: de dode hoek is klein, maar het schip is hoog en vangt veel wind.');
    else if (kind.value === 'container' && sh.tiers >= 3) verdict.set(`Met ${sh.tiers} lagen containers ziet de schipper ${Math.round(blind)} m voor de boeg niets, ook met de stuurhut helemaal omhoog. Het schip is zwaar en vangt veel wind.`, 'bad');
    else if (kind.value === 'container' && sh.tiers > 0) verdict.set(`Met ${sh.tiers === 1 ? 'één laag' : 'twee lagen'} containers moet de stuurhut omhoog, anders ziet de schipper niets voor de boeg. Het schip vangt veel wind.`, 'bad');
    else if (l >= 70) verdict.set('Beladen: het schip ligt diep. Veel zuiging, veel diepgang en een lange remweg.', 'bad');
    else if (l <= 30) verdict.set('Onbeladen: het schip ligt hoog. Een grote dode hoek, veel luwte, en het glijdt in bochten en bij zijwind weg.', 'bad');
    else verdict.set('Half beladen: van alles een beetje.');
  }
  // Breed scherm: de balken onder de tekening. Telefoon: in de bediening, want daar blijft de tekening staan.
  AHS.narrow(stage, (n) => {
    D = teken(n);
    if (n) controls.insertBefore(bars, controls.querySelector('.verdict') || null);
    else stage.appendChild(bars);
    update();
  });
  [kind, load].forEach((c) => c.on(update));
});
