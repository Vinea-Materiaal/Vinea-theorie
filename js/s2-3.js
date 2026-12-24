/*
 * Vinea-theorie: kopie van Zeilnerd 2.3, eenvoudiger: zonder de snelheid (inzinking staat alleen in
 * de tekst). Eén schuif van onbeladen naar beladen, en jouw boot.
 *
 * 2.3 Diepgang en de vaargeul. A cross-section of a canal like the Prinses Margrietkanaal:
 * a deep vaargeul in the middle between red and green buoys, shallow water beside it with a
 * recreatiegeul (red-white and green-white buoys). The big ship sinks deeper with speed
 * (squat, AHS.squat) and fits only in the geul. Drag your own boat across: with its draught
 * (the zwaard of the Vago up or down) it can sail where the ship cannot.
 * Depths and widths of the profile are an example, not a chart. The speed goes up to what the
 * ship can sail on the Prinses Margrietkanaal (AHS.vTop, as in 2.1).
 */
AH.viz('s2-3', ({ stage, controls }) => {
  const { C } = AH;
  // Twee indelingen; SX en SY = px per metre opzij en omlaag. Op een telefoon even breed getekend, met minder lucht.
  const LAYOUTS = {
    breed: { W: 760, H: 345, SX: 6.6, SY: 34, WL: 105, X0: 20 },
    smal: { W: 400, H: 236, SX: 3.5, SY: 17.5, WL: 98, X0: 8 },
  };
  let { W, H, SX, SY, WL, X0 } = LAYOUTS.breed, smal = false;
  const KEY = AH.boatKey, DRAFT = AHS.DRAFT[KEY];
  // Bottom profile across the canal (m from the left bank, depth).
  const PROF = [[0, -0.6], [6, 1.2], [14, 2.0], [26, 2.2], [34, 5.0], [76, 5.0], [84, 2.2], [96, 2.0], [104, 1.2], [110, -0.6]];
  const depthAt = (x) => {
    for (let i = 0; i < PROF.length - 1; i++) {
      const [a, da] = PROF[i], [b, db] = PROF[i + 1];
      if (x >= a && x <= b) return da + (db - da) * (x - a) / (b - a);
    }
    return 0;
  };
  const GEUL = [30, 80], REC = [[8, 24], [86, 102]];
  const PX = (x) => X0 + x * SX, PY = (d) => WL + d * SY;

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Doorsnede van een kanaal met de vaargeul, het schip en jouw boot' });
  let D = null;
  function teken() {
    s.textContent = '';
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.el('rect', { x: 0, y: 0, width: W, height: WL, class: 'sky' }, s);
    AH.el('rect', { x: 0, y: WL, width: W, height: H - WL, fill: C.water }, s);
    const shipOk = AH.el('rect', { y: WL, fill: C.vaart, opacity: 0.12 }, s);
    const meOk = AH.el('g', {}, s);
    AH.el('path', { d: `M0 ${H}` + PROF.map(([x, d]) => `L${PX(x)} ${PY(d)}`).join('') + `L${W} ${PY(-0.6)}L${W} ${H}Z`, fill: '#c9b48a', stroke: '#8a7650', 'stroke-width': 1.5 }, s);
    AH.el('line', { x1: 0, x2: W, y1: WL, y2: WL, stroke: C.waterDeep, 'stroke-width': 2 }, s);
    // Buoys: the vaargeul red and green, the recreatiegeul striped.
    const buoy = (x, color, striped) => {
      const g = AH.el('g', { transform: `translate(${PX(x)} ${WL})` }, s);
      AH.el('path', { d: 'M-6 2 L6 2 L4 -18 L-4 -18 Z', fill: color, stroke: C.hullLine, 'stroke-width': 1.2 }, g);
      if (striped) for (const y of [-6, -14]) AH.el('rect', { x: -5, y: y - 2, width: 10, height: 3, fill: '#fff' }, g);
    };
    buoy(GEUL[0], '#d62828', false); buoy(GEUL[1], '#2e9e4f', false);
    buoy(REC[0][0], '#d62828', true); buoy(REC[1][1], '#2e9e4f', true);
    AH.text(s, PX((GEUL[0] + GEUL[1]) / 2), H - (smal ? 30 : 14), 'vaargeul', { cls: 'lbl', fill: C.fg });
    AH.text(s, PX((REC[0][0] + REC[0][1]) / 2), H - (smal ? 30 : 14), 'recreatiegeul', { cls: 'lbl small', fill: C.fg });
    AH.text(s, PX((REC[1][0] + REC[1][1]) / 2), H - (smal ? 30 : 14), 'recreatiegeul', { cls: 'lbl small', fill: C.fg });
    AH.text(s, smal ? W / 2 : W - 10, smal ? H - 10 : 16, 'diepte 5× groter getekend', { cls: 'lbl small', fill: smal ? C.fg : C.muted, anchor: smal ? 'middle' : 'end' });

    const shipG = AH.el('g', {}, s);
    const ship = AHS.section(shipG, { s: 1 });
    const keelTxt = AH.text(s, 0, 0, '', { cls: 'lbl', fill: C.fg });
    const keelLine = AH.el('path', { fill: 'none', stroke: C.kracht, 'stroke-width': 2 }, s);
    // Your boat: hull, mast, and the zwaard or kiel below.
    const meG = AH.el('g', {}, s);
    const meFoil = AH.el('rect', { x: -1.5, y: 0, width: 3, fill: C.hullLine }, meG);
    AH.el('path', { d: 'M-12 -6 L12 -6 L9 4 L-9 4 Z', fill: '#fff', stroke: C.hullLine, 'stroke-width': 1.5 }, meG);
    AH.el('line', { x1: 0, x2: 0, y1: -6, y2: -70, stroke: C.hullLine, 'stroke-width': 2 }, meG);
    const grab = AH.el('rect', { x: -26, y: -76, width: 52, height: 120, fill: '#fff', opacity: 0.01 }, meG);
    const meTxt = AH.text(s, 0, 0, 'jij', { cls: 'lbl big', fill: C.title });
    const hint = AHS.dragHint(s);
    AH.drag(grab, s, sleep);
    return { shipOk, meOk, shipG, ship, keelTxt, keelLine, meG, meFoil, meTxt, hint };
  }

  /* ---------- Controls ---------- */
  const load = AH.choice(controls, { label: 'Lading van het schip', value: 100, options: [{ value: 100, label: 'beladen' }, { value: 0, label: 'onbeladen' }] });
  const zw = DRAFT.down !== DRAFT.up
    ? AH.choice(controls, { label: 'Zwaard', value: 'down', options: [{ value: 'down', label: 'neer' }, { value: 'up', label: 'op' }] })
    : { value: 'down', on() { return this; } };
  const out = AH.readouts(controls);
  const rT = out.add('Diepgang schip');
  const rKeel = out.add('Water onder de kiel');
  const rMe = out.add('Jouw diepgang');
  const verdict = AH.verdict(controls);

  let meX = 18;
  const sleep = (p) => { D.hint.done(); meX = AH.clamp((p[0] - X0) / SX, 4, 106); update(); };

  function update() {
    const { shipOk, meOk, shipG, ship, keelTxt, keelLine, meG, meFoil, meTxt, hint } = D;
    const sh = AHS.ship('vracht', load.value / 100);
    const sq = 0;
    const T = sh.T + sq;
    const mid = (GEUL[0] + GEUL[1]) / 2;
    ship.set({ kind: 'vracht', load: load.value / 100, sink: sq });
    AH.attr(shipG, { transform: `translate(${PX(mid)} ${WL}) scale(${SX} ${SY})` });
    const keel = depthAt(mid) - T;
    AH.attr(keelLine, { d: `M${PX(mid) - 8} ${PY(T)}H${PX(mid) + 8}M${PX(mid)} ${PY(T)}V${PY(depthAt(mid))}M${PX(mid) - 8} ${PY(depthAt(mid))}H${PX(mid) + 8}` });
    AH.attr(keelTxt, { x: PX(mid) + 14, y: PY((T + depthAt(mid)) / 2), 'text-anchor': 'start' });
    keelTxt.textContent = `${AH.fmt(keel, 1)} m`;
    // Where the ship fits: at least 0.3 m under its keel, and its full width.
    let a = null, b = null;
    for (let x = 0; x <= 110; x += 0.5) if (depthAt(x - sh.B / 2) >= T + 0.3 && depthAt(x + sh.B / 2) >= T + 0.3) { if (a === null) a = x - sh.B / 2; b = x + sh.B / 2; }
    AH.attr(shipOk, { x: a === null ? 0 : PX(a), width: a === null ? 0 : (b - a) * SX, height: H - WL });

    // Your boat.
    const d = DRAFT[zw.value];
    meOk.textContent = '';
    let run = null;
    for (let x = 0; x <= 110.01; x += 1) {
      const ok = depthAt(x) >= d + 0.1;
      if (ok && run === null) run = x;
      if ((!ok || x >= 110) && run !== null) { AH.el('rect', { x: PX(run), y: WL - 4, width: (x - run) * SX, height: 4, fill: C.vaart }, meOk); run = null; }
    }
    AH.attr(meFoil, { height: d * SY });
    const ground = depthAt(meX) < d;
    AH.attr(meG, { transform: `translate(${PX(meX)} ${WL - 2})` });
    AH.attr(meTxt, { x: PX(meX), y: WL - 86 });
    hint.at(PX(meX) + (meX > 90 ? -52 : 52), WL - 40);

    rT.set(`${AH.fmt(sh.T, 1)} m`);
    rKeel.set(keel < 0 ? 'geen: aan de grond' : `${AH.fmt(keel, 1)} m`);
    rMe.set(`${AH.fmt(d, 1)} m`);
    const inGeul = meX > GEUL[0] && meX < GEUL[1];
    if (ground) verdict.set('Jouw boot loopt hier aan de grond. Zet het zwaard op, of vaar dieper.', 'bad');
    else if (inGeul) verdict.set('Je bent in de vaargeul. Daar moet het grote schip varen, en uitwijken kan het niet. Ga eruit.', 'bad');
    else verdict.set('Goed: jij vaart buiten de vaargeul, waar het grote schip niet kan komen.', 'good');
  }
  [load, zw].forEach((c) => c.on(update));
  AHS.narrow(stage, (n) => {
    smal = n;
    ({ W, H, SX, SY, WL, X0 } = LAYOUTS[n ? 'smal' : 'breed']);
    D = teken();
    update();
  });
});
