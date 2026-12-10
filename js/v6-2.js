/* 6.2 Stabiliteitslab: four hull types, heel 0–90°, drukkingspunt from the shape under water, GZ curve. */
AH.viz('v6-2', ({ root, stage, controls, body }) => {
  const { C, V } = AH;
  const RAD = Math.PI / 180;
  const { rotPt, polyArea, polyCentroid, clipBelow } = AHM;

  /* ---------- Hull shapes (boat frame: metres, y down, origin = design waterline centre) ---------- */

  // Round-bilged section from deck edge to deck edge. p < 1 gives a fuller bilge.
  function roundSection(B, F, D, p = 1.6, cx = 0) {
    const out = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, a = t * Math.PI / 2;
      out.push([B * Math.cos(a) * (1 - 0.05 * t), -F + (F + D) * Math.pow(Math.sin(a), p)]);
    }
    const left = out.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
    return out.concat(left).map(([x, y]) => [x + cx, y]);
  }
  const ellipse = (c, rx, ry, n = 20) => Array.from({ length: n }, (_, i) => [c[0] + rx * Math.cos(i / n * 2 * Math.PI), c[1] + ry * Math.sin(i / n * 2 * Math.PI)]);
  const rotAbout = (p, c, deg) => V.add(c, rotPt(V.sub(p, c), deg));
  const avg = (items) => {   // centre of gravity of [mass, point] items
    const m = items.reduce((s, [k]) => s + k, 0);
    return { m, p: V.mul(items.reduce((s, [k, q]) => V.add(s, V.mul(q, k)), [0, 0]), 1 / m) };
  };

  // Crew poses (boat frame). One person's centre of gravity follows from the pose.
  const personCG = (p) => [[V.lerp(p.hip, p.sh, 0.5), 0.55], [p.head, 0.08], [V.lerp(p.hip, p.knee, 0.5), 0.24], [V.lerp(p.knee, p.foot, 0.5), 0.13]]
    .reduce((a, [q, w]) => V.add(a, V.mul(q, w)), [0, 0]);
  const mirror = (p) => Object.fromEntries(Object.entries(p).map(([k, q]) => [k, [-q[0], q[1]]]));
  const POSE = {
    dinghyRand: [
      { hip: [-0.86, -0.52], knee: [-0.5, -0.66], foot: [-0.36, -0.16], sh: [-0.98, -1.06], head: [-1.01, -1.26] },
      { hip: [-0.74, -0.52], knee: [-0.38, -0.66], foot: [-0.24, -0.16], sh: [-0.86, -1.06], head: [-0.89, -1.26] },
    ],
    dinghyUit: [
      { hip: [-0.94, -0.5], knee: [-0.58, -0.6], foot: [-0.32, -0.26], sh: [-1.48, -0.8], head: [-1.66, -0.9] },
      { hip: [-0.86, -0.5], knee: [-0.5, -0.6], foot: [-0.24, -0.26], sh: [-1.38, -0.84], head: [-1.55, -0.95] },
    ],
    catMidden: [
      { hip: [-0.3, -0.52], knee: [0.02, -0.68], foot: [0.14, -0.5], sh: [-0.36, -1.08], head: [-0.38, -1.27] },
      mirror({ hip: [-0.3, -0.52], knee: [0.02, -0.68], foot: [0.14, -0.5], sh: [-0.36, -1.08], head: [-0.38, -1.27] }),
    ],
    catUit: [
      // Trapeze: feet on the windward hull, body stretched out.
      { hip: [-1.85, -0.62], knee: [-1.55, -0.56], foot: [-1.26, -0.5], sh: [-2.35, -0.7], head: [-2.55, -0.72] },
      { hip: [-1.05, -0.52], knee: [-0.7, -0.66], foot: [-0.55, -0.5], sh: [-1.13, -1.08], head: [-1.15, -1.27] },
    ],
  };

  /*
   * Each type: hull polygons that float, masses, a cockpit for water, a foil and drawing details.
   * build(opts) -> { polys, keel (indices of dark parts), items: [[kg, point]], cockpit, foil, crew }
   */
  const TYPES = {
    kiel: {
      name: 'kielboot', mast: [0, -0.6], mastLen: 3.0,
      build({ cant = 0 }) {
        const hull = roundSection(1.0, 0.6, 0.4, 1.3);
        const pivot = [0, 0.36];
        const fin = [[-0.06, 0.3], [0.06, 0.3], [0.05, 1.24], [-0.05, 1.24]].map((p) => rotAbout(p, pivot, cant));
        const bulbC = [0, 1.33];
        const bulb = ellipse(bulbC, 0.24, 0.11).map((p) => rotAbout(p, pivot, cant));
        return {
          polys: [hull, fin, bulb], dark: [1, 2],
          items: [[700, [0, -0.15]], [500, rotAbout(bulbC, pivot, cant)]],
          cockpit: [[-0.7, -0.58], [0.7, -0.58], [0.66, 0.02], [-0.66, 0.02]],
          foil: { root: [0.92, -0.05], tip: [1.75, 0.5] },
          crew: [],
        };
      },
    },
    // Polyvalk: an open kielboot with a knikspant hull (2.0 m wide) and a light fixed kiel
    // (about 150 kg of ballast in a boat of 500 kg). The crew sits on the rand.
    valk: {
      name: 'Polyvalk', label: 'open kielboot (Polyvalk)', mast: [0, -0.55], mastLen: 3.1,
      build() {
        const hull = [[1.0, -0.55], [0.97, -0.05], [0.55, 0.2], [0, 0.27], [-0.55, 0.2], [-0.97, -0.05], [-1.0, -0.55]];
        const fin = [[-0.07, 0.24], [0.07, 0.24], [0.05, 0.82], [-0.05, 0.82]];
        const crew = POSE.dinghyRand.map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, [v[0] * 1.11, v[1] - 0.03]])));
        return {
          polys: [hull, fin], dark: [1],
          items: [[350, [0, -0.2]], [150, [0, 0.66]], ...crew.map((q) => [75, personCG(q)])],
          cockpit: [[-0.92, -0.53], [0.92, -0.53], [0.6, 0.12], [-0.6, 0.12]],
          foil: null,
          crew,
        };
      },
    },
    plat: {
      name: 'platbodem', mast: [0, -0.45], mastLen: 3.1,
      build() {
        const hull = [[1.0, -0.45], [0.92, 0.1], [0.82, 0.16], [-0.82, 0.16], [-0.92, 0.1], [-1.0, -0.45]];
        return {
          polys: [hull], dark: [],
          items: [[600, [0, -0.32]]],
          cockpit: [[-0.9, -0.43], [0.9, -0.43], [0.83, 0.08], [-0.83, 0.08]],
          foil: null,
          crew: [],
          leeboards: true,
        };
      },
    },
    cat: {
      name: 'catamaran', label: 'catamaran (Topaz 16)', mast: [0, -0.45], mastLen: 3.1,
      build({ uit }) {
        const hulls = [roundSection(0.22, 0.45, 0.42, 1.1, -1.05), roundSection(0.22, 0.45, 0.42, 1.1, 1.05)];
        const crew = uit ? POSE.catUit : POSE.catMidden;
        return {
          polys: hulls, dark: [],
          items: [[180, [0, -0.3]], ...crew.map((p) => [75, personCG(p)])],
          cockpit: null,
          foil: { root: [1.2, -0.1], tip: [1.85, 0.42] },
          crew, trampoline: true, trapeze: uit,
        };
      },
    },
    zwaard: {
      name: 'zwaardboot', label: 'zwaardboot (Vago)', mast: [0, -AH.BOAT.freeboard], mastLen: 3.1,
      build({ uit }) {
        const hull = AH.hullSection();
        const crew = uit ? POSE.dinghyUit : POSE.dinghyRand;
        const zw = [[-0.05, 0.18], [0.05, 0.18], [0.05, 1.2], [-0.05, 1.2]];
        return {
          polys: [hull], dark: [], extraDark: [zw],   // the zwaard is too thin to count for buoyancy
          items: [[130, [0, -0.15]], ...crew.map((p) => [85, personCG(p)])],
          cockpit: hull.map(([x, y]) => [x * 0.9, -0.45 + (y + 0.45) * 0.82]),
          foil: { root: [0.86, -0.1], tip: [1.5, 0.38] },
          crew,
        };
      },
    },
  };
  const ORDER = ['kiel', 'valk', 'plat', 'cat', 'zwaard'];
  const GHOST = { kiel: '#8a6d3b', valk: '#b5476b', plat: '#2e9e4f', cat: '#f08a24', zwaard: '#5b6785' };
  // The lab starts with the type of the boat of the site.
  const START = { vago: 'zwaard', polyvalk: 'valk', topaz: 'cat' }[AH.boatKey] || 'kiel';
  const WATER_FRAC = 0.35;    // water in the cockpit, as a part of the boat's weight
  const FOIL_FRAC = 0.3;      // lift of the foil at speed, as a part of the weight

  // Displaced area when upright at the design waterline (what the boat weighs, per metre of "length").
  for (const k of ORDER) {
    const b = TYPES[k].build({});
    TYPES[k].A0 = b.polys.reduce((s, p) => s + Math.abs(polyArea(clipBelow(p, 0))), 0);
    TYPES[k].M = avg(b.items).m;
  }

  // Water in the cockpit: it finds its own level (horizontal) inside the heeled cockpit.
  function freeWater(cockpit, heel, area) {
    const rc = cockpit.map((p) => rotPt(p, heel));
    let lo = -10, hi = 10;
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (Math.abs(polyArea(clipBelow(rc, mid))) > area) lo = mid; else hi = mid;
    }
    const poly = clipBelow(rc, (lo + hi) / 2);
    return { poly, c: polyCentroid(poly) };   // earth orientation, before the waterline shift
  }

  /*
   * Everything at one heel angle. Returns earth-frame geometry (waterline y = 0) and the arm GZ:
   * righting moment / weight, > 0 = oprichtend, < 0 = kenterend.
   */
  function solve(key, o, heel) {
    const T = TYPES[key];
    const b = T.build(o);
    const base = avg(b.items);
    const M = base.m;
    let mTot = M, zwRot = rotPt(base.p, heel), water = null;
    if (o.water && b.cockpit) {
      const mw = M * WATER_FRAC;
      water = freeWater(b.cockpit, heel, T.A0 * WATER_FRAC);
      zwRot = V.mul(V.add(V.mul(zwRot, M), V.mul(water.c, mw)), 1 / (M + mw));
      mTot = M + mw;
    }
    // Foil: lift up at the tip while it is under water (simple: a fixed part of the weight at speed).
    let foilLift = 0, foilTip = null, foilRoot = null;
    if (o.foil && b.foil) {
      foilTip = rotPt(b.foil.tip, heel); foilRoot = rotPt(b.foil.root, heel);
      foilLift = FOIL_FRAC * mTot;
    }
    const area = T.A0 * (mTot - foilLift) / M;
    const zwBoat = rotPt(zwRot, -heel);
    const f = AHM.floatSections(b.polys, heel, area, zwBoat);
    const sh = (p) => p && [p[0], p[1] - f.waterline];
    if (foilTip) {
      // The foil only lifts while its tip is under water.
      const depth = sh(foilTip)[1];
      const k = AH.clamp(depth / 0.25, 0, 1);
      if (k < 1) {
        foilLift *= k;
        return solve2();
      }
    }
    return finish(f);

    // Re-float with the reduced foil lift (rare: only when the tip comes out).
    function solve2() {
      const f2 = AHM.floatSections(b.polys, heel, T.A0 * (mTot - foilLift) / M, zwBoat);
      return finish(f2);
    }
    function finish(fl) {
      const s2 = (p) => p && [p[0], p[1] - fl.waterline];
      const buoy = mTot - foilLift;
      // Moments per kg of weight: righting = buoyancy·D + foil·tip − weight·Zw (x to the right).
      const tip = s2(foilTip);
      const rm = buoy * fl.D[0] + (tip ? foilLift * tip[0] : 0) - mTot * fl.Zw[0];
      return {
        b, f: fl, mTot, buoy, gz: rm / mTot, rmNm: rm * AHM.G,
        water: water && water.poly.map(s2),
        foilTip: tip, foilRoot: s2(foilRoot), foilLift,
        toEarth: (p) => s2(rotPt(p, heel)),
      };
    }
  }

  function curve(key, o) {
    const pts = [];
    for (let h = 0; h <= 90; h += 1.5) pts.push([h, solve(key, o, h).gz]);
    return pts;
  }

  /* ---------- Layout: drawing and chart side by side ---------- */

  body.classList.add('wide');
  const duo = AH.htmlEl('div', { class: 'duo' }, stage);
  const S = 80;
  const VB = [-230, -300, 540, 470];
  const s = AH.svg(duo, { viewBox: VB, label: 'Achteraanzicht van de gekozen boot onder een helling, met drukkingspunt, zwaartepunt en arm' });
  const cs = AH.svg(duo, { viewBox: [0, 0, 500, 360], label: 'Grafiek van de arm tegen de helling' });
  AH.panels(stage, [[s, 'Boot'], [cs, 'Grafiek']]);

  AH.el('rect', { x: VB[0], y: VB[1], width: VB[2], height: -VB[1], fill: C.sky }, s);
  AH.el('rect', { x: VB[0], y: 0, width: VB[2], height: VB[3] + VB[1], fill: C.water }, s);
  const linesG = AH.el('g', {}, s);
  const boatG = AH.el('g', {}, s);
  const frontG = AH.el('g', {}, s);
  AH.el('rect', { x: VB[0], y: 0, width: VB[2], height: VB[3] + VB[1], fill: C.water, opacity: 0.45 }, frontG);
  AH.el('line', { x1: VB[0], x2: VB[0] + VB[2], y1: 0, y2: 0, stroke: C.waterDeep, 'stroke-width': 2 }, frontG);
  const waterG = AH.el('g', {}, s);
  const overG = AH.el('g', {}, s);

  const P = (p) => V.mul(p, S);
  const dashLine = (color) => AH.el('line', { stroke: color, 'stroke-width': 1.6, 'stroke-dasharray': '7 6' }, linesG);
  const wlZw = dashLine(C.kracht), wlD = dashLine(C.drijf);

  // Heel angle.
  const vert = AH.el('line', { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }, overG);
  const heelArc = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-width': 2 }, overG);
  const heelTxt = AH.text(overG, 0, 0, '', { cls: 'lbl big' });

  const armG = AH.el('g', {}, overG);
  const armPath = AH.el('path', { fill: 'none', stroke: C.moment, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, armG);
  const armTxt = AH.text(armG, 0, 0, '', { fill: C.moment });
  const kArc = AH.arc(overG, { color: C.moment, width: 3.5 });
  const kTxt = AH.text(overG, 0, 0, '', { fill: C.moment, cls: 'lbl' });

  const partArrows = [0, 1].map(() => AH.arrow(overG, { color: C.drijf, width: 2.5, opacity: 0.6 }));
  const aB = AH.arrow(overG, { color: C.drijf, width: 5, label: 'drijfkracht' });
  const aG = AH.arrow(overG, { color: C.kracht, width: 5, label: 'zwaartekracht' });
  const aF = AH.arrow(overG, { color: C.kracht, width: 4, label: 'foilkracht' });
  const pZw = AH.point(overG, { label: 'Zw', kind: 'zw', color: C.zw });
  const pD = AH.point(overG, { label: 'D', color: C.d });

  // Drag handle on the mast top.
  const handle = AH.el('g', { class: 'handle' }, overG);
  AH.el('circle', { r: 20, fill: C.accent, opacity: 0.12 }, handle);
  AH.el('circle', { r: 9, fill: '#fff', stroke: C.accent, 'stroke-width': 3 }, handle);

  // Chart.
  const YR = [-0.6, 1.6];
  const ch = AH.chart(cs, { x: 58, y: 30, w: 420, h: 240, xr: [0, 90], yr: YR, xticks: [0, 15, 30, 45, 60, 75, 90], yticks: [-0.5, 0, 0.5, 1, 1.5], xlabel: 'helling (°)', ylabel: 'arm (m)' });
  const plot = ch.el.lastChild;
  // Keep curves inside the chart box.
  const clip = AH.el('clipPath', { id: 'v62-clip' }, AH.el('defs', {}, cs));
  AH.el('rect', { width: 420, height: 240 }, clip);
  AH.attr(plot, { 'clip-path': 'url(#v62-clip)' });
  const fillPos = AH.el('path', { fill: C.moment, opacity: 0.14 }, plot);
  const fillNeg = AH.el('path', { fill: C.kracht, opacity: 0.14 }, plot);
  const ghostG = AH.el('g', {}, plot);
  const ghosts = ORDER.map((k) => ({ k, line: ch.line(GHOST[k], { width: 2, dash: '5 4' }) }));
  ghosts.forEach((g) => plot.insertBefore(g.line.el, ghostG));
  // Legend for the faint curves, under the chart.
  const ghostKey = AH.el('g', {}, cs);
  const tangent = AH.el('line', { stroke: C.moment, 'stroke-width': 2, 'stroke-dasharray': '3 4' }, plot);
  const tanTxt = AH.text(plot, 0, 0, 'beginstabiliteit', { cls: 'lbl small', fill: C.moment, anchor: 'start' });
  const main = ch.line(C.moment, { width: 3.5 });
  const nowLine = AH.el('line', { stroke: C.fg, 'stroke-width': 1.5, 'stroke-dasharray': '3 3', y1: 0, y2: 240 }, plot);
  const kpMark = AH.el('g', {}, plot);
  const kpDot = AH.el('circle', { r: 6, fill: '#fff', stroke: C.kracht, 'stroke-width': 3 }, kpMark);
  const kpTxt = AH.text(kpMark, 0, 0, '', { cls: 'lbl small', fill: C.kracht });
  const maxTxt = AH.text(plot, 0, 0, '', { cls: 'lbl small', fill: C.moment });
  const dot = ch.dot(C.moment, 7);
  AH.text(cs, 478, 312, '', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
  // Labels in the chart: oprichtend above, kenterend below the zero line.
  AH.text(plot, 412, 14, '↑ oprichtend', { cls: 'lbl small', fill: C.moment, anchor: 'end' });
  AH.text(plot, 8, 228, '↓ kenterend', { cls: 'lbl small', fill: C.kracht, anchor: 'start' });

  /* ---------- Controls ---------- */

  const g1 = AH.htmlEl('div', { class: 'grp' }, controls);
  const g2 = AH.htmlEl('div', { class: 'grp' }, controls);
  const g3 = AH.htmlEl('div', { class: 'grp' }, controls);
  const type = AH.choice(g1, { label: 'Boot', value: START, options: ORDER.map((k) => ({ value: k, label: TYPES[k].label || TYPES[k].name })) });
  const heelS = AH.slider(g1, { label: 'Helling', min: 0, max: 90, step: 1, value: 30, fmt: (v) => `${v}°` });
  const extras = AH.htmlEl('div', { class: 'ctl extras' }, g2);
  AH.htmlEl('span', { text: 'Extra' }, extras);
  const tUit = AH.toggle(extras, { label: 'uithangen' });
  const tWater = AH.toggle(extras, { label: 'water in de kuip' });
  const tFoil = AH.toggle(extras, { label: 'foil (bij snelheid)' });
  const tGhost = AH.toggle(extras, { label: 'andere boten tonen', value: false });
  const cant = AH.slider(g2, { label: 'Kantelkiel naar loef', min: 0, max: 40, step: 1, value: 0, fmt: (v) => `${v}°` });
  const outBox = g3;
  const out = AH.readouts(outBox);
  const rArm = out.add('Arm', C.moment);
  const rMom = out.add('Moment', C.moment);
  const rBegin = out.add('Beginstabiliteit');
  const rEind = out.add('Kenterpunt');
  const verdict = AH.verdict(outBox);
  AH.legend(outBox, [[C.drijf, 'drijfkracht, D'], [C.kracht, 'zwaartekracht, Zw'], [C.moment, 'arm en koppel']]);

  const opts = () => ({ uit: tUit.value, water: tWater.value, foil: tFoil.value, cant: type.value === 'kiel' ? cant.value : 0 });

  /* ---------- Drawing the boat ---------- */

  const SKIN = '#f2c29b', VEST = C.title;
  function drawPerson(g, p, E, faded) {
    const gg = AH.el('g', { opacity: faded ? 0.75 : 1 }, g);
    const seg = (list, w, c) => AH.el('path', { d: AH.pathD(list.map(E)), stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, gg);
    seg([p.hip, p.knee, p.foot], 0.13 * S, C.hullLine);
    seg([p.hip, p.sh], 0.26 * S, C.hullLine);
    seg([p.hip, p.sh], 0.26 * S - 3, VEST);
    const h = E(p.head);
    AH.el('circle', { cx: h[0], cy: h[1], r: 0.12 * S, fill: SKIN, stroke: C.hullLine, 'stroke-width': 1.5 }, gg);
  }

  function drawBoat(st, key) {
    const { b, f } = st;
    const E = (p) => P(st.toEarth(p));
    boatG.textContent = '';
    const T = TYPES[key];
    const mastFoot = E(T.mast), mastTop = E(V.add(T.mast, [0, -T.mastLen]));
    // Sail behind the mast (a simple curve to the boom end on the leeward side).
    const boomEnd = E(V.add(T.mast, [0.55, -0.5]));
    AH.el('path', { d: `M${mastTop[0]} ${mastTop[1]}Q${(mastTop[0] + boomEnd[0]) / 2 + (boomEnd[1] - mastTop[1]) * 0.08} ${(mastTop[1] + boomEnd[1]) / 2} ${boomEnd[0]} ${boomEnd[1]}`, fill: 'none', stroke: C.hullLine, 'stroke-width': 2 }, boatG);
    if (b.trapeze) {
      const hip = E(b.crew[0].hip);
      AH.el('line', { x1: E(V.add(T.mast, [0, -T.mastLen * 0.8]))[0], y1: E(V.add(T.mast, [0, -T.mastLen * 0.8]))[1], x2: hip[0], y2: hip[1], stroke: C.muted, 'stroke-width': 1.5 }, boatG);
    }
    AH.el('line', { x1: mastFoot[0], y1: mastFoot[1], x2: mastTop[0], y2: mastTop[1], stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, boatG);
    // Dark parts first (keel, zwaard), then the hull.
    (b.extraDark || []).forEach((poly) => AH.el('path', { d: AH.pathD(poly.map(E), true), fill: C.hullLine }, boatG));
    if (b.leeboards) {
      // Zwaarden on the outside of a platbodem: the leeward one down, the windward one up.
      [[1, 0.95], [-1, 0.2]].forEach(([sd, depth]) => {
        const poly = [[sd * 1.0, -0.5], [sd * 1.04, -0.5], [sd * (0.96 + 0.06 * depth), depth], [sd * (0.92 + 0.06 * depth), depth]];
        AH.el('path', { d: AH.pathD(poly.map(E), true), fill: '#8a5a2b', stroke: C.hullLine, 'stroke-width': 1 }, boatG);
      });
    }
    b.polys.forEach((poly, i) => {
      AH.el('path', { d: AH.pathD(poly.map(E), true), fill: b.dark.includes(i) ? C.hullLine : C.hull, stroke: C.hullLine, 'stroke-width': 2, 'stroke-linejoin': 'round' }, boatG);
    });
    if (b.trampoline) {
      const l = E([-1.05, -0.45]), r = E([1.05, -0.45]);
      AH.el('line', { x1: l[0], y1: l[1], x2: r[0], y2: r[1], stroke: C.hullLine, 'stroke-width': 4 }, boatG);
    }
    // Water in the cockpit, with a horizontal surface.
    // Shape under water (it gives the drukkingspunt).
    AH.el('path', { d: f.submerged.map((p) => AH.pathD(p.map(P), true)).join(''), fill: C.drijf, opacity: 0.28 }, boatG);
    b.crew.slice().reverse().forEach((p, i) => drawPerson(boatG, p, E, i === 0 && b.crew.length > 1 && key === 'zwaard'));
    if (st.foilTip) {
      const r = P(st.foilRoot), t = P(st.foilTip);
      const mid = V.add(V.lerp(r, t, 0.5), V.mul(V.perp(V.norm(V.sub(t, r))), 10));
      AH.el('path', { d: `M${r[0]} ${r[1]}Q${mid[0]} ${mid[1]} ${t[0]} ${t[1]}`, fill: 'none', stroke: C.hullLine, 'stroke-width': 5, 'stroke-linecap': 'round' }, boatG);
    }
    // Water in the cockpit, with a horizontal surface (drawn over the sea, it is inside the boat).
    waterG.textContent = '';
    if (st.water && st.water.length > 2) {
      AH.el('path', { d: AH.pathD(st.water.map(P), true), fill: C.schijn, opacity: 0.75, stroke: C.drijf, 'stroke-width': 1.5 }, waterG);
    }
    return { mastTop };
  }

  /* ---------- Update ---------- */

  let cur = null, curKey = null;

  function updateCurve() {
    const key = type.value, o = opts();
    cur = curve(key, o); curKey = key;
    main.set(cur);
    const X = ch.X, Y = ch.Y;
    const area = (sgn) => {
      const pts = cur.map(([h, g]) => [X(h), Y(sgn > 0 ? Math.max(0, g) : Math.min(0, g))]);
      return `M${X(0)} ${Y(0)}` + pts.map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + `L${X(90)} ${Y(0)}Z`;
    };
    AH.attr(fillPos, { d: area(1) });
    AH.attr(fillNeg, { d: area(-1) });

    // Beginstabiliteit: slope over the first few degrees, drawn as a tangent.
    const g0 = cur[0][1], g4 = solve(key, o, 4).gz;
    const slope = (g4 - g0) / 4;                 // m per degree
    const hEnd = AH.clamp((YR[1] - 0.05 - g0) / Math.max(1e-4, slope), 6, 30);
    AH.attr(tangent, { x1: X(0), y1: Y(g0), x2: X(hEnd), y2: Y(g0 + slope * hEnd) });
    AH.attr(tanTxt, { x: X(2), y: Y(g0) + 16 });
    // Rated by the arm at a small heel (10°), so a boat with its crew on the rand also counts.
    const g10 = solve(key, o, 10).gz;
    rBegin.set(g10 > 0.25 ? 'hoog' : g10 > 0.12 ? 'matig' : 'laag');

    // Eindstabiliteit: where the arm becomes negative (kenterpunt).
    let kp = null, maxI = 0;
    cur.forEach(([h, g], i) => { if (g > cur[maxI][1]) maxI = i; });
    for (let i = 1; i < cur.length; i++) {
      const [h0, a0] = cur[i - 1], [h1, a1] = cur[i];
      if (a0 > 0 && a1 <= 0) { kp = h0 + (h1 - h0) * a0 / (a0 - a1); break; }
    }
    kpMark.style.display = kp === null ? 'none' : '';
    if (kp !== null) {
      AH.attr(kpDot, { cx: X(kp), cy: Y(0) });
      AH.attr(kpTxt, { x: X(kp), y: Y(0) - 16 });
      kpTxt.textContent = `kenterpunt ${Math.round(kp)}°`;
    }
    rEind.set(kp === null ? 'geen: eindstabiel' : `${Math.round(kp)}°`);
    const [hm, gm] = cur[maxI];
    AH.attr(maxTxt, { x: AH.clamp(X(hm), 4, 416), y: Math.max(30, Y(gm) - 14), 'text-anchor': X(hm) > 300 ? 'end' : X(hm) < 100 ? 'start' : 'middle' });
    maxTxt.textContent = `grootste arm bij ${Math.round(hm)}°`;
    // Beginstabiliteit label and max label must not sit on top of each other.
    maxTxt.style.display = Math.abs(X(hm) - X(hEnd)) < 90 && Math.abs(Y(gm) - Y(g0 + slope * hEnd)) < 20 ? 'none' : '';

    // Other types for comparison (their basic settings).
    ghosts.forEach((g) => {
      const on = tGhost.value && g.k !== key;
      g.line.el.style.display = on ? '' : 'none';
      if (!on) return;
      if (!g.data) g.data = curve(g.k, { uit: false, water: false, foil: false, cant: 0 });
      g.line.set(g.data);
    });
    // Key under the chart for the curves that are shown.
    ghostKey.textContent = '';
    let kx = 58;
    ghosts.filter((g) => tGhost.value && g.k !== key).forEach((g) => {
      AH.el('line', { x1: kx, x2: kx + 22, y1: 346, y2: 346, stroke: GHOST[g.k], 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }, ghostKey);
      AH.text(ghostKey, kx + 28, 346, TYPES[g.k].name, { cls: 'lbl small', fill: GHOST[g.k], anchor: 'start' });
      kx += 40 + TYPES[g.k].name.length * 7;
    });

    // Only the extras that make sense for this boat.
    tUit.el.style.display = key === 'zwaard' || key === 'cat' ? '' : 'none';
    tWater.el.style.display = key !== 'cat' ? '' : 'none';
    tFoil.el.style.display = key !== 'plat' && key !== 'valk' ? '' : 'none';
    cant.el.style.display = key === 'kiel' ? '' : 'none';
  }

  function update() {
    const key = type.value, o = opts(), heel = heelS.value;
    const st = solve(key, o, heel);
    const { f } = st;
    const { mastTop } = drawBoat(st, key);
    AH.attr(handle, { transform: `translate(${mastTop[0].toFixed(1)} ${mastTop[1].toFixed(1)})` });

    // Heel angle around the mast foot.
    const foot = P(st.toEarth(TYPES[key].mast));
    const R = 105;
    AH.attr(vert, { x1: foot[0], y1: foot[1], x2: foot[0], y2: foot[1] - R - 25 });
    const p0 = V.add(foot, V.mul(V.dir(0), R)), p1 = V.add(foot, V.mul(V.dir(heel), R));
    AH.attr(heelArc, { d: heel < 0.5 ? '' : `M${p0[0]} ${p0[1]}A${R} ${R} 0 0 1 ${p1[0]} ${p1[1]}` });
    const tp = V.add(foot, V.mul(V.dir(Math.max(heel, 14) / 2), R + 20));
    AH.attr(heelTxt, { x: tp[0], y: tp[1] });
    heelTxt.textContent = `${heel}°`;

    // Forces: weight down through Zw, buoyancy up through D (equal when there is no foil).
    const zw = P(f.Zw), d = P(f.D);
    const kF = 72 / st.mTot;             // arrow length per kg: weight always 72 px
    pZw.set(zw); pD.set(d);
    const dRight = d[0] >= zw[0];
    pZw.labelPos(dRight ? -12 : 12, -12, dRight ? 'end' : 'start');
    pD.labelPos(dRight ? 12 : -12, 14, dRight ? 'start' : 'end');
    aG.set(zw, [zw[0], zw[1] + st.mTot * kF]);
    aB.set(d, [d[0], d[1] - st.buoy * kF]);
    aG.place(0.75, dRight ? -1 : 1, 12);
    aB.place(0.75, dRight ? -1 : 1, 12);
    AH.attr(wlZw, { x1: zw[0], x2: zw[0], y1: VB[1], y2: VB[1] + VB[3] });
    AH.attr(wlD, { x1: d[0], x2: d[0], y1: VB[1], y2: VB[1] + VB[3] });

    // Catamaran: each hull carries its own part; together they act in D.
    const parts = f.submerged.map((poly) => ({ a: Math.abs(polyArea(poly)), c: polyCentroid(poly) }));
    const tot = parts.reduce((sum, q) => sum + q.a, 0);
    partArrows.forEach((a, i) => {
      const q = parts[i];
      const on = key === 'cat' && parts.length > 1 && q;
      a.show(!!on);
      if (on) { const c = P(q.c); a.set(c, [c[0], c[1] - (q.a / tot) * st.buoy * kF]); }
    });

    // Foil force.
    aF.show(!!st.foilTip && st.foilLift > 1);
    if (st.foilTip && st.foilLift > 1) {
      const t = P(st.foilTip);
      aF.set(t, [t[0], t[1] - st.foilLift * kF]);
      AH.attr(aF.el.querySelector('text'), { x: t[0] + 8, y: t[1] - st.foilLift * kF - 10, 'text-anchor': 'start' });
    }

    // Arm GZ between the two werklijnen, at the bottom of the drawing.
    const gzPx = st.gz * S;
    const by = VB[1] + VB[3] - 34;
    const x0 = zw[0], x1 = x0 + gzPx;
    const visible = Math.abs(gzPx) > 1.5;
    armG.style.display = visible ? '' : 'none';
    AH.attr(armPath, { d: `M${x0} ${by - 7}V${by + 7}M${x0} ${by}H${x1}M${x1} ${by - 7}V${by + 7}` });
    AH.attr(armTxt, { x: (x0 + x1) / 2, y: by + 20 });
    armTxt.textContent = `arm ${AH.fmt(Math.abs(st.gz), 2)} m`;
    // Couple: counter-clockwise (oprichtend) or clockwise (kenterend).
    const righting = st.gz > 0.004, capsizing = st.gz < -0.004;
    const cK = [Math.min(Math.max(x0, x1) + 110, VB[0] + VB[2] - 60), by - 6];
    kArc.show(righting || capsizing);
    if (righting) kArc.set(cK, 26, 60, -60); else if (capsizing) kArc.set(cK, 26, -60, 60);
    AH.attr(kTxt, { x: cK[0], y: cK[1] + 12 });
    kTxt.textContent = righting ? 'oprichtend' : capsizing ? 'kenterend' : '';
    AH.attr(kTxt, { fill: capsizing ? C.kracht : C.moment });

    rArm.set(`${AH.fmt(st.gz, 2)} m`);
    rMom.set(`${AH.fmt(st.rmNm / 1000, 1)} kNm`);
    if (righting) verdict.set('Oprichtend: D ligt verder naar lij dan Zw. De boot komt terug.', 'good');
    else if (capsizing) verdict.set('Kenterend: D ligt aan de loefkant van Zw. De boot slaat om.', 'bad');
    else verdict.set('Kenterpunt: D en Zw op één lijn. Geen arm, geen koppel.');

    // Chart: current point.
    if (curKey !== key) updateCurve();
    AH.attr(nowLine, { x1: ch.X(heel), x2: ch.X(heel) });
    dot.set(heel, AH.clamp(st.gz, YR[0], YR[1]));
  }

  const all = () => { updateCurve(); update(); };
  type.on(all);
  [tUit, tWater, tFoil, tGhost].forEach((t) => t.on(all));
  cant.on(all);
  heelS.on(update);

  // Drag the mast top to set the heel.
  AH.drag(handle, s, (pt) => {
    const foot = P(solve(type.value, opts(), heelS.value).toEarth(TYPES[type.value].mast));
    const a = Math.atan2(pt[0] - foot[0], foot[1] - pt[1]) / RAD;
    heelS.value = Math.round(AH.clamp(a, 0, 90));
    update();
  });

  all();
});
