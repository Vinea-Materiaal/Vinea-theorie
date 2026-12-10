/* 8.1 Golven en rompsnelheid: the boat makes its own waves; at rompsnelheid the bow wave is as long as the boat. */
AH.viz('v8-1', ({ root, stage, controls }) => {
  const { C } = AH;
  const W = 600, H = 470;
  const WL = 118;                 // screen y of the undisturbed water surface
  const BOW_X = 430;              // screen x of the bow at the waterline
  const KN = AHM.KN;
  const VMAX = 16;                // knots on the slider and the chart

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Zijaanzicht van een boot met zijn eigen golven, en een grafiek van de weerstand tegen de snelheid' });
  AH.el('rect', { x: 0, y: 0, width: W, height: 262, class: 'sky' }, s);
  const clipId = 'v81-scene';
  const cp = AH.el('clipPath', { id: clipId }, s);
  AH.el('rect', { x: 0, y: 0, width: W, height: 262, rx: 12 }, cp);
  const scene = AH.el('g', { 'clip-path': `url(#${clipId})` }, s);

  const grad = AH.el('linearGradient', { id: 'v81-water', x1: 0, y1: 0, x2: 0, y2: 1 }, AH.el('defs', {}, s));
  AH.el('stop', { offset: 0.35, 'stop-color': C.water }, grad);
  AH.el('stop', { offset: 1, 'stop-color': C.waterDeep }, grad);
  const water = AH.el('path', { fill: 'url(#v81-water)' }, scene);
  const wakeG = AH.el('g', {}, scene);
  const boatG = AH.el('g', {}, scene);
  const keel = AH.el('path', { fill: C.hullLine }, boatG);     // only for the kielboot
  const boatInner = AH.el('g', {}, boatG);
  let boat = null;
  // Water in front of the hull, so the part under water looks wet.
  const waterFront = AH.el('path', { fill: C.water, opacity: 0.4 }, scene);
  const streakG = AH.el('g', { stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.7 }, scene);
  const surface = AH.el('path', { fill: 'none', stroke: '#5aa9d6', 'stroke-width': 2 }, scene);
  const spray = AH.el('g', { fill: '#fff', stroke: '#5aa9d6', 'stroke-width': 1 }, scene);

  // Dimension lines.
  const dimG = AH.el('g', {}, scene);
  function dimLine(color) {
    const g = AH.el('g', {}, dimG);
    const line = AH.el('line', { stroke: color, 'stroke-width': 2 }, g);
    const t1 = AH.el('line', { stroke: color, 'stroke-width': 2 }, g);
    const t2 = AH.el('line', { stroke: color, 'stroke-width': 2 }, g);
    const h1 = AH.el('polygon', { fill: color }, g);
    const h2 = AH.el('polygon', { fill: color }, g);
    const txt = AH.text(g, 0, 0, '', { fill: color });
    return {
      set(x1, x2, y, label, tickUp = true) {
        const a = Math.min(x1, x2), b = Math.max(x1, x2);
        AH.attr(line, { x1: a + 2, x2: b - 2, y1: y, y2: y });
        const d = tickUp ? -1 : 1;
        AH.attr(t1, { x1: a, x2: a, y1: y - 9, y2: y + 9 });
        AH.attr(t2, { x1: b, x2: b, y1: y - 9, y2: y + 9 });
        AH.attr(h1, { points: AH.pts([[a, y], [a + 9, y - 4], [a + 9, y + 4]]) });
        AH.attr(h2, { points: AH.pts([[b, y], [b - 9, y - 4], [b - 9, y + 4]]) });
        const mid = AH.clamp((Math.max(a, 4) + Math.min(b, W - 4)) / 2, 70, W - 70);
        AH.attr(txt, { x: mid, y: y + d * 13 });
        txt.textContent = label;
        return this;
      },
      show(on) { g.style.display = on ? '' : 'none'; },
    };
  }
  const dimL = dimLine(C.fg);
  const dimLambda = dimLine(C.accent);
  const crestLbl = AH.text(scene, 0, 0, 'boeggolf', { fill: C.drijf });
  const sternLbl = AH.text(scene, 0, 0, 'hekgolf', { fill: C.drijf });
  const humpLbl = AH.text(scene, 0, 0, '', { fill: C.kracht, cls: 'lbl' });

  // Chart of the resistance.
  const CH = { x: 64, y: 300, w: 510, h: 128 };
  const chart = AH.chart(s, { ...CH, xr: [0, VMAX], yr: [0, 1], xticks: [0, 2, 4, 6, 8, 10, 12, 14, 16], xlabel: 'bootsnelheid (kn)', ylabel: 'weerstand (N)' });
  const plotG = chart.el.lastChild;
  const ccp = AH.el('clipPath', { id: 'v81-chart' }, s);
  AH.el('rect', { x: 0, y: -2, width: CH.w, height: CH.h + 2 }, ccp);
  AH.attr(plotG, { 'clip-path': 'url(#v81-chart)' });
  const yTickG = AH.el('g', {}, chart.el);
  const areaF = AH.el('path', { fill: C.krachtLicht, opacity: 0.45 }, plotG);
  const areaW = AH.el('path', { fill: C.kracht, opacity: 0.28 }, plotG);
  const hullLine = AH.el('line', { stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '5 4', y1: 0, y2: CH.h }, chart.el);
  const hullTxt = AH.text(chart.el, 0, 12, '', { fill: C.accent, cls: 'lbl small', anchor: 'start' });
  const lineF = chart.line(C.krachtLicht, { width: 2 });
  const lineT = chart.line(C.kracht, { width: 3 });
  const nowLine = AH.el('line', { stroke: C.fg, 'stroke-width': 1.5, 'stroke-opacity': 0.5, y1: 0, y2: CH.h }, plotG);
  const dot = AH.el('circle', { r: 6, fill: C.kracht, stroke: '#fff', 'stroke-width': 2 }, chart.el);
  const wallTxt = AH.text(chart.el, 0, 0, 'muur!', { fill: C.kracht, cls: 'lbl' });

  // Controls.
  const speed = AH.slider(controls, { label: 'Bootsnelheid', min: 0, max: VMAX, step: 0.1, value: 4.5, fmt: (v) => `${AH.fmt(v, 1)} kn` });
  // Starts with the boat of the site: the Vago a light dinghy that planes, the Polyvalk a
  // kielboot that does not, the Topaz a cat with two slender hulls.
  const BT = AHM.BOATS[AH.boatKey];
  const lwl = AH.slider(controls, { label: 'Lengte waterlijn', min: 3, max: 12, step: 0.1, value: BT.lwl, fmt: (v) => `${AH.fmt(v, 1)} m` });
  const type = AH.choice(controls, { label: 'Boot', options: [{ value: 'jol', label: 'lichte jol (Vago)' }, { value: 'kiel', label: 'kielboot (Polyvalk)' }, { value: 'cat', label: 'catamaran (Topaz)' }], value: { zwaardboot: 'jol', kielboot: 'kiel', catamaran: 'cat' }[BT.kind] });
  const out = AH.readouts(controls);
  const rHull = out.add('Rompsnelheid', C.accent);
  const rLambda = out.add('Golflengte λ', C.accent);
  const rRes = out.add('Weerstand', C.kracht);
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[C.krachtLicht, 'wrijving'], [C.kracht, 'golfweerstand'], [C.accent, 'rompsnelheid']]);

  /*
   * Boat properties for this waterline, scaled from the three boats: a light dinghy (Vago,
   * 280 kg at 3.9 m), a kielboot (Polyvalk, 650 kg at 5.6 m) that cannot plane, or a cat
   * (Topaz, 290 kg at 4.5 m) whose slender hulls make only a small bow wave.
   */
  function props() {
    const L = lwl.value, t = type.value;
    if (t === 'kiel') return { lwl: L, mass: 650 * Math.pow(L / 5.6, 3), wetted: 6.4 * Math.pow(L / 5.6, 2), planing: false };
    if (t === 'cat') return { lwl: L, mass: 290 * Math.pow(L / 4.5, 3), wetted: 3.6 * Math.pow(L / 4.5, 2), planing: true, slender: true };
    return { lwl: L, mass: 280 * Math.pow(L / 3.9, 3), wetted: 4.2 * Math.pow(L / 3.9, 2), planing: true };
  }

  /*
   * Wave profile made by the boat, in metres. x = 0 at the bow, negative aft; returns the
   * height of the water (up positive). The first crest lies a little behind the bow; behind
   * it a train of waves with wavelength λ = 2πv²/g. The pattern travels with the boat.
   */
  function waveProfile(v, L, planeFactor) {
    const lam = Math.max(0.05, AHM.waveLength(v));
    const k = 2 * Math.PI / lam;
    const fn = v / Math.sqrt(AHM.G * L);
    // Height grows fast with speed; capped so a displacement boat stays drawable.
    const A = 0.035 * L * Math.min(Math.pow(fn / 0.4, 3), 2.4) * (1 - 0.75 * planeFactor);
    const xc = -0.1 * L;                     // first crest a bit behind the bow
    const w = 0.1 * L + 0.18 * lam;          // how steeply the water rises in front of the bow
    const eta = (x) => {
      if (x > xc) return A * Math.exp(-Math.pow((x - xc) / w, 2));
      return A * Math.cos(k * (x - xc)) * Math.exp((x - xc) / (4 * lam + L));
    };
    return { lam, A, xc, eta, fn };
  }

  // Least-squares line through the water surface along the hull: heave (middle) and slope.
  function fitHull(eta, L) {
    let sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0;
    for (let i = 0; i <= 24; i++) {
      const x = -L * i / 24;
      const y = eta(x);
      sx += x; sy += y; sxx += x * x; sxy += x * y; n++;
    }
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    const mid = sy / n + slope * (-L / 2 - sx / n);
    return { slope, mid };
  }

  // Streaks in the water (they move past the fixed boat).
  const streaks = [];
  for (let i = 0; i < 26; i++) {
    streaks.push({ x: Math.random() * W, d: 10 + Math.random() * 120, e: AH.el('line', {}, streakG) });
  }

  let state = null;
  let lastKey = '';

  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
    return 10 * p;
  }

  function rebuildBoat(ppmBoat, kiel, cat) {
    boatInner.textContent = '';
    boat = AH.boatSide(boatInner, { s: ppmBoat, sails: false });
    boat.set({ zwaard: kiel || cat ? 0 : 1 });
    keel.style.display = kiel ? '' : 'none';
    // Fin keel with a bulb, in the same style.
    const k = (p) => [p[0] * ppmBoat, p[1] * ppmBoat];
    AH.attr(keel, { d: AH.pathD([[0.5, 0.1], [-0.4, 0.1], [-0.55, 1.05], [-0.95, 1.1], [-0.95, 1.28], [0.35, 1.28], [0.4, 1.12], [0.05, 1.05]].map(k), true) });
  }

  function updateChart(p) {
    const ys = [];
    let maxT = 0;
    for (let kn = 0; kn <= VMAX + 1e-9; kn += 0.1) {
      const r = AHM.hullResistance(kn * KN, p);
      ys.push([kn, r.friction, r.total]);
    }
    // Same scale for both boat types, from the planing dinghy of this length.
    const ref = { ...p, mass: 280 * Math.pow(p.lwl / 3.9, 3), wetted: 4.2 * Math.pow(p.lwl / 3.9, 2), planing: true, slender: false };
    for (let kn = 0; kn <= VMAX; kn += 0.5) maxT = Math.max(maxT, AHM.hullResistance(kn * KN, ref).total, AHM.hullResistance(kn * KN, p).friction);
    const yMax = niceMax(maxT * 1.15);
    const X = chart.X, Y = (v) => CH.h - (v / yMax) * CH.h;
    const cap = (v) => Math.min(v, yMax * 1.5);
    AH.attr(lineF.el, { d: AH.pathD(ys.map((q) => [X(q[0]), Y(cap(q[1]))])) });
    AH.attr(lineT.el, { d: AH.pathD(ys.map((q) => [X(q[0]), Y(cap(q[2]))])) });
    const base = ys.map((q) => [X(q[0]), Y(0)]).reverse();
    AH.attr(areaF, { d: AH.pathD(ys.map((q) => [X(q[0]), Y(cap(q[1]))]).concat(base), true) });
    AH.attr(areaW, { d: AH.pathD(ys.map((q) => [X(q[0]), Y(cap(q[2]))]).concat(ys.map((q) => [X(q[0]), Y(cap(q[1]))]).reverse()), true) });
    yTickG.textContent = '';
    for (const t of [yMax / 2, yMax]) {
      AH.el('line', { x1: 0, x2: CH.w, y1: Y(t), y2: Y(t), stroke: C.muted, 'stroke-opacity': 0.15 }, yTickG);
      AH.text(yTickG, -6, Y(t), String(Math.round(t)), { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    }
    AH.text(yTickG, -6, Y(0), '0', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    const hs = AHM.hullSpeed(p.lwl) / KN;
    AH.attr(hullLine, { x1: X(hs), x2: X(hs) });
    AH.attr(hullTxt, { x: X(hs) + 5 });
    hullTxt.textContent = `rompsnelheid ${AH.fmt(hs, 1)} kn`;
    // Where the displacement curve leaves the chart: the wall.
    const exit = ys.find((q) => q[2] > yMax);
    wallTxt.style.display = exit && !p.planing ? '' : 'none';
    if (exit) AH.attr(wallTxt, { x: Math.min(X(exit[0]) + 34, CH.w - 24), y: CH.h * 0.5 });
    return yMax;
  }

  let yMax = 1;

  function update() {
    const p = props();
    const L = p.lwl;
    const v = speed.value * KN;
    const kiel = !p.planing;
    const boatPx = 200 * Math.pow(L / 3, 0.35);       // a longer boat is drawn longer
    const ppm = boatPx / L;                             // pixels per metre in the scene
    const ppmBoat = boatPx / 4.26;                      // AH.boatSide is 4.26 m at the waterline
    const key = `${L}|${type.value}`;
    if (key !== lastKey) { rebuildBoat(ppmBoat, kiel, !!p.slender); yMax = updateChart(p); lastKey = key; }

    const fn = v / Math.sqrt(AHM.G * L);
    // Planing: above the hump the light hull lifts onto the water.
    const plane = p.planing && !p.slender ? AH.clamp((fn - 0.45) / 0.3, 0, 1) : 0;
    const pf = plane * plane * (3 - 2 * plane);
    const wave = waveProfile(v, L, p.slender ? 0.6 : pf);   // slender hulls: a smaller bow wave
    const fit = fitHull(wave.eta, L);
    // Attitude: follow the water surface along the hull; when planing lift out and trim ~3° bow up.
    const trimWave = Math.atan(fit.slope) / AH.RAD;     // + = bow up
    const trim = AH.lerp(trimWave, 3, pf);
    const heave = AH.lerp(fit.mid, 0.12 + 0.06 * L / 4.3, pf);

    const sx = (x) => BOW_X + x * ppm;
    const sy = (h) => WL - h * ppm;
    // Water surface.
    const surf = [];
    for (let px = -4; px <= W + 4; px += 3) surf.push([px, sy(wave.eta((px - BOW_X) / ppm))]);
    AH.attr(water, { d: AH.pathD(surf.concat([[W + 4, 270], [-4, 270]]), true) });
    AH.attr(surface, { d: AH.pathD(surf) });

    // Boat pose: hull middle at x = -L/2.
    const mid = [sx(-L / 2), sy(heave)];
    AH.attr(boatG, { transform: `translate(${mid[0].toFixed(2)} ${mid[1].toFixed(2)}) rotate(${(-trim).toFixed(2)}) translate(${(0.17 * ppmBoat).toFixed(2)} 0)` });

    // Water over the underwater part of the hull (only near the hull, so it reads as "wet").
    AH.attr(waterFront, { d: AH.pathD(surf.concat([[W + 4, 270], [-4, 270]]), true) });

    // Planing: flat wake and spray at the transom.
    wakeG.textContent = '';
    spray.textContent = '';
    if (pf > 0.05) {
      const ty = sy(wave.eta(-L)) + 2;
      AH.el('path', { d: `M${sx(-L)} ${ty}L${-10} ${ty + 6}L${-10} ${ty - 2}Z`, fill: '#fff', opacity: 0.7 * pf }, wakeG);
      for (let i = 0; i < 7; i++) {
        AH.el('circle', { cx: sx(-L) - 6 - i * 9, cy: ty - 4 - Math.sin(i * 1.7) * 5, r: 3 + (i % 3), opacity: pf * (1 - i / 8) }, spray);
      }
    }

    // λ and the waterline length.
    const xCrest1 = sx(wave.xc), xCrest2 = sx(wave.xc - wave.lam);
    const crestY = sy(wave.A) - 34;
    const showLam = v > 0.6 && wave.A * ppm > 1.2 && pf < 0.9;
    dimLambda.show(showLam);
    if (showLam) dimLambda.set(xCrest2, xCrest1, AH.clamp(crestY, 62, WL - 56), `golflengte λ = ${AH.fmt(wave.lam, 1)} m`);
    const keelDepth = (kiel ? 1.32 : 1.25) * ppmBoat;
    dimL.set(sx(-L), sx(0), Math.min(WL + keelDepth + 22, 245), `waterlijn ${AH.fmt(L, 1)} m`, false);
    crestLbl.style.display = showLam && wave.A * ppm > 4 ? '' : 'none';
    AH.attr(crestLbl, { x: Math.min(sx(0) + 46, W - 40), y: sy(wave.eta(0.4)) - 16 });
    // The second crest is the stern wave when it lies near the stern.
    const x2 = wave.xc - wave.lam;
    sternLbl.style.display = showLam && wave.A * ppm > 4 && x2 > -1.6 * L && x2 < -0.85 * L && sx(x2) > 30 ? '' : 'none';
    AH.attr(sternLbl, { x: Math.min(sx(x2), sx(-L) - 14) - 34, y: sy(wave.eta(x2)) - 14 });

    // Chart marker.
    const r = AHM.hullResistance(v, p);
    const ry = Math.min(r.total, yMax * 1.04);
    AH.attr(dot, { cx: chart.X(speed.value), cy: CH.h - (ry / yMax) * CH.h, fill: r.total > yMax ? C.fg : C.kracht });
    AH.attr(nowLine, { x1: chart.X(speed.value), x2: chart.X(speed.value) });

    const hs = AHM.hullSpeed(L) / KN;
    rHull.set(`${AH.fmt(hs, 1)} kn`);
    rLambda.set(v < 0.3 ? '–' : `${AH.fmt(wave.lam, 1)} m (${AH.fmt(wave.lam / L, 1)}× de boot)`);
    rRes.set(r.total > 99999 ? 'enorm' : `${Math.round(r.total)} N`);

    const ratio = speed.value / hs;
    humpLbl.style.display = 'none';
    if (speed.value < 0.3) verdict.set('De boot ligt stil: geen golven, geen weerstand.', '');
    else if (ratio < 0.75) verdict.set('Korte golfjes langs de romp. De wrijving remt het meest.', 'good');
    else if (ratio < 0.95) verdict.set('De golf wordt langer. De golfweerstand groeit snel.', '');
    else if (ratio < 1.1) verdict.set('Rompsnelheid: de golf is even lang als de boot. De boot zit tussen boeggolf en hekgolf.', '');
    else if (p.slender) verdict.set('Slanke rompen maken maar een kleine boeggolf. De catamaran gaat zonder muur door de rompsnelheid heen.', 'good');
    else if (!p.planing) verdict.set('Sneller kan niet: de boot moet tegen zijn eigen boeggolf op. De weerstand is een muur.', 'bad');
    else if (pf < 0.6) verdict.set('De boot klimt tegen zijn boeggolf op: de spiegel zakt, de boeg wijst omhoog.', 'bad');
    else verdict.set('Planeren: de boot ligt op het water. De golfweerstand groeit bijna niet meer.', 'good');
    if (!p.planing && ratio > 1.1) {
      humpLbl.style.display = '';
      humpLbl.textContent = 'tegen de eigen boeggolf op';
      AH.attr(humpLbl, { x: AH.clamp(sx(-L / 2), 120, W - 120), y: 24 });
    } else if (p.planing && !p.slender && ratio > 1.05 && pf < 0.6) {
      humpLbl.style.display = '';
      humpLbl.textContent = 'tegen de eigen boeggolf op';
      AH.attr(humpLbl, { x: AH.clamp(sx(-L / 2), 120, W - 120), y: 24 });
    }

    state = { v, ppm, wave, sy, sx };
  }

  function moveStreaks(dt) {
    if (!state) return;
    const { v, ppm, wave, sy } = state;
    for (const it of streaks) {
      it.x -= v * ppm * dt;
      if (it.x < -20) it.x += W + 40;
      const len = AH.clamp(4 + v * 2.2, 4, 26);
      const y = sy(wave.eta((it.x - BOW_X) / ppm)) + it.d;
      AH.attr(it.e, { x1: it.x, y1: y, x2: it.x + len, y2: y });
    }
  }

  [speed, lwl, type].forEach((c) => c.on(() => { update(); moveStreaks(0); }));
  update();
  moveStreaks(0);
  if (!AH.reduceMotion) AH.loop(root, (dt) => moveStreaks(dt));
});
