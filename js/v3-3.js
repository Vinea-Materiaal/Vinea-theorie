/*
 * 3.3 Van aan de wind naar voor de wind: top view, the wind always comes from the top and the
 * boat turns (wind over starboard, boom to port). Everything is computed in the boat frame and
 * then rotated into the drawing, so the labels stay upright.
 * Boat speed comes from AHM.equilibrium (12 kn werkelijke wind, sails at best trim), so the
 * schijnbare wind is the one the boat really feels. The sail force is AHM.sailForce.
 */
AH.viz('v3-3', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const TWS = 12;                      // werkelijke wind, knots
  const S = 44;                        // pixels per metre (boat)
  const PX = 9;                        // pixels per knot (wind)
  const FS = 0.2;                      // pixels per newton
  // Sign of AH.boatTop's `sail` that puts the boom out to port (checked at runtime, see report).
  const PORT = AH.sailCurve([0, 0], 10, 1, 0)[12][0] < 0 ? 1 : -1;
  const O = [0, 30];                   // boat centre
  const box = [-260, -260, 520, 520];
  const s = AH.svg(stage, { viewBox: box, label: 'Bovenaanzicht van de boot met de schijnbare wind en de zeilkracht, verdeeld in voortstuwing en dwarskracht' });
  AH.el('rect', { x: box[0], y: box[1], width: box[2], height: box[3], fill: C.water }, s);
  const water = AH.waterMarks(s, { box, n: 34 });
  const streaks = AH.windStreaks(s, { box, n: 34, color: C.schijn });
  AH.text(s, 0, -240, 'wind', { fill: C.werkelijk, cls: 'lbl big' });
  AH.arrow(s, { color: C.werkelijk, width: 4 }).set([40, -252], [40, -222]);

  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: S });
  const profileLbl = AH.text(s, -244, -232, '', { cls: 'lbl big', anchor: 'start' });
  profileLbl.style.fontSize = '22px';

  const windG = AH.el('g', {}, s);
  const aTrue = AH.arrow(windG, { color: C.werkelijk, width: 5, label: 'werkelijke wind' });
  const aBoat = AH.arrow(windG, { color: C.vaart, width: 5, label: 'vaartwind' });
  const aApp = AH.arrow(windG, { color: C.schijn, width: 5, label: 'schijnbare wind' });

  const fG = AH.el('g', {}, s);
  const para = AH.el('path', { fill: 'none', stroke: C.kracht, 'stroke-opacity': 0.45, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, fG);
  const aLift = AH.arrow(fG, { color: '#b9a3d9', width: 3, label: 'lift', dash: '6 4' });
  const aDrag = AH.arrow(fG, { color: '#b9a3d9', width: 3, label: 'weerstand', dash: '6 4' });
  const aDrive = AH.arrow(fG, { color: C.krachtLicht, width: 4, dash: '8 5', label: 'voortstuwing', labelAt: 0.75 });
  const aSide = AH.arrow(fG, { color: C.krachtLicht, width: 4, dash: '8 5', label: 'dwarskracht', labelAt: 0.75 });
  const aTot = AH.arrow(fG, { color: C.kracht, width: 6, label: 'zeilkracht', labelAt: 0.8 });
  const zp = AH.point(fG, { label: 'Zp', color: C.zp, r: 6 });

  /* ---------- Controls ---------- */
  const names = (v) => (v < 60 ? 'aan de wind' : v < 80 ? 'halve wind' : v < 110 ? 'halve wind' : v < 150 ? 'ruime wind' : 'voor de wind');
  const twaS = AH.slider(controls, { label: 'Koers', min: 40, max: 180, step: 1, value: 45, fmt: (v) => `${v}° (${names(v)})` });
  const auto = AH.toggle(controls, { label: 'Zeil steeds goed trimmen', value: true });
  const boomS = AH.slider(controls, { label: 'Giek uit', min: AHM.P.minBoom, max: 90, step: 1, value: 12, fmt: (v) => `${v}°` });
  const showLD = AH.toggle(controls, { label: 'Lift en weerstand tonen', value: false });

  // Bar chart: voortstuwing and dwarskracht.
  const bs = AH.el('svg', { viewBox: '0 0 300 86', role: 'img', 'aria-label': 'Staafjes voor voortstuwing en dwarskracht' }, controls);
  bs.style.width = '100%';
  bs.style.height = 'auto';
  const bars = [['voortstuwing', 14], ['dwarskracht', 54]].map(([name, y]) => {
    AH.text(bs, 0, y, name, { cls: 'lbl small', fill: C.fg, anchor: 'start' });
    AH.el('rect', { x: 0, y: y + 8, width: 300, height: 14, rx: 4, fill: '#eef3f8' }, bs);
    const r = AH.el('rect', { x: 0, y: y + 8, height: 14, rx: 4, fill: name === 'voortstuwing' ? C.kracht : C.krachtLicht }, bs);
    const t = AH.text(bs, 300, y, '', { cls: 'lbl small', fill: C.fg, anchor: 'end' });
    return { r, t };
  });
  const out = AH.readouts(controls);
  const rBs = out.add('Bootsnelheid', C.vaart);
  const rApp = out.add('Schijnbare wind', C.schijn);
  const rF = out.add('Zeilkracht', C.kracht);
  const verdict = AH.verdict(controls);

  const eqCache = new Map();
  function eq(twa) {
    if (!eqCache.has(twa)) eqCache.set(twa, AHM.equilibrium({ tws: TWS * AHM.KN, twa }));
    return eqCache.get(twa);
  }

  let wind = [0, 0], flow = [0, 0];
  function update() {
    const twa = twaS.value;
    const e = eq(twa);
    const bsKn = e.bs / AHM.KN;
    // Boat frame: bow up, wind from starboard.
    const w = V.mul(V.dir(twa + 180), TWS);        // air moves away from where the wind comes from
    const v = V.mul(V.dir(0), bsKn);               // boat moves up the screen
    const app = V.sub(w, v);
    const awa = Math.abs(AH.angDiff(V.bearing(V.mul(app, -1)), 0));
    const aws = V.len(app);
    // Into the drawing: the boat turns, the wind stays coming from the top.
    const H = -twa;
    const R = (p) => V.add(O, V.rot(V.sub(p, O), H));
    const RV = (q) => V.rot(q, H);
    wind = V.mul(RV(app), 9);
    flow = V.mul(RV(v), -9);
    boat.pose(O, H);

    const boom = auto.value ? Math.round(e.boom * 2) / 2 : boomS.value;
    if (auto.value) boomS.value = Math.round(boom);
    const f = AHM.sailForce(aws * AHM.KN, awa, boom);
    const luff = f.state === 'klappert';
    boat.set({ sail: PORT * boom, jib: PORT * Math.min(boom * 0.85 + 4, 75), bulge: luff ? 0.08 : 0.3, lee: PORT });

    // Wind triangle, head to tail, ending at the mast.
    const mastB = V.add(O, [0, AH.BOAT.mastY * S]);
    const mast = R(mastB);
    const start = V.sub(mast, V.mul(RV(app), PX));
    const mid = V.add(start, V.mul(RV(w), PX));
    aTrue.set(start, mid);
    aBoat.set(mid, mast);
    aApp.set(start, mast);
    const k = V.cross(V.sub(mid, start), V.sub(mast, start)) > 0 ? 1 : -1;
    aTrue.place(0.45, k);
    aBoat.place(0.5, k);
    aApp.place(0.3, -k);

    // Sail force from the zeilpunt. Boat frame: drive forward (up), side to leeward (port = left).
    const z = R(V.add(mastB, V.mul(V.dir(180 - PORT * boom), 0.4 * AH.BOAT.boom * S)));
    zp.set(z);
    const toScr = (fx, fy) => RV([-fy * FS, -fx * FS]);
    const D = toScr(f.drive, 0), Sd = toScr(0, f.side), T = toScr(f.drive, f.side);
    aTot.set(z, V.add(z, T));
    aDrive.set(z, V.add(z, D));
    aSide.set(z, V.add(z, Sd));
    AH.attr(para, { d: AH.pathD([V.add(z, D), V.add(z, T), V.add(z, Sd)]) });
    aLift.set(z, V.add(z, toScr(f.lift[0], f.lift[1]))).show(showLD.value);
    aDrag.set(z, V.add(z, toScr(f.drag[0], f.drag[1]))).show(showLD.value);
    // Labels on the outside of the force parallelogram; hidden on short arrows (the bars give the numbers).
    const kf = V.cross(D, T) > 0 ? 1 : -1;
    aDrive.place(0.75, -kf).label(V.len(D) > 45 ? 'voortstuwing' : '');
    aSide.place(0.75, kf).label(V.len(Sd) > 45 ? 'dwarskracht' : '');
    aTot.place(0.8, kf);

    // Bij korte pijlen liggen de namen op elkaar: dan schuiven ze uit elkaar.
    AH.uiteen([aTot, aApp, aDrive, aSide, aTrue, aBoat, aLift, aDrag].map((a) => a.el.querySelector('text')), box, [[-30, -256, 90, 40], [-250, -248, 200, 30], [-248, 186, 132, 60], [z[0] - 8, z[1] - 22, 44, 30]]);

    // Lift or drag profile: which part of the force is bigger.
    const L = V.len(f.lift), Dr = V.len(f.drag);
    const prof = luff ? 'klappert' : L >= Dr ? 'liftprofiel' : 'weerstandsprofiel';
    profileLbl.textContent = prof;
    AH.attr(profileLbl, { fill: prof === 'liftprofiel' ? C.accent : prof === 'klappert' ? C.muted : C.kracht });

    // Bars and readouts.
    const maxF = 1000;
    [[f.drive, bars[0]], [Math.abs(f.side), bars[1]]].forEach(([val, b]) => {
      AH.attr(b.r, { width: AH.clamp(Math.max(0, val) / maxF * 300, 0, 300) });
      b.t.textContent = `${Math.round(val)} N`;
    });
    rBs.set(`${AH.fmt(bsKn, 1)} kn`);
    rApp.set(`${AH.fmt(aws, 1)} kn, ${Math.round(awa)}°`);
    rF.set(`${Math.round(f.total)} N`);

    if (luff) verdict.set('Het zeil staat te los en klappert. Trek de schoot aan.', 'bad');
    else if (prof === 'weerstandsprofiel') verdict.set('Weerstandsprofiel: het zeil vangt de wind. De kracht wijst met de wind mee.');
    else if (f.drive < Math.abs(f.side)) verdict.set('Liftprofiel: veel dwarskracht, weinig voortstuwing.');
    else verdict.set('Liftprofiel: de zeilkracht wijst nu vooral naar voren.', 'good');
  }

  twaS.on(update);
  auto.on(update);
  boomS.on(() => { auto.value = false; update(); });
  showLD.on(update);
  update();

  const key = AH.flowKey(s, -244, 200, { air: C.schijn, airLabel: 'lucht' });
  AH.indeling(stage, (n) => { AH.attr(key, { transform: n ? 'translate(-240 206) scale(1.3)' : 'translate(-244 200)' }); update(); });
  const tick = (dt) => { streaks.update(dt, wind); water.update(dt, flow); };
  if (!AH.reduceMotion) AH.loop(root, tick);
  else tick(0);
});
