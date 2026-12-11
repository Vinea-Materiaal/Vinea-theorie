/* 4.2 Roer: the force on the rudder splits into a sturend and a remmend deel; too much rudder stalls. */
AH.viz('v4-2', ({ root, stage, controls }) => {
  const { C, V, BOAT } = AH;
  const S = 90;                       // pixels per metre
  const PXN = 0.4;                    // pixels per newton
  // Wide screens get a wider drawing (less tall); phones a narrower one.
  const LAYOUTS = { wide: { box: [-330, -125, 660, 510], maxF: 230 }, narrow: { box: [-215, -125, 430, 520], maxF: 175 } };
  let box = LAYOUTS.wide.box, MAXF = 230, mode = '';
  const s = AH.svg(stage, { viewBox: box, label: 'Bovenaanzicht van het achterschip met het roer, de kracht op het roer en het moment om het lateraalpunt' });
  const bg = AH.el('rect', { fill: C.water }, s);

  // Water flowing along the boat: dashed lines that move.
  const flowG = AH.el('g', {}, s);
  const flowLines = [];
  for (let x = -325; x <= 325; x += 25) {
    flowLines.push(AH.el('line', { x1: x, x2: x, y1: -200, y2: 500, stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '10 22', 'stroke-linecap': 'round', opacity: 0.75 }, flowG));
  }
  const eddyG = AH.el('g', {}, s);

  // Hull (the same shape as everywhere), mast and zwaard.
  const hullG = AH.el('g', {}, s);
  const rudderUnder = AH.el('g', {}, hullG);      // doorgestoken: blade under the hull, drawn first
  AH.el('path', { d: AH.pathD(AH.hullTop().map((p) => V.mul(p, S)), true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2.5 }, hullG);
  AH.el('rect', { x: -4, y: (BOAT.zwaardY - 0.35) * S, width: 8, height: 0.7 * S, rx: 3, fill: C.hullLine }, hullG);
  AH.el('circle', { cx: 0, cy: BOAT.mastY * S, r: 9, fill: C.hullLine }, hullG);
  const well = AH.el('rect', { width: 26, height: 16, rx: 4, fill: '#e3ebf3', stroke: C.hullLine, 'stroke-width': 1.5 }, hullG);
  // The top of the boat fades out: the drawing is cut off above the mast.
  const defs = AH.el('defs', {}, s);
  const grad = AH.el('linearGradient', { id: 'v42fade', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  AH.el('stop', { offset: 0, 'stop-color': C.water, 'stop-opacity': 1 }, grad);
  AH.el('stop', { offset: 1, 'stop-color': C.water, 'stop-opacity': 0 }, grad);
  const fade = AH.el('rect', { height: 70, fill: 'url(#v42fade)' }, s);

  // Rudder blade (foil) and tiller.
  const CHORD = 0.55 * S;
  const foilPts = [];
  for (let i = 0; i <= 20; i++) {
    const x = i / 20;
    const t = 0.7 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
    foilPts.push([t * CHORD, x * CHORD]);
  }
  const foilD = AH.pathD(foilPts.concat(foilPts.slice(1, -1).reverse().map(([x, y]) => [-x, y])), true);
  const rudderG = AH.el('g', {}, s);
  const tiller = AH.el('line', { stroke: '#8a5a2b', 'stroke-width': 6, 'stroke-linecap': 'round' }, rudderG);
  const blade = AH.el('path', { d: foilD, fill: C.hullLine }, rudderG);
  const pivot = AH.el('circle', { r: 4, fill: '#fff', stroke: C.hullLine, 'stroke-width': 2 }, rudderG);

  // Arm, werklijn and moment around Lp.
  const momG = AH.el('g', {}, s);
  const werklijn = AH.el('line', { stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '6 5', opacity: 0.7 }, momG);
  const armLine = AH.el('line', { stroke: C.moment, 'stroke-width': 3, 'stroke-dasharray': '8 5' }, momG);
  const armLbl = AH.text(momG, 0, 0, '', { fill: C.moment, anchor: 'start' });
  const momArc = AH.arc(momG, { color: C.moment, width: 4 });
  const momLbl = AH.text(momG, 0, 0, '', { fill: C.moment, cls: 'lbl big' });
  const LP = [0, BOAT.zwaardY * S];
  AH.point(momG, { label: 'Lp', color: C.lp, r: 7, dx: -12, dy: -12 }).labelPos(-12, -12, 'end').set(LP);

  // Forces at the rudder.
  const forceG = AH.el('g', {}, s);
  const guides = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-width': 1.2, 'stroke-dasharray': '2 4', opacity: 0.6 }, forceG);
  const aSteer = AH.arrow(forceG, { color: C.krachtLicht, width: 4 });
  const aBrake = AH.arrow(forceG, { color: C.krachtLicht, width: 4 });
  const aTotal = AH.arrow(forceG, { color: C.kracht, width: 5 });
  const lSteer = AH.text(forceG, 0, 0, 'sturend deel', { fill: C.kracht });
  const lBrake = AH.text(forceG, 0, 0, 'remmend deel', { fill: C.kracht });
  const lTotal = AH.text(forceG, 0, 0, 'kracht op het roer', { fill: C.kracht });
  const lShort = AH.text(forceG, 0, 0, '(pijl ingekort)', { fill: C.muted, cls: 'lbl small' });
  const flowArrow = AH.arrow(s, { color: C.drijf, width: 4, label: 'water', head: 14 });

  /* ---- Controls ---- */
  const angle = AH.slider(controls, {
    label: 'Roerhoek', min: -45, max: 45, step: 1, value: 10,
    fmt: (v) => (v === 0 ? '0° (recht)' : `${Math.abs(v)}° helmstok naar ${v > 0 ? 'BB' : 'SB'}`),
  });
  const speed = AH.slider(controls, { label: 'Bootsnelheid', min: 0, max: 7, step: 0.1, value: 4, fmt: (v) => `${AH.fmt(v, 1)} kn` });
  const kind = AH.choice(controls, { label: 'Roer', options: [{ value: 'aan', label: 'aangehangen' }, { value: 'door', label: 'doorgestoken' }], value: 'aan' });
  const dir = AH.choice(controls, { label: 'Varen', options: [{ value: 1, label: 'vooruit' }, { value: -1, label: 'deinzen' }], value: 1 });
  const out = AH.readouts(controls);
  const rSteer = out.add('Sturend deel', C.kracht);
  const rBrake = out.add('Remmend deel', C.kracht);
  const rArm = out.add('Arm tot Lp', C.moment);
  const rMom = out.add('Moment', C.moment);
  const say = AH.verdict(controls);
  AH.legend(controls, [[C.kracht, 'kracht op het roer'], [C.krachtLicht, 'sturend en remmend deel'], [C.moment, 'arm en moment']]);

  let flowSpeed = 0, stalled = false, suction = [0, 0], te = [0, 0], cp = [0, 0];

  function update() {
    const r = angle.value;                  // + = blade trailing edge to starboard (tiller to port)
    const kn = speed.value, v = kn * AHM.KN;
    const fwd = dir.value;                  // 1 = vooruit, -1 = deinzen
    const pivotY = kind.value === 'aan' ? BOAT.rudderY : BOAT.rudderY - 0.6;
    const P = [0, pivotY * S];
    const bd = [Math.sin(r * AH.RAD), Math.cos(r * AH.RAD)];   // from the pivot to the aft end of the blade

    // Blade and tiller. A doorgestoken rudder sits under the hull: draw it see-through.
    AH.attr(blade, { transform: `translate(${P[0]} ${P[1]}) rotate(${-r})` });
    const under = kind.value === 'door';
    AH.attr(blade, { 'fill-opacity': under ? 0.45 : 1, stroke: under ? C.hullLine : 'none', 'stroke-dasharray': under ? '4 3' : null, 'stroke-width': 1.5 });
    const tEnd = V.sub(P, V.mul(bd, (under ? 0.75 : 0.95) * S));
    AH.attr(tiller, { x1: P[0], y1: P[1], x2: tEnd[0], y2: tEnd[1] });
    AH.attr(pivot, { cx: P[0], cy: P[1] });
    AH.attr(well, { x: -13, y: P[1] - 8, display: under ? null : 'none' });

    // Force from the shared model. It acts at a quarter chord behind the leading edge,
    // and when sailing backwards the aft end of the blade is the leading edge.
    // Classic picture: the water pushes on the blade, so the force stands 90° on the blade.
    // Its size is the normal part of lift + drag from the shared model; split along and across the boat.
    const fm = AHM.rudderForce(v, r);
    const ra = Math.abs(r) * AH.RAD;
    const normal = fm.steer * Math.cos(ra) + fm.brake * Math.sin(ra);
    const f = { steer: normal * Math.cos(ra), brake: normal * Math.sin(ra), total: normal, stalled: fm.stalled };
    stalled = f.stalled && v > 0.05;
    cp = V.add(P, V.mul(bd, (fwd > 0 ? 0.25 : 0.75) * CHORD));
    // Trailing edge: the aft end going forward, the pivot end going backwards.
    te = fwd > 0 ? V.add(P, V.mul(bd, CHORD)) : P;
    const side = -Math.sign(r) * fwd;         // steering part points to port (−x) going forward with r > 0
    const steerV = [side * f.steer * PXN, 0];
    const brakeV = [0, fwd * f.brake * PXN];  // always against the motion
    let tot = V.add(steerV, brakeV);
    const k = V.len(tot) > MAXF ? MAXF / V.len(tot) : 1;
    tot = V.mul(tot, k);
    const sv = V.mul(steerV, k), bv = V.mul(brakeV, k);
    aTotal.set(cp, V.add(cp, tot));
    aSteer.set(cp, V.add(cp, sv));
    aBrake.set(cp, V.add(cp, bv));
    const tip = V.add(cp, tot), sTip = V.add(cp, sv), bTip = V.add(cp, bv);
    // Labels at fixed spots around the tips, so they never sit on top of each other:
    // sturend above its tip, the total below its tip, remmend on the other side of the blade.
    const sx = side || 1, anc = sx < 0 ? 'end' : 'start';
    AH.attr(lSteer, { x: sTip[0] + sx * 4, y: sTip[1] - fwd * 16, 'text-anchor': anc });
    AH.attr(lTotal, { x: tip[0] + sx * 6, y: tip[1] + fwd * 18, 'text-anchor': anc });
    AH.attr(lBrake, { x: bTip[0] - sx * 10, y: bTip[1] + fwd * 4, 'text-anchor': sx < 0 ? 'start' : 'end' });
    [lSteer, lTotal, lBrake].forEach((l) => { l.style.display = f.total * PXN > 3 && Math.abs(r) >= 1 ? '' : 'none'; });
    lBrake.style.display = V.len(bv) > 3 ? '' : 'none';
    lShort.style.display = k < 1 ? '' : 'none';
    AH.attr(lShort, { x: tip[0] + sx * 6, y: tip[1] + fwd * 38, 'text-anchor': anc });
    [lSteer, lTotal, lBrake, lShort].forEach(keepInside);
    AH.attr(guides, { d: V.len(tot) > 3 ? `M${sTip[0]} ${sTip[1]}L${tip[0]} ${tip[1]}L${bTip[0]} ${bTip[1]}` : '' });
    suction = [side, 0];

    // Werklijn of the steering part, the arm to Lp and the moment it makes.
    const arm = (cp[1] - LP[1]) / S;
    const M = f.steer * arm;                  // Nm; the remmend deel runs (almost) through Lp
    const on = f.steer > 1 && Math.abs(r) >= 1;
    werklijn.style.display = on ? '' : 'none';
    AH.attr(werklijn, { x1: -side * 40, y1: cp[1], x2: cp[0] + sv[0] + side * 10, y2: cp[1] });
    AH.attr(armLine, { x1: 0, y1: LP[1], x2: 0, y2: cp[1] });
    AH.attr(armLbl, { x: -side * 14, y: (LP[1] + cp[1]) / 2 + 40, 'text-anchor': side > 0 ? 'end' : 'start', text: `arm ${AH.fmt(arm, 2)} m` });
    // Rotation: torque = r × F (screen, y down: + = clockwise = bow to starboard).
    const torque = V.cross([cp[0] - LP[0], cp[1] - LP[1]], [side, 0]);
    const turn = Math.sign(torque);
    const span = on ? AH.clamp(30 + M / 12, 30, 170) : 0;
    momArc.show(on);
    if (on) momArc.set(LP, 62, -turn * span / 2, turn * span / 2);
    AH.attr(momLbl, { x: 0, y: LP[1] - 84, text: on ? `moment ${Math.round(M)} Nm` : '' });

    // Water arrow: comes from ahead going forward, from behind when going backwards.
    flowSpeed = v * S * 0.6 * fwd;
    const fx = box[0] + 34;
    if (fwd > 0) flowArrow.set([fx, -40], [fx, 60]); else flowArrow.set([fx, 60], [fx, -40]);
    flowArrow.place(0.5, fwd > 0 ? 1 : -1, 12);
    flowArrow.show(v > 0.05);

    rSteer.set(`${Math.round(f.steer)} N`);
    rBrake.set(`${Math.round(f.brake)} N`);
    rArm.set(`${AH.fmt(arm, 2)} m`);
    rMom.set(`${Math.round(M)} Nm`);

    const bow = turn > 0 ? 'SB' : 'BB';
    if (v < 0.05) say.set('Geen vaart: zonder stroming stuurt het roer niet.', '');
    else if (Math.abs(r) < 1) say.set('Roer recht: het roer stuurt niet en remt bijna niet.', '');
    else if (stalled && Math.abs(r) > 30) say.set('Veel te veel roer: het roer remt bijna net zo hard als het stuurt.', 'bad');
    else if (stalled) say.set('De stroming scheurt af: weinig extra sturen, veel meer remmen.', 'bad');
    else say.set(`De boeg draait naar ${bow}${fwd < 0 ? ' (bij deinzen andersom!)' : ''}.`, 'good');
    eddyG.style.display = stalled ? '' : 'none';
    if (AH.reduceMotion) drawEddies(0.5);
  }

  // Eddies behind the blade on the suction side, washed away with the water.
  const eddies = [];
  for (let i = 0; i < 5; i++) {
    const g = AH.el('g', {}, eddyG);
    AH.el('path', { d: 'M9 0A9 9 0 1 1 0 -9M4.5 0A4.5 4.5 0 1 1 0 -4.5', fill: 'none', stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
    eddies.push(g);
  }
  function drawEddies(t) {
    const fwd = dir.value;
    eddies.forEach((g, i) => {
      const ph = (t * 0.6 + i / eddies.length) % 1;
      const p = V.add(V.add(te, V.mul(suction, 10 + 14 * ph)), [0, fwd * ph * 120]);
      g.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(t * 300 * -suction[0] + i * 70).toFixed(0)}) scale(${(0.7 + ph).toFixed(2)})`);
      g.setAttribute('opacity', (1 - ph).toFixed(2));
    });
  }

  // Shifts a label sideways so it stays inside the drawing.
  function keepInside(t) {
    if (t.style.display === 'none') return;
    let b;
    try { b = t.getBBox(); } catch (e) { return; }
    if (!b.width) return;
    const x = +t.getAttribute('x');
    const lo = box[0] + 6, hi = box[0] + box[2] - 6;
    if (b.x < lo) t.setAttribute('x', x + lo - b.x);
    else if (b.x + b.width > hi) t.setAttribute('x', x - (b.x + b.width - hi));
  }

  function layout() {
    const m = stage.clientWidth && stage.clientWidth < 560 ? 'narrow' : 'wide';
    if (m === mode) return;
    mode = m;
    ({ box, maxF: MAXF } = LAYOUTS[m]);
    s.setAttribute('viewBox', box.join(' '));
    AH.attr(bg, { x: box[0], y: box[1], width: box[2], height: box[3] });
    AH.attr(fade, { x: box[0], y: box[1], width: box[2] });
    update();
  }

  [angle, speed, kind, dir].forEach((c) => c.on(update));
  layout();
  new ResizeObserver(layout).observe(stage);

  let off = 0, t = 0;
  if (!AH.reduceMotion) {
    AH.loop(root, (dt) => {
      off -= flowSpeed * dt;
      flowLines.forEach((l) => l.setAttribute('stroke-dashoffset', off.toFixed(1)));
      t += dt;
      if (stalled) drawEddies(t);
    });
  }
});
