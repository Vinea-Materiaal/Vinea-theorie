/* 6.1 Hellend en oprichtend koppel: the boat heels until both couples are equal (rear view). */
AH.viz('v6-1', ({ root, stage, controls }) => {
  const { C, V, BOAT } = AH;
  const RAD = Math.PI / 180;
  // Twee indelingen. S = pixels per meter. Op een telefoon: minder rand, de meters over de hele breedte,
  // het hellend koppel rechts onder de zeilkracht, en kortere pijlen zodat ook de punten in beeld blijven.
  const LAYOUTS = {
    breed: { VB: [-320, -330, 640, 470], S: 64 },
    smal: { VB: [-205, -286, 400, 398], S: 50 },
  };
  let { VB, S } = LAYOUTS.breed, smal = false;
  const s = AH.svg(stage, { viewBox: VB, label: 'Achteraanzicht van de zwaardboot met bemanning, zeilkracht, lateraalkracht, zwaartekracht en drijfkracht' });

  /* ---------- The boat and its masses (boat frame, metres, y down) ---------- */

  /*
   * The boat of the site:
   *   vago      the dinghy of the site: hull and rig 110 kg, the crew hikes or trapezes.
   *   polyvalk  wider and heavier (500 kg), with a fixed kiel: 150 kg of ballast low down.
   *             The crew sits on the rand; it does not hike.
   *   topaz     a cat: two narrow hulls 2 m apart, 140 kg, the crew on the trampoline, on the
   *             windward hull or on the trapeze. When the windward hull lifts out of the water
   *             the righting moment is at its largest.
   */
  const BT = AHM.BOATS[AH.boatKey];
  const roundSection = (B, F, D, p, cx) => {
    const out = [];
    for (let i = 0; i <= 16; i++) {
      const a = i / 16 * Math.PI / 2;
      out.push([B * Math.cos(a) * (1 - 0.05 * i / 16), -F + (F + D) * Math.pow(Math.sin(a), p)]);
    }
    return out.concat(out.slice(0, -1).reverse().map(([x, y]) => [-x, y])).map(([x, y]) => [x + cx, y]);
  };
  const WIDE = 1.11;                   // the Polyvalk is about 11% wider than the boat of the site
  const SHAPES = {
    vago: { sections: [AH.hullSection()], keel: null, deck: -BOAT.freeboard, mass: [[110, [0, -0.15]]], lp: AHM.P.lpDepth, limit: 45, halfBeam: 0.9 },
    polyvalk: {
      sections: [AH.hullSection().map(([x, y]) => [x * WIDE, y * 1.1])],
      keel: [[-0.08, 0.18], [0.08, 0.18], [0.05, 0.8], [-0.05, 0.8]], deck: -BOAT.freeboard * 1.1,
      mass: [[350, [0, -0.2]], [150, [0, 0.62]]], lp: 0.5, limit: 50, halfBeam: 1.0,
    },
    topaz: {
      sections: [roundSection(0.22, 0.45, 0.42, 1.1, -1.0), roundSection(0.22, 0.45, 0.42, 1.1, 1.0)],
      keel: null, deck: -0.45, mass: [[140, [0, -0.3]]], lp: 0.3, limit: 35, halfBeam: 1.2,
    },
  };
  const SH = SHAPES[BT.key];
  const HULLS = SH.sections;
  // Floats on its design waterline.
  const A0 = HULLS.reduce((a, h) => a + Math.abs(AHM.polyArea(AHM.clipBelow(h, 0))), 0);
  const CREW = BT.crew, HULLM = SH.mass.reduce((a, [m]) => a + m, 0), M = HULLM + CREW;
  const W = M * AHM.G;
  const HULL_CG = V.mul(SH.mass.reduce((a, [m, q]) => V.add(a, V.mul(q, m)), [0, 0]), 1 / HULLM);   // hull, rig and kiel
  const ZP = [0.4, -BT.zpHeight];      // zeilpunt, a little to leeward of the mast
  const LP = [0, SH.lp];               // lateraalpunt on the zwaard, the kiel or the hulls
  const HEEL_LIMIT = SH.limit;         // beyond this the boat fills (or the cat goes over) and capsizes

  // Crew poses (metres, boat frame). Wind from the left, so windward is x < 0.
  const POSES = {
    midden: [
      { hip: [-0.36, -0.22], knee: [-0.08, -0.42], foot: [-0.02, -0.02], sh: [-0.38, -0.78], head: [-0.39, -0.97], hand: [-0.12, -0.62] },
      { hip: [0.36, -0.22], knee: [0.08, -0.42], foot: [0.02, -0.02], sh: [0.38, -0.78], head: [0.39, -0.97], hand: [0.12, -0.62] },
    ],
    rand: [
      { hip: [-0.86, -0.52], knee: [-0.5, -0.66], foot: [-0.36, -0.16], sh: [-0.98, -1.06], head: [-1.01, -1.26], hand: [-0.62, -0.86] },
      { hip: [-0.74, -0.52], knee: [-0.38, -0.66], foot: [-0.24, -0.16], sh: [-0.86, -1.06], head: [-0.89, -1.26], hand: [-0.5, -0.86] },
    ],
    uit: [
      { hip: [-0.94, -0.5], knee: [-0.58, -0.6], foot: [-0.32, -0.26], sh: [-1.48, -0.8], head: [-1.66, -0.9], hand: [-1.16, -0.98] },
      { hip: [-0.86, -0.5], knee: [-0.5, -0.6], foot: [-0.24, -0.26], sh: [-1.38, -0.84], head: [-1.55, -0.95], hand: [-1.08, -1.02] },
    ],
  };
  // Trapeze: feet on the gunwale, body stretched out to windward.
  const TRAP = (x0) => ({ hip: [x0 - 0.7, -0.62], knee: [x0 - 0.35, -0.56], foot: [x0, -0.5], sh: [x0 - 1.2, -0.72], head: [x0 - 1.4, -0.74], hand: [x0 - 0.9, -1.0] });
  const shift = (p, dx, k = 1) => Object.fromEntries(Object.entries(p).map(([n, q]) => [n, [q[0] * k + dx, q[1]]]));
  const CAT_SIT = { hip: [-0.3, -0.52], knee: [0.02, -0.68], foot: [0.14, -0.5], sh: [-0.36, -1.08], head: [-0.38, -1.27], hand: [-0.1, -0.8] };
  const NAMES = { midden: 'in het midden', rand: 'op de rand', uit: 'uithangen', trapeze: 'trapeze' };
  if (BT.key === 'vago') POSES.trapeze = [TRAP(-0.85), POSES.uit[1]];
  if (BT.key === 'polyvalk') {
    POSES.midden = POSES.midden.map((p) => shift(p, 0, WIDE));
    POSES.rand = POSES.rand.map((p) => shift(p, 0, WIDE));
    delete POSES.uit;
  }
  if (BT.key === 'topaz') {
    POSES.midden = [CAT_SIT, shift(CAT_SIT, 0, -1)];
    POSES.rand = [shift(CAT_SIT, -0.75), shift(CAT_SIT, -0.62)];
    POSES.trapeze = [TRAP(-1.2), shift(CAT_SIT, -0.72)];
    delete POSES.uit;
  }
  // Centre of gravity of one sitting person, from the drawn pose.
  const personCG = (p) => {
    const parts = [[V.lerp(p.hip, p.sh, 0.5), 0.5], [p.head, 0.08], [V.lerp(p.hip, p.knee, 0.5), 0.25], [V.lerp(p.knee, p.foot, 0.5), 0.12], [V.lerp(p.sh, p.hand, 0.5), 0.05]];
    return parts.reduce((a, [q, w]) => V.add(a, V.mul(q, w)), [0, 0]);
  };
  const zwFor = (mode) => {
    const crew = V.mul(V.add(personCG(POSES[mode][0]), personCG(POSES[mode][1])), 0.5);
    return V.mul(V.add(V.mul(HULL_CG, HULLM), V.mul(crew, CREW)), 1 / M);
  };

  // Sail side force (dwarskracht) close-hauled, from the shared model; table per knot.
  const SIDE = [];
  for (let kn = 0; kn <= 20; kn++) SIDE.push(kn ? AHM.equilibrium({ tws: kn * AHM.KN, twa: 45, rmMax: 0, boat: BT.key }).side : 0);
  const sideAt = (kn) => { const i = Math.min(19, Math.floor(kn)); return AH.lerp(SIDE[i], SIDE[i + 1], kn - i); };

  /* ---------- Physics at a heel angle ---------- */

  // Torques in Nm, positive = clockwise on screen (heels to leeward, to the right).
  function state(heel, kn, mode) {
    const zw = zwFor(mode);
    const f = AHM.floatSections(HULLS, heel, A0, zw);
    const toEarth = (p) => { const q = AHM.rotPt(p, heel); return [q[0], q[1] - f.waterline]; };
    const F = sideAt(kn) * Math.pow(Math.cos(heel * RAD), 2);   // a heeled sail catches less wind
    const zp = toEarth(ZP), lp = toEarth(LP);
    const hell = F * (lp[1] - zp[1]);                             // force × vertical distance
    const opr = W * (f.D[0] - f.Zw[0]);                           // weight × horizontal distance
    return { f, F, zp, lp, hell, opr, net: hell - opr, armH: lp[1] - zp[1], armO: f.D[0] - f.Zw[0] };
  }

  /* ---------- Drawing ---------- */

  let D = null;
  function teken() {
    s.textContent = '';
    s.setAttribute('viewBox', VB.join(' '));
    AH.el('rect', { x: VB[0], y: VB[1], width: VB[2], height: -VB[1], fill: C.sky }, s);
    AH.el('rect', { x: VB[0], y: 0, width: VB[2], height: VB[3] + VB[1], fill: C.water }, s);

    // Wind from the left.
    const windG = AH.el('g', {}, s);
    const windArrows = (smal ? [0] : [0, 1, 2]).map(() => AH.arrow(windG, { color: C.werkelijk, width: 4 }));
    const windLbl = AH.text(windG, smal ? VB[0] + 8 : -306, smal ? -182 : -200, 'wind', { fill: C.werkelijk, anchor: 'start' });

    // Werklijnen (dashed) under the boat.
    const lines = AH.el('g', {}, s);
    const dash = (color) => AH.el('line', { stroke: color, 'stroke-width': 1.6, 'stroke-dasharray': '7 6', opacity: 0.85 }, lines);
    const wlZp = dash(C.kracht), wlLp = dash(C.kracht), wlZw = dash(C.kracht), wlD = dash(C.drijf);

    const boatG = AH.el('g', {}, s);
    const boat = AH.boatRear(boatG, { s: S, sections: HULLS, keel: SH.keel, deck: SH.deck });
    const subG = AH.el('path', { fill: C.drijf, opacity: 0.22 }, boatG);
    // Crew figures, inside the rotating group of the boat.
    const crewG = AH.el('g', {}, boat.inner);
    const SKIN = '#f2c29b', VEST = C.title;
    function drawCrew(mode) {
      crewG.textContent = '';
      POSES[mode].slice().reverse().forEach((p, i) => {
        const g = AH.el('g', { opacity: i === 0 && mode !== 'midden' ? 0.75 : 1 }, crewG);
        const P = (q) => V.mul(q, S);
        const seg = (a, b, w, c) => AH.el('path', { d: AH.pathD([P(a), P(b)]), stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none' }, g);
        AH.el('path', { d: AH.pathD([P(p.hip), P(p.knee), P(p.foot)]), stroke: C.hullLine, 'stroke-width': 0.13 * S, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, g);
        seg(p.hip, p.sh, 0.26 * S, C.hullLine);
        seg(p.hip, p.sh, 0.26 * S - 3, VEST);
        seg(p.sh, p.hand, 0.08 * S, C.hullLine);
        const h = P(p.head);
        AH.el('circle', { cx: h[0], cy: h[1], r: 0.12 * S, fill: SKIN, stroke: C.hullLine, 'stroke-width': 1.5 }, g);
      });
    }

    // After a capsize the crew swims next to the boat.
    const swimG = AH.el('g', {}, s);
    [[-150, 4], [-108, 8]].forEach(([x, y]) => {
      AH.el('circle', { cx: x, cy: y - 6, r: 0.12 * S, fill: SKIN, stroke: C.hullLine, 'stroke-width': 1.5 }, swimG);
      AH.el('path', { d: `M${x - 9} ${y + 6}h18`, stroke: VEST, 'stroke-width': 7, 'stroke-linecap': 'round' }, swimG);
    });

    // The water surface in front: what is under water looks under water.
    AH.el('rect', { x: VB[0], y: 0, width: VB[2], height: VB[3] + VB[1], fill: C.water, opacity: 0.45 }, s);
    AH.el('line', { x1: VB[0], x2: VB[0] + VB[2], y1: 0, y2: 0, stroke: C.waterDeep, 'stroke-width': 2 }, s);

    // Heel angle: vertical reference and arc at the mast.
    const heelG = AH.el('g', {}, s);
    const vertical = AH.el('line', { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }, heelG);
    const heelArc = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-width': 2 }, heelG);
    const heelTxt = AH.text(heelG, 0, 0, '', { cls: 'lbl big' });

    // Arms (purple) and couples.
    const armG = AH.el('g', {}, s);
    const armLine = (lbl) => {
      const g = AH.el('g', {}, armG);
      const l = AH.el('path', { fill: 'none', stroke: C.moment, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
      const t = AH.text(g, 0, 0, lbl, { fill: C.moment });
      return { g, l, t };
    };
    const armH = armLine(''), armO = armLine('');
    const arcH = AH.arc(armG, { color: C.moment, width: 3.5 });
    const arcO = AH.arc(armG, { color: C.moment, width: 3.5 });
    const arcHTxt = AH.text(armG, 0, 0, smal ? 'hellend' : 'hellend koppel', { fill: C.moment });
    const arcOTxt = AH.text(armG, 0, 0, smal ? 'oprichtend' : 'oprichtend koppel', { fill: C.moment });

    // Forces and points.
    const forces = AH.el('g', {}, s);
    const aSail = AH.arrow(forces, { color: C.kracht, width: 5, label: 'zeilkracht', labelAt: 1, labelGap: 0 });
    const aLat = AH.arrow(forces, { color: C.kracht, width: 5, label: 'lateraalkracht', labelAt: 1, labelGap: 0 });
    const aG = AH.arrow(forces, { color: C.kracht, width: 5, label: 'zwaartekracht', labelAt: 0.75 });
    const aB = AH.arrow(forces, { color: C.drijf, width: 5, label: 'drijfkracht', labelAt: 0.75 });
    const pZp = AH.point(forces, { label: 'Zp', color: C.zp, dx: -12, dy: -12 }).labelPos(-10, -12, 'end');
    const pLp = AH.point(forces, { label: 'Lp', color: C.lp }).labelPos(10, 14, 'start');
    const pZw = AH.point(forces, { label: 'Zw', kind: 'zw', color: C.zw });
    const pD = AH.point(forces, { label: 'D', color: C.d });

    // Couple meters, top left.
    const meterG = AH.el('g', { transform: smal ? `translate(${VB[0] + 6} ${VB[1] + 6})` : 'translate(-306 -316)' }, s);
    const MW = smal ? VB[2] - 12 : 290;
    AH.el('rect', { x: 0, y: 0, width: MW, height: smal ? 80 : 92, rx: 10, fill: '#fff', opacity: smal ? 1 : 0.9, stroke: C.muted, 'stroke-opacity': 0.25 }, meterG);
    const BAR = MW - 24, MAXNM = BT.key === 'vago' ? 3000 : 6000;
    const meter = (y, lbl, solid) => {
      AH.text(meterG, 12, y, lbl, { anchor: 'start', fill: C.moment, cls: 'lbl small' });
      const v = AH.text(meterG, MW - 12, y, '', { anchor: 'end', fill: C.moment, cls: 'lbl small' });
      AH.el('rect', { x: 12, y: y + (smal ? 10 : 9), width: BAR, height: smal ? 11 : 14, rx: 4, fill: '#f1ecf8' }, meterG);
      const b = AH.el('rect', { x: 12, y: y + (smal ? 10 : 9), height: smal ? 11 : 14, rx: 4, fill: C.moment, 'fill-opacity': solid ? 1 : 0.45, stroke: C.moment, 'stroke-width': solid ? 0 : 1.5 }, meterG);
      return (nm) => { AH.attr(b, { width: AH.clamp(Math.max(0, nm) / MAXNM, 0, 1) * BAR }); v.textContent = `${Math.round(Math.max(0, nm) / 10) * 10} Nm`; };
    };
    const mH = meter(14, 'hellend koppel', false);
    const mO = meter(smal ? 50 : 54, 'oprichtend koppel', true);
    return {
      windArrows, windLbl, wlZp, wlLp, wlZw, wlD, boat, subG, drawCrew, crewG, swimG, heelG, vertical, heelArc, heelTxt, lines,
      armG, armH, armO, arcH, arcO, arcHTxt, arcOTxt, forces, aSail, aLat, aG, aB, pZp, pLp, pZw, pD, mH, mO,
    };
  }

  /* ---------- Controls ---------- */

  const wind = AH.slider(controls, { label: 'Wind', min: 0, max: 20, step: 1, value: 10, fmt: (v) => `${v} kn` });
  const crew = AH.choice(controls, { label: 'Bemanning', value: 'rand', options: Object.keys(POSES).map((k) => ({ value: k, label: NAMES[k] })) });
  const out = AH.readouts(controls);
  const rF = out.add('Dwarskracht zeil', C.kracht);
  const rHeel = out.add('Helling');
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[C.kracht, 'krachten'], [C.drijf, 'drijfkracht'], [C.moment, 'arm en koppel']]);

  /* ---------- Simulation: I·θ'' = hellend − oprichtend − demping ---------- */

  // kg·m², N·m·s/rad: settles in a few seconds, like a dinghy; more for a heavier or wider boat.
  const SIZE = (M / 280) * Math.pow(SH.halfBeam / 0.9, 2);
  const INERTIA = 450 * SIZE, DAMP = 1100 * SIZE;
  let heel = 0, omega = 0, capsized = 0;

  function step(dt) {
    if (capsized) { heel += (90 * capsized - heel) * Math.min(1, dt * 2.5); return; }
    const n = 4, h = dt / n;
    for (let i = 0; i < n; i++) {
      const st = state(heel, wind.value, crew.value);
      omega += ((st.net - DAMP * omega) / INERTIA) * h;
      heel += omega * h / RAD;
    }
    // Gunwale deep under water: the boat fills and capsizes (to leeward = 1, to windward = -1).
    if (Math.abs(heel) > HEEL_LIMIT) capsized = Math.sign(heel);
  }
  // Static solution for reduced motion: let the simulation run off screen.
  function settle() { for (let i = 0; i < 1500 && !capsized; i++) step(0.02); if (capsized) heel = 90 * capsized; }

  function draw() {
    const {
      windArrows, windLbl, wlZp, wlLp, wlZw, wlD, boat, subG, crewG, swimG, heelG, vertical, heelArc, heelTxt, lines,
      armG, armH, armO, arcH, arcO, arcHTxt, arcOTxt, forces, aSail, aLat, aG, aB, pZp, pLp, pZw, pD, mH, mO,
    } = D;
    const kn = wind.value, mode = crew.value;
    const st = state(heel, kn, mode);
    const { f } = st;
    const E = (p) => V.mul(p, S);                 // earth metres -> svg
    // Capsized: the boat lies on its side with the mast flat on the water (at 90° the mast foot is at y = 0).
    const k = capsized ? AH.clamp((Math.abs(heel) - HEEL_LIMIT) / (90 - HEEL_LIMIT), 0, 1) : 0;
    boat.set({ heel, pos: [0, -f.waterline * S * (1 - k)], sailOut: 0.55 });
    AH.attr(subG, { d: capsized ? '' : f.submerged.map((p) => AH.pathD(p.map(E), true)).join('') });
    crewG.style.display = capsized ? 'none' : '';
    swimG.style.display = capsized && k > 0.9 ? '' : 'none';
    AH.attr(swimG, { transform: capsized < 0 ? 'scale(-1 1)' : null });

    // Wind arrows grow with the wind.
    const wl = 18 + kn * 4.5;
    if (smal) windArrows[0].set([VB[0] + 52, -182], [VB[0] + 52 + 14 + kn * 3.6, -182]).show(kn > 0);
    else windArrows.forEach((a, i) => { a.set([-312 + (i % 2) * 10, -176 + i * 40], [-312 + (i % 2) * 10 + wl, -176 + i * 40]); a.show(kn > 0); });
    windLbl.style.display = kn > 0 ? '' : 'none';

    // Heel angle at the mast foot.
    const foot = E(V.sub(AHM.rotPt([0, SH.deck], heel), [0, f.waterline]));
    const R = smal ? 88 : 150;
    AH.attr(vertical, { x1: foot[0], y1: foot[1], x2: foot[0], y2: foot[1] - R - 30 });
    const a1 = heel;
    const P = (a) => V.add(foot, V.mul(V.dir(a), R));
    const p0 = P(0), p1 = P(a1);
    AH.attr(heelArc, { d: Math.abs(a1) < 0.5 ? '' : `M${p0[0]} ${p0[1]}A${R} ${R} 0 0 ${a1 > 0 ? 1 : 0} ${p1[0]} ${p1[1]}` });
    const tp = V.add(foot, V.mul(V.dir(a1 / 2), R + 22));
    // Smal: aan de kant waar de mast niet naartoe helt, zodat het getal nooit op Zp staat.
    if (smal) AH.attr(heelTxt, { x: foot[0] - (a1 < 0 ? -8 : 8), y: foot[1] - R - 12, 'text-anchor': a1 < 0 ? 'start' : 'end' });
    else AH.attr(heelTxt, { x: tp[0], y: tp[1] });
    heelTxt.textContent = `${Math.round(Math.abs(heel))}°`;
    heelG.style.display = capsized ? 'none' : '';

    const show = !capsized;
    [forces, armG, lines].forEach((g) => { g.style.display = show ? '' : 'none'; });
    mH(capsized ? 0 : st.hell);
    mO(capsized ? 0 : st.opr);
    rF.set(capsized ? '–' : `${Math.round(st.F / 10) * 10} N`);
    rHeel.set(capsized ? 'omgeslagen' : `${Math.round(Math.abs(heel))}° ${heel < -0.5 ? 'naar loef' : heel > 0.5 ? 'naar lij' : ''}`.trim());
    if (!show) {
      verdict.set(capsized > 0 ? 'Omgeslagen! Het hellend koppel werd groter dan het oprichtend koppel.' : 'Omgeslagen naar loef! Te weinig wind om zo ver naar buiten te zitten.', 'bad');
      return;
    }

    const zp = E(st.zp), lp = E(st.lp), zw = E(f.Zw), d = E(f.D);
    // Helt de boot ver, dan schuift 'zeilkracht' naar links en gaat 'Zp' onder de lijn.
    if (smal) pZp.labelPos(-10, zp[0] + 12 > VB[0] + VB[2] - 84 ? 16 : -12, 'end');
    pZp.set(zp); pLp.set(lp); pZw.set(zw); pD.set(d);
    // Zw and D labels on opposite sides so they never collide.
    const right = d[0] >= zw[0];
    pZw.labelPos(right ? -12 : 12, -12, right ? 'end' : 'start');
    pD.labelPos(right ? 12 : -12, smal ? -6 : 14, right ? 'start' : 'end');

    // Horizontal forces: zeilkracht at Zp, lateraalkracht at Lp (same size, opposite).
    const kH = smal ? Math.min(0.16, 130 / SIDE[20]) : 0.16;   // px per N
    const L = st.F * kH;
    aSail.set(zp, [zp[0] + L, zp[1]]).place(1, 1, 0);
    aLat.set(lp, [lp[0] - L, lp[1]]).place(1, 1, 0);
    // Put the labels just past the arrow heads.
    // Labels above the middle of the arrows, so they never run off the drawing.
    if (smal) AH.attr(aSail.el.querySelector('text'), { x: Math.min(zp[0] + 12, VB[0] + VB[2] - 84), y: zp[1] - 16, 'text-anchor': 'start' });
    else AH.attr(aSail.el.querySelector('text'), { x: zp[0] + L / 2 + 8, y: zp[1] - 16, 'text-anchor': 'middle' });
    AH.attr(aLat.el.querySelector('text'), { x: Math.min(lp[0], zw[0]) - 12, y: lp[1] - 16, 'text-anchor': 'end' });
    aSail.show(L > 2); aLat.show(L > 2);

    // Vertical forces: zwaartekracht at Zw, drijfkracht at D.
    const kV = (smal ? 0.02 : 0.03) * Math.min(1, 300 / M);     // a heavy boat gets shorter arrows, so they fit
    aG.set(zw, [zw[0], zw[1] + W * kV]);
    aB.set(d, [d[0], d[1] - W * kV]);
    // Labels just past the tips: below the zwaartekracht, above the drijfkracht.
    AH.attr(aG.el.querySelector('text'), { x: aG.to[0], y: aG.to[1] + 14, 'text-anchor': (smal ? zw[0] > -75 : right) ? 'end' : 'start' });
    AH.attr(aB.el.querySelector('text'), { x: aB.to[0], y: aB.to[1] - 14, 'text-anchor': right ? 'start' : 'end' });

    // Werklijnen.
    AH.attr(wlZp, { x1: VB[0], x2: VB[0] + VB[2], y1: zp[1], y2: zp[1] });
    AH.attr(wlLp, { x1: VB[0], x2: VB[0] + VB[2], y1: lp[1], y2: lp[1] });
    AH.attr(wlZw, { x1: zw[0], x2: zw[0], y1: -150, y2: VB[1] + VB[3] });
    AH.attr(wlD, { x1: d[0], x2: d[0], y1: -150, y2: VB[1] + VB[3] });
    [wlZp, wlLp].forEach((l) => { l.style.display = L > 2 ? '' : 'none'; });

    // Arm of the hellend koppel: vertical bracket on the left.
    const bx = smal ? VB[0] + 10 : -284;
    AH.attr(armH.l, { d: `M${bx - 6} ${zp[1]}H${bx + 6}M${bx} ${zp[1]}V${lp[1]}M${bx - 6} ${lp[1]}H${bx + 6}` });
    AH.attr(armH.t, { x: bx + 10, y: smal ? zp[1] + 18 : (zp[1] + lp[1]) / 2, 'text-anchor': 'start' });
    armH.t.textContent = `arm ${AH.fmt(st.armH, 1)} m`;
    armH.g.style.display = L > 2 ? '' : 'none';

    // Arm of the oprichtend koppel: horizontal bracket below the boat.
    const by = smal ? 80 : 96;
    AH.attr(armO.l, { d: `M${zw[0]} ${by - 6}V${by + 6}M${zw[0]} ${by}H${d[0]}M${d[0]} ${by - 6}V${by + 6}` });
    AH.attr(armO.t, { x: (zw[0] + d[0]) / 2, y: by + 17 });
    armO.t.textContent = `arm ${AH.fmt(Math.abs(st.armO), 2)} m`;
    armO.g.style.display = Math.abs(st.armO) * S > 1.5 ? '' : 'none';

    // Couples as curved arrows: hellend turns clockwise, oprichtend counter-clockwise (when it rights).
    const cH = smal ? [146, zp[1] + 50] : [-135, (zp[1] + lp[1]) / 2];
    arcH.set(cH, smal ? 26 : 34, 300, 420).show(L > 2);
    AH.attr(arcHTxt, { x: cH[0], y: cH[1] + (smal ? 6 : 12) }); arcHTxt.style.display = L > 2 ? '' : 'none';
    const cO = smal ? [146, 52] : [(zw[0] + d[0]) / 2 + 150, 52];
    const sgn = Math.sign(st.opr) || 1;
    arcO.set(cO, smal ? 24 : 30, sgn > 0 ? 60 : -60, sgn > 0 ? -60 : 60).show(Math.abs(st.opr) > 20);
    AH.attr(arcOTxt, { x: cO[0], y: cO[1] + 12 }); arcOTxt.style.display = Math.abs(st.opr) > 20 ? '' : 'none';

    // Verdict.
    const settled = Math.abs(omega) < 0.02 && Math.abs(st.net) < 60;
    if (!settled) verdict.set(st.net > 0 ? 'Hellend koppel groter: de boot helt verder…' : 'Oprichtend koppel groter: de boot komt terug…');
    else if (heel < -3) verdict.set('De boot helt naar loef. Ga meer naar binnen zitten.', 'bad');
    else if (BT.cat && f.submerged.filter((q) => Math.abs(AHM.polyArea(q)) > 0.004).length < 2 && heel > 0) verdict.set('Evenwicht op één romp: de loefromp is uit het water. Meer wind en hij gaat om.', 'bad');
    else if (heel > 30) verdict.set(BT.key === 'polyvalk' ? 'Evenwicht, maar wel veel helling. Vier de schoot!' : 'Evenwicht, maar wel veel helling. Hang uit!', 'bad');
    else verdict.set('Evenwicht: hellend koppel = oprichtend koppel.', 'good');
  }

  const restart = () => {
    if (capsized) { capsized = 0; heel = 0; omega = 0; }
    D.drawCrew(crew.value);
    if (AH.reduceMotion) settle();
    draw();
  };
  wind.on(restart);
  crew.on(restart);

  settle();     // start in equilibrium, so the first picture is meaningful
  AH.indeling(stage, (n) => {
    smal = n;
    ({ VB, S } = LAYOUTS[n ? 'smal' : 'breed']);
    D = teken();
    D.drawCrew(crew.value);
    draw();
  });
  if (!AH.reduceMotion) AH.loop(root, (dt) => { step(dt); draw(); });
});
