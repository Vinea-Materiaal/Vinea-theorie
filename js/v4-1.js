/* 4.1 Zwaard als vleugel: the zwaard needs speed to carry the dwarskracht; slow = big driftwinkel. */
AH.viz('v4-1', ({ root, stage, controls }) => {
  const { C, V, BOAT } = AH;
  // The boat of the site. What holds it against drift: the zwaard of the Vago (up or down) or
  // the fixed kiel of the Polyvalk. The lesson is about a zwaard or kiel, so with the Topaz
  // (no zwaard) the page shows the Vago.
  const BT = AHM.BOATS[AH.boatFor(['vago', 'polyvalk'])];
  AH.boatNote(root, BT.key, 'de Topaz heeft geen zwaard. Zijn rompen werken net zo, maar een zwaard laat het beter zien.');
  const FOIL = BT.foil.name;                          // zwaard, kiel or scheg
  const LP_Y = { vago: BOAT.zwaardY, polyvalk: -0.1 }[BT.key];
  let S = 44;                        // pixels per metre (boat); the longer Polyvalk is drawn smaller, so its labels fit
  const FLOW = 0.75;                 // drawing speed of the water: pixels per (m/s · px/m), a bit slowed down
  // PXN = pixels per newton, IK = schaal van het ingezoomde zwaard, LIJN en WIND = lengte van de lijnen en de windpijl.
  // Two layouts: wide (zwaard inset beside the boat) and narrow for phones (inset below the boat).
  const LAYOUTS = {
    wide: { box: [-340, -270, 680, 540], O: [-120, 30], IC: [195, -95], IK: 1, PXN: 0.24, LIJN: [150, 170], WIND: [150, 40] },
    narrow: { box: [-208, -262, 414, 470], O: [-76, -10], IC: [92, 86], IK: 0.86, PXN: 0.14, LIJN: [112, 128], WIND: [128, 34] },
  };
  let O, box, IC, IK, PXN, LIJN, WIND, mast, zp, lp, stern, mode = '';
  const s = AH.svg(stage, { viewBox: LAYOUTS.wide.box, label: 'Bovenaanzicht: de boot drijft af onder een driftwinkel, met ingezoomd het zwaard in de stroming' });
  const bg = AH.el('rect', { fill: C.water }, s);
  let key;

  // Water specks moving past the boat, and the wake (kielwater) left behind.
  const specksG = AH.el('g', { opacity: 0.7 }, s);
  const specks = [];
  for (let i = 0; i < 70; i++) {
    specks.push({ x: Math.random(), y: Math.random(), e: AH.el('line', { stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, specksG) });
  }
  const wakeG = AH.el('g', {}, s);
  const wakeWide = AH.el('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': 0.45, 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, wakeG);
  const wakeCore = AH.el('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': 0.9, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, wakeG);
  const wakeLbl = AH.text(s, 0, 0, 'kielwater', { fill: C.muted });

  // Heading (where the bow points) and course through the water.
  const lines = AH.el('g', {}, s);
  const headLine = AH.el('line', { stroke: C.fg, 'stroke-width': 2, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round', opacity: 0.6 }, lines);
  const courseLine = AH.el('line', { stroke: C.fg, 'stroke-width': 2.5, 'stroke-dasharray': '10 7' }, lines);
  const headLbl = AH.text(lines, 0, 0, 'boeg', { fill: C.muted, anchor: 'end' });
  const courseLbl = AH.text(lines, 0, 0, 'koers door het water', { fill: C.fg, anchor: 'start' });
  const driftArc = AH.el('path', { fill: 'none', stroke: C.accent, 'stroke-width': 3 }, lines);
  const driftLbl = AH.text(lines, 0, 0, '', { fill: C.accent, cls: 'lbl big', anchor: 'start' });

  // The boat, close-hauled on bakboord: wind from the front-left, boom to starboard.
  const boatG = AH.el('g', {}, s);
  let boat;
  // Boom to starboard (leeward). Read the sign convention of AH.sailCurve instead of assuming it.
  const STB = AH.sailCurve([0, 0], 10, 1, 0)[12][0] > 0 ? 1 : -1;
  const tekenBoot = () => {
    boatG.textContent = '';
    boat = AH.boatTop(boatG, { s: S, type: BT.key });
    boat.set({ sail: STB * 14, jib: STB * 10, bulge: 0.25, lee: 1 });
  };

  const windDir = V.dir(135);         // air moves down-right: wind from bearing -45 (front-left)
  const aWind = AH.arrow(s, { color: C.werkelijk, width: 6, label: 'wind', side: 1 });

  const forces = AH.el('g', {}, s);
  const aSide = AH.arrow(forces, { color: C.kracht, width: 5, label: 'dwarskracht', side: 1, labelGap: 16 });
  const aLatMissing = AH.arrow(forces, { color: C.kracht, width: 3, dash: '5 5', opacity: 0.6 });
  const aLat = AH.arrow(forces, { color: C.kracht, width: 5 });
  const latLbl = AH.text(forces, 0, 0, 'lateraalkracht', { fill: C.kracht, anchor: 'end' });
  const lpPt = AH.point(forces, { label: 'Lp', color: C.lp, r: 6, dx: 10, dy: 12 });

  /* ---- Inset: the zwaard seen from above, with the water flowing at it ---- */
  const IR = 128, CH = 104;          // inset radius, chord in px
  const guide = AH.el('line', { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, s);
  const inset = AH.el('g', {}, s);
  const clipId = 'v41clip';
  const defs = AH.el('defs', {}, s);
  const clip = AH.el('clipPath', { id: clipId }, defs);
  AH.el('circle', { r: IR }, clip);
  // Dashed guide from the zwaard in the boat to the inset.
  AH.el('circle', { r: IR, fill: C.waterDeep, stroke: C.hullLine, 'stroke-width': 2 }, inset);
  const flowG = AH.el('g', { 'clip-path': `url(#${clipId})` }, inset);
  const eddyG = AH.el('g', { 'clip-path': `url(#${clipId})` }, inset);
  // Symmetric foil (NACA 0012-like), leading edge up because the boat sails up.
  const foilPts = [];
  for (let i = 0; i <= 24; i++) {
    const x = i / 24;
    const t = 0.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
    foilPts.push([t * CH, -CH / 2 + x * CH]);
  }
  const foilD = AH.pathD(foilPts.concat(foilPts.slice(1, -1).reverse().map(([x, y]) => [-x, y])), true);
  const foil = AH.el('path', { d: foilD, fill: C.hullLine, stroke: C.hullLine, 'stroke-width': 1.5 }, inset);
  const aoaArc = AH.el('path', { fill: 'none', stroke: C.accent, 'stroke-width': 3 }, inset);
  const aoaLbl = AH.text(inset, 0, 0, '', { fill: C.accent, anchor: 'start' });
  const aIncoming = AH.arrow(inset, { color: C.fg, width: 3, head: 10 });
  const aLatIn = AH.arrow(inset, { color: C.kracht, width: 5 });
  const latInLbl = AH.text(inset, -16, 22, 'lateraalkracht', { fill: C.kracht, anchor: 'end' });
  const insetTitle = AH.text(inset, 0, IR - 22, `${FOIL} van boven`, { fill: C.fg });
  const upLbl = AH.text(inset, 0, 0, 'zwaard op', { fill: C.fg, cls: 'lbl big' });

  /* ---- Controls ---- */
  const speed = AH.slider(controls, { label: 'Bootsnelheid', min: 0.5, max: 7, step: 0.1, value: 4, fmt: (v) => `${AH.fmt(v, 1)} kn` });
  // Only the zwaard of the Vago goes up and down; a kiel is always there.
  const zw = BT.foil.movable
    ? AH.choice(controls, { label: 'Zwaard', options: [{ value: 1, label: 'neer' }, { value: 0, label: 'op' }], value: 1 })
    : { value: 1, on() { return this; } };
  const sideF = AH.slider(controls, { label: 'Dwarskracht van het zeil', min: 100, max: 700, step: 10, value: 400, fmt: (v) => `${v} N` });
  const out = AH.readouts(controls);
  const rDrift = out.add('Driftwinkel', C.accent);
  const rSide = out.add('Verlijeren per 100 m');
  const rLat = out.add('Lateraalkracht', C.kracht);
  const say = AH.verdict(controls);
  AH.legend(controls, [[C.kracht, 'krachten'], [C.fg, 'koers door het water'], [C.accent, 'driftwinkel = aanvalshoek']]);

  /* ---- Physics state ---- */
  let lee = 0, vms = 0, stalled = false, waterVel = [0, 0];

  // Arc path between two bearings around c (no arrow head).
  const arcD = (c, r, a0, a1) => {
    const p0 = V.add(c, V.mul(V.dir(a0), r)), p1 = V.add(c, V.mul(V.dir(a1), r));
    return `M${p0[0]} ${p0[1]}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${p1[0]} ${p1[1]}`;
  };

  /*
   * Streamlines around the zwaard: potential flow around a thin plate (Joukowski map), with the
   * circulation from the Kutta condition while the flow stays attached. Worked out in a frame with
   * u along the chord (towards the trailing edge, = screen y) and w across (= screen x).
   */
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const csqrt = (a) => { const r = Math.hypot(a[0], a[1]); const re = Math.sqrt((r + a[0]) / 2); const im = Math.sign(a[1] || 1) * Math.sqrt(Math.max(0, (r - a[0]) / 2)); return [re, im]; };
  const cc = CH / 4;                                 // plate from -2c to 2c

  function plateFlow(p, beta, gamma) {
    const z = [p[1], p[0]];
    const q = csqrt([z[0] * z[0] - z[1] * z[1] - 4 * cc * cc, 2 * z[0] * z[1]]);
    let zeta = [(z[0] + q[0]) / 2, (z[1] + q[1]) / 2];
    if (Math.hypot(zeta[0], zeta[1]) < cc) zeta = [(z[0] - q[0]) / 2, (z[1] - q[1]) / 2];
    const eb = [Math.cos(beta), Math.sin(beta)], emb = [eb[0], -eb[1]];
    const z2 = cm(zeta, zeta);
    // dw/dzeta = U(e^{-ib} - c² e^{ib}/zeta²) + iΓ/(2π zeta)
    let dw = [emb[0], emb[1]];
    const t = cdiv([eb[0] * cc * cc, eb[1] * cc * cc], z2);
    dw = [dw[0] - t[0], dw[1] - t[1]];
    const g = cdiv([0, gamma / (2 * Math.PI)], zeta);
    dw = [dw[0] + g[0], dw[1] + g[1]];
    const dz = [1 - cdiv([cc * cc, 0], z2)[0], -cdiv([cc * cc, 0], z2)[1]];
    const w = cdiv(dw, dz);                          // = u - i w-velocity
    return [-w[1], w[0]];                            // back to screen: x = w, y = u
  }

  function buildStreams() {
    flowG.textContent = '';
    const a = Math.min(lee, 90);
    const U = V.dir(180 + a);                        // water moves down and to the left (relative to the boat)
    const beta = -a * AH.RAD;
    // Kutta circulation while attached; much less when the flow has separated; no plate when the zwaard is up.
    const k = stalled ? 0.25 : 1;
    const gamma = 4 * Math.PI * cc * Math.sin(beta) * k;
    const nrm = V.perp(U);
    for (let i = -7; i <= 7; i++) {
      let p = V.add(V.mul(U, -IR - 20), V.mul(nrm, i * 17 + 4));
      const list = [p];
      for (let n = 0; n < 220; n++) {
        let f = zw.value ? plateFlow(p, beta, gamma) : U;
        if (!isFinite(f[0]) || V.len(f) < 1e-3) break;
        f = V.norm(f);
        const mid = V.add(p, V.mul(f, 1.5));
        let f2 = zw.value ? plateFlow(mid, beta, gamma) : U;
        f2 = isFinite(f2[0]) && V.len(f2) > 1e-3 ? V.norm(f2) : f;
        p = V.add(p, V.mul(f2, 3));
        list.push(p);
        if (V.len(p) > IR + 30 && n > 40) break;
      }
      AH.el('path', { d: AH.pathD(list), fill: 'none', stroke: '#fff', 'stroke-width': 2.2, 'stroke-dasharray': '8 10', 'stroke-linecap': 'round', opacity: 0.85 }, flowG);
    }
  }

  // Eddies on the suction side (windward, left) behind the foil when it stalls.
  const eddies = [];
  for (let i = 0; i < 4; i++) {
    const g = AH.el('g', {}, eddyG);
    AH.el('path', { d: 'M10 0A10 10 0 1 1 0 -10M5 0A5 5 0 1 1 0 -5', fill: 'none', stroke: '#fff', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
    eddies.push({ g, ph: i / 4 });
  }

  function update() {
    const kn = speed.value;
    vms = kn * AHM.KN;
    const z = zw.value;
    const F = sideF.value;
    lee = AHM.leewayFor(F, vms, z, BT);
    // leewayFor goes past 14° only when the zwaard cannot carry the force: it stalls, the boat slides.
    stalled = lee > 14.05;
    const latF = stalled ? AHM.lateral(vms, 14, z, BT).side : F;

    // Water moves past the boat opposite to the boat's course.
    waterVel = V.mul(V.dir(180 + lee), vms * S * FLOW);

    // Heading and course lines from the bow area.
    const c0 = V.add(O, [0, boat.bow * S]);
    const hEnd = V.add(c0, [0, -LIJN[0]]);
    AH.attr(headLine, { x1: c0[0], y1: c0[1], x2: hEnd[0], y2: hEnd[1] });
    AH.attr(headLbl, { x: hEnd[0] - 8, y: hEnd[1] + 10 });
    const cEnd = V.add(c0, V.mul(V.dir(lee), LIJN[1]));
    AH.attr(courseLine, { x1: c0[0], y1: c0[1], x2: cEnd[0], y2: cEnd[1] });
    courseLbl.textContent = mode === 'narrow' ? 'koers' : 'koers door het water';
    if (lee < 40) AH.attr(courseLbl, { x: cEnd[0] + 8, y: cEnd[1] - 4, 'text-anchor': 'start', transform: null });
    else {
      // Below the line, near its end, so it stays clear of the zwaard inset.
      // Written along the line, just below it.
      const m = V.add(V.lerp(c0, cEnd, 0.6), V.mul(V.perp(V.dir(lee)), 14));
      AH.attr(courseLbl, { x: m[0], y: m[1], 'text-anchor': 'middle', transform: `rotate(${(lee - 90).toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)})` });
    }
    const rArc = 90;
    AH.attr(driftArc, { d: lee > 0.3 ? arcD(c0, rArc, 0, lee) : '' });
    const dl = V.add(c0, V.mul(V.dir(lee / 2), rArc + 10));
    if (lee > 35) AH.attr(driftLbl, { x: c0[0] + 8, y: c0[1] - rArc - 16, text: `driftwinkel ${Math.round(lee)}°` });
    else AH.attr(driftLbl, { x: dl[0] + 2, y: dl[1] - 2, text: `driftwinkel ${Math.round(lee)}°` });

    // Forces: dwarskracht at the sail, lateraalkracht at the zwaard (or the hull when it is up).
    const latAt = z ? lp : O;
    lpPt.set(latAt);
    aSide.set(zp, V.add(zp, [F * PXN, 0]));
    aLat.set(latAt, V.add(latAt, [-latF * PXN, 0]));
    AH.attr(latLbl, { x: Math.min(latAt[0] - latF * PXN * 0.35, latAt[0] - 24), y: latAt[1] + 20 });
    aLatMissing.show(stalled);
    if (stalled) aLatMissing.set(V.add(latAt, [-latF * PXN, 0]), V.add(latAt, [-F * PXN, 0]));

    // Inset.
    const a = Math.min(lee, 90);
    buildStreams();
    foil.style.opacity = z ? 1 : 0.15;
    upLbl.style.display = z ? 'none' : '';
    AH.attr(upLbl, { x: 0, y: 6 });
    const le = [0, -CH / 2];
    const inDir = V.dir(180 + a);
    aIncoming.set(V.sub(le, V.mul(inDir, 58)), V.sub(le, V.mul(inDir, 10)));
    AH.attr(aoaArc, { d: a > 0.3 ? arcD(le, 50, 0, a) : '' });
    AH.attr(aoaLbl, { x: -12, y: le[1] - 30, 'text-anchor': 'end', text: `aanvalshoek ${Math.round(a)}°` });
    
    const kIn = 0.15;
    aLatIn.show(z === 1);
    latInLbl.style.display = z ? '' : 'none';
    if (z) aLatIn.set([0, 0], [-Math.max(10, latF * kIn), 0]);
    eddyG.style.display = stalled && z ? '' : 'none';

    // Wake label sits along the trail behind the stern.
    const wl = V.add(stern, V.mul(V.dir(180 + lee), mode === 'narrow' ? 74 : 120));
    if (mode === 'narrow') AH.attr(wakeLbl, { x: wl[0] - (lee > 45 ? 0 : 45), y: wl[1] + (lee > 45 ? 26 : 0) });
    else AH.attr(wakeLbl, { x: wl[0] + (lee > 45 ? 0 : 50), y: wl[1] + (lee > 45 ? 26 : 0) });

    if (mode === 'narrow') aWind.place(0.35, -1);
    AH.uiteen([driftLbl, lee < 40 ? courseLbl : null, headLbl, aSide.el.querySelector('text'), latLbl, wakeLbl], box,
      [[box[0], box[1] + box[3] - 40, 118, 40], [latAt[0] + 6, latAt[1] + 2, 28, 22]]);

    // Readouts and verdict.
    rDrift.set(`${Math.round(lee)}°`);
    rSide.set(lee > 79 ? '> 500 m' : `${Math.round(100 * Math.tan(lee * AH.RAD))} m`);
    rLat.set(stalled ? `${Math.round(latF)} N (te weinig)` : `${Math.round(latF)} N`);
    const holder = `${FOIL === 'zwaard' ? 'het' : 'de'} ${FOIL}`;
    if (stalled) say.set(!z ? 'Zonder zwaard houdt alleen de romp de boot tegen: hij glijdt weg.' : `${FOIL === 'zwaard' ? 'Het' : 'De'} ${FOIL} overtrekt: de boot glijdt weg.`, 'bad');
    else if (lee > 8) say.set('Grote driftwinkel: je verlijert veel.', 'bad');
    else if (lee > 4) say.set('Je verlijert een beetje.', '');
    else say.set(`Kleine driftwinkel: ${holder} houdt de boot goed.`, 'good');
    if (!running) drawStatic();
  }

  /* ---- Animation: water and wake move past the boat ---- */
  let wake = [];                                  // points in the boat-fixed frame
  let emit = 0, dash = 0, eddyT = 0;
  const running = !AH.reduceMotion;

  function drawWake() {
    const list = [stern].concat(wake.map((w) => w.p).reverse());
    const d = list.length > 1 ? AH.pathD(list) : '';
    AH.attr(wakeWide, { d });
    AH.attr(wakeCore, { d });
  }

  function drawStatic() {
    const end = V.add(stern, V.mul(V.dir(180 + lee), 420));
    wake = [{ p: end, age: 0 }];
    drawWake();
    for (const sp of specks) {
      const u = V.norm(waterVel);
      AH.attr(sp.e, { x1: sp.x, y1: sp.y, x2: sp.x - u[0] * 8, y2: sp.y - u[1] * 8 });
    }
  }

  function step(dt) {
    // Specks drift with the water.
    const u = V.norm(waterVel);
    for (const sp of specks) {
      sp.x += waterVel[0] * dt; sp.y += waterVel[1] * dt;
      if (sp.x < box[0]) sp.x += box[2]; if (sp.x > box[0] + box[2]) sp.x -= box[2];
      if (sp.y < box[1]) sp.y += box[3]; if (sp.y > box[1] + box[3]) sp.y -= box[3];
      AH.attr(sp.e, { x1: sp.x, y1: sp.y, x2: sp.x - u[0] * 8, y2: sp.y - u[1] * 8 });
    }
    // Wake: drop a point at the stern now and then; every point moves with the water.
    for (const w of wake) { w.p = V.add(w.p, V.mul(waterVel, dt)); w.age += dt; }
    emit += dt;
    if (emit > 0.06) { emit = 0; wake.push({ p: stern.slice(), age: 0 }); }
    wake = wake.filter((w) => w.p[0] > box[0] - 20 && w.p[1] < box[1] + box[3] + 20 && w.p[1] > box[1] - 20 && w.age < 12);
    drawWake();
    // Dashes in the inset flow and the eddies.
    dash -= dt * (20 + vms * 18);
    flowG.querySelectorAll('path').forEach((p) => p.setAttribute('stroke-dashoffset', dash.toFixed(1)));
    eddyT += dt;
    const a = Math.min(lee, 90) * AH.RAD;
    eddies.forEach((e, i) => {
      const ph = (eddyT * 0.35 + e.ph) % 1;
      // Eddies form on the windward side near the trailing edge and wash away with the water.
      const base = [-14 - 6 * Math.sin(a), CH / 2 - 30];
      const pos = V.add(base, V.mul(V.dir(180 + Math.min(lee, 90)), ph * 110));
      e.g.setAttribute('transform', `translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)}) rotate(${(-eddyT * 260 + i * 90).toFixed(0)}) scale(${(0.7 + ph * 0.8).toFixed(2)})`);
      e.g.setAttribute('opacity', (1 - ph).toFixed(2));
    });
  }

  function layout() {
    const m = stage.clientWidth && stage.clientWidth < 560 ? 'narrow' : 'wide';
    if (m === mode) return;
    mode = m;
    ({ box, O, IC, IK, PXN, LIJN, WIND } = LAYOUTS[m]);
    // A longer boat (Polyvalk) sits a little higher, so its wake stays in the picture.
    S = BT.key !== 'polyvalk' ? 44 : m === 'narrow' ? 32 : 35;
    tekenBoot();
    if (m === 'wide') O = V.add(O, [0, -Math.max(0, boat.stern - BOAT.length / 2) * S * 0.7]);
    s.setAttribute('viewBox', box.join(' '));
    AH.attr(key, { transform: `translate(${box[0] + 18} ${box[1] + box[3] - 22})` });
    AH.attr(bg, { x: box[0], y: box[1], width: box[2], height: box[3] });
    for (const sp of specks) { sp.x = box[0] + Math.random() * box[2]; sp.y = box[1] + Math.random() * box[3]; }
    boat.pose(O, 0);
    mast = V.add(O, [0, BOAT.mastY * S]);
    zp = V.add(O, [0, -0.75 * S]);
    lp = V.add(O, [0, LP_Y * S]);
    stern = V.add(O, [0, boat.stern * S - 4]);
    aWind.set(V.sub(mast, V.mul(windDir, WIND[0])), V.sub(mast, V.mul(windDir, WIND[1])));
    inset.setAttribute('transform', `translate(${IC[0]} ${IC[1]}) scale(${IK})`);
    const gEnd = V.add(IC, V.mul(V.norm(V.sub(lp, IC)), IR * IK));
    AH.attr(guide, { x1: lp[0] + 6, y1: lp[1] + 4, x2: gEnd[0], y2: gEnd[1] });
    wake = [];
    update();
    if (running) for (let i = 0; i < 120; i++) step(0.05);
  }

  [speed, zw, sideF].forEach((c) => c.on(update));
  key = AH.flowKey(s, 0, 0, { water: true });   // on top; layout() puts it in the corner
  layout();
  new ResizeObserver(layout).observe(stage);
  if (running) {
    AH.loop(root, step);
  } else {
    eddies.forEach((e, i) => e.g.setAttribute('transform', `translate(${-20} ${CH / 2 - 10 + i * 24})`));
  }
});
