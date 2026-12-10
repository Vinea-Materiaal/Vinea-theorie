/* 8.2 Trim: where the crew sits changes the trim, the wetted surface and the resistance. */
AH.viz('v8-2', ({ root, stage, controls }) => {
  const { C, V, RAD } = AH;
  const W = 600, H = 470;
  const S = 46;                 // pixels per metre
  const WL = 318;               // screen y of the water surface
  const XCF = -0.25;            // centre of flotation (m, + = forward of the middle)
  const CF = [300, WL];         // screen position of the centre of flotation
  const DRAW = 2;               // the trim angle is drawn twice as large
  /*
   * The boat of the site, roughly: the drawing stays the dinghy, but the numbers change. The
   * Topaz shows the Vago: the lesson is about the transom of a dinghy.
   *   pitch  pitch stiffness compared with the Vago: the long, wide Polyvalk much stiffer (the
   *          crew moves it little)
   *   sail   sail moment (bigger sails push the bow down harder)
   */
  const BT = AHM.BOATS[AH.boatFor(['vago', 'polyvalk'])];   // the lesson is about a transom
  AH.boatNote(root, BT.key, 'een catamaran heeft geen brede spiegel die sleept. Zijn smalle boegen duiken wel onder bij veel wind.');
  const PER = { vago: { pitch: 1, sail: 1 }, polyvalk: { pitch: 3, sail: 1.5 } }[BT.key];
  const MC = BT.crew;           // crew mass, kg
  const XN = -0.4;              // crew position where the boat floats level without wind
  const KP = 815 / RAD * PER.pitch;   // pitch stiffness ρ·g·I_L of the waterplane, Nm per radian
  const WIND = {
    weinig: { kn: 2.5, label: 'weinig wind' },
    veel: { kn: 9, label: 'veel wind' },
  };

  /* ---------- Hull geometry (same as AH.boatSide, metres, y down) ---------- */
  const L2 = AH.BOAT.length / 2, F = AH.BOAT.freeboard, D = AH.BOAT.draft;
  const hullPoly = [[-L2, -F + 0.05], [L2, -F - 0.08], [L2 - 0.15, -0.1], [L2 - 0.6, D * 0.7], [L2 - 1.6, D], [-L2 + 0.6, D * 0.9], [-L2, D * 0.1]];
  const bottom = hullPoly.slice(2);    // from the bow along the keel line to the transom
  const yBottom = (x) => {
    for (let i = 0; i < bottom.length - 1; i++) {
      const a = bottom[i], b = bottom[i + 1];
      if (x <= a[0] && x >= b[0]) return a[1] + (b[1] - a[1]) * (a[0] - x) / (a[0] - b[0]);
    }
    return -1;
  };
  const topSide = AH.hullTop().slice(0, 31);       // [halfBeam, y] with y from bow (-) to stern (+)
  const halfBeam = (x) => {
    const y = -x;
    for (let i = 0; i < 30; i++) {
      const a = topSide[i], b = topSide[i + 1];
      if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
    }
    return 0;
  };
  // Wetted surface (relative) at a trim angle th (rad, + = bow down), rotating about the CF.
  // Each station adds its wetted girth: wide where the hull is wide and immersed.
  function wetRaw(th) {
    let sum = 0;
    const n = 60, dx = 4.45 / n;
    for (let i = 0; i < n; i++) {
      const x = -L2 + (i + 0.5) * dx;
      const z = yBottom(x) + (x - XCF) * Math.tan(th);
      if (z > 0) sum += (2 * halfBeam(x) * Math.sqrt(Math.min(1, z / 0.18)) + 2 * Math.max(0, z - 0.18)) * dx;
    }
    return sum;
  }
  const wet0 = wetRaw(0);

  /* ---------- Cross-section for the heel inset ---------- */
  // A flatter section than AH.hullSection (which is nearly round, so heel would not change its
  // wetted girth). Hard bilges like most modern dinghies, same beam and freeboard.
  const secHalf = [[0.9, -0.45], [0.86, -0.1], [0.8, 0.03], [0.55, 0.1], [0.25, 0.14], [0, 0.16]];
  const section = secHalf.concat(secHalf.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
  const secArea = Math.abs(AHM.polyArea(AHM.clipBelow(section, 0)));
  function heelFloat(heel) {
    const f = AHM.floatSections([section], heel, secArea, [0, -0.1]);
    const p = f.submerged[0] || [];
    // Wetted girth: the submerged outline without the waterline itself.
    const edges = [];
    let girth = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      if (Math.abs(a[1]) < 1e-6 && Math.abs(b[1]) < 1e-6) continue;
      edges.push([a, b]);
      girth += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    return { f, edges, girth };
  }
  const girth0 = heelFloat(0).girth;

  /*
   * Resistance at a crew position, wind setting and heel. The boat sails at a fixed speed per
   * wind setting; the drive of the sails equals the resistance and, acting high up, pushes
   * the bow down. Simplified on purpose:
   *  - hull: AHM.hullResistance with the wetted surface from the trim and heel above;
   *  - spiegel sleept: an immersed transom at low speed drags a turbulent wake (pressure drag);
   *    at high speed the water leaves the transom cleanly, so this drops away;
   *  - boeg duikt: bow-down trim makes the bow plough, more so at speed.
   */
  function solve(xc, windKey, heel) {
    const v = WIND[windKey].kn * AHM.KN;
    const fn = v / Math.sqrt(AHM.G * AHM.P.lwl);
    const heelFactor = heelFloat(heel).girth / girth0;
    let th = 0, R = 0, out = null;
    for (let it = 0; it < 14; it++) {
      const mSail = R * (AHM.P.zpHeight + 0.15) * PER.sail;
      th = (MC * AHM.G * (xc - XN) + mSail) / KP;
      const wetted = AHM.P.wetted * (wetRaw(th) / wet0) * heelFactor;
      const dT = Math.max(0, D * 0.1 + (-L2 - XCF) * Math.tan(th));     // transom depth
      const ct = 0.25 * (1 - smooth((fn - 0.3) / 0.25));
      const transom = 0.5 * AHM.RHO_WATER * v * v * (2 * halfBeam(-L2 + 0.01) * 0.85 * dT) * ct;
      const h = AHM.hullResistance(v, { wetted, trim: th / RAD });
      const thd = th / RAD;
      const td = Math.min(thd, 6);
      const dig = td > 0 ? h.wave * 0.035 * td * td + 0.12 * h.friction * Math.pow(Math.max(0, td - 1), 2) : 0;
      // Relaxed update: the drive (= resistance) feeds back into the trim.
      R = it ? 0.5 * (R + h.total + transom + dig) : h.total + transom + dig;
      out = { th, R, wetted, dT, transom, dig, friction: h.friction, wave: h.wave, mSail, v };
    }
    return out;
  }
  function smooth(x) { const t = AH.clamp(x, 0, 1); return t * t * (3 - 2 * t); }

  /* ---------- Drawing ---------- */
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Zijaanzicht van de boot met de bemanning, het nat oppervlak en een weerstandsmeter' });
  AH.el('rect', { x: 0, y: 0, width: W, height: WL, class: 'sky' }, s);
  const grad = AH.el('linearGradient', { id: 'v82-water', x1: 0, y1: 0, x2: 0, y2: 1 }, AH.el('defs', {}, s));
  AH.el('stop', { offset: 0, 'stop-color': C.water }, grad);
  AH.el('stop', { offset: 1, 'stop-color': C.waterDeep }, grad);
  AH.el('rect', { x: 0, y: WL, width: W, height: H - WL, fill: 'url(#v82-water)' }, s);
  const streakG = AH.el('g', { stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.7 }, s);
  const eddyG = AH.el('g', { fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, s);

  const boatG = AH.el('g', {}, s);
  const boatInner = AH.el('g', { transform: `translate(${-XCF * S} 0)` }, boatG);
  const boat = AH.boatSide(boatInner, { s: S });
  boat.set({ zwaard: BT.foil.movable ? 1 : 0 });
  // Forces as in the presentation: voortstuwing high in the sail, weerstand at the waterline.
  const fG = AH.el('g', {}, boatInner);
  const aDrive = AH.arrow(fG, { color: C.kracht, width: 4, label: 'voortstuwing', side: -1, labelGap: 13 });
  const aRes = AH.arrow(fG, { color: C.kracht, width: 4, label: 'weerstand', side: 1, labelGap: 14 });
  // Crew: two people sitting on the side deck.
  const crewG = AH.el('g', {}, boatInner);
  function person(parent, cls) {
    const g = AH.el('g', { class: cls }, parent);
    AH.el('path', { d: `M0 ${-0.45 * S}L${-0.05 * S} ${-1.05 * S}`, stroke: '#2b4a7a', 'stroke-width': 0.3 * S, 'stroke-linecap': 'round' }, g);
    AH.el('path', { d: `M0 ${-0.47 * S}L${0.38 * S} ${-0.5 * S}`, stroke: '#3b5f99', 'stroke-width': 0.17 * S, 'stroke-linecap': 'round' }, g);
    AH.el('circle', { cx: -0.06 * S, cy: -1.33 * S, r: 0.15 * S, fill: '#f2c29b', stroke: C.hullLine, 'stroke-width': 1.5 }, g);
    return g;
  }
  const p1 = person(crewG, 'p1');
  const p2 = person(crewG, 'p2');
  const grip = AH.el('rect', { y: -1.6 * S, width: 1.4 * S, height: 1.25 * S, x: 0, fill: '#000', 'fill-opacity': 0, rx: 10 }, crewG);
  const gripHint = AH.el('g', {}, crewG);
  const hintL = AH.el('polygon', { fill: C.title }, gripHint);
  const hintR = AH.el('polygon', { fill: C.title }, gripHint);

  // Wetted part of the hull, drawn in the earth frame on top of the hull.
  const wetPath = AH.el('path', { fill: C.lp, 'fill-opacity': 0.35, stroke: C.lp, 'stroke-width': 3, 'stroke-linejoin': 'round' }, s);
  const surface = AH.el('line', { x1: 0, x2: W, y1: WL, y2: WL, stroke: '#5aa9d6', 'stroke-width': 2 }, s);
  const sprayG = AH.el('g', {}, s);
  const wetLbl = AH.text(s, 0, 0, 'nat oppervlak', { fill: C.lp });
  const sternLbl = AH.text(s, 0, 0, 'spiegel sleept', { fill: C.kracht });
  const bowLbl = AH.text(s, 0, 0, 'boeg duikt', { fill: C.kracht });
  AH.text(s, W - 10, 18, `hoek ${DRAW}× getekend`, { cls: 'lbl small', fill: C.muted, anchor: 'end' });

  // Resistance meter.
  const M = { x: 100, y: 418, w: 400, h: 16 };
  const meter = AH.el('g', {}, s);
  AH.el('rect', { x: M.x - 92, y: M.y - 30, width: M.w + 184, height: 64, rx: 10, fill: '#fff', 'fill-opacity': 0.85 }, meter);
  AH.text(meter, M.x - 10, M.y + M.h / 2, 'weerstand', { fill: C.kracht, anchor: 'end' });
  AH.el('rect', { x: M.x, y: M.y, width: M.w, height: M.h, rx: 8, fill: '#e7edf4' }, meter);
  const bar = AH.el('rect', { x: M.x, y: M.y, height: M.h, rx: 8, fill: C.kracht }, meter);
  const best = AH.el('g', {}, meter);
  AH.el('line', { x1: 0, x2: 0, y1: -6, y2: M.h + 6, stroke: C.vaart, 'stroke-width': 3 }, best);
  AH.text(best, 0, -14, 'beste plek', { cls: 'lbl small', fill: C.vaart });
  const barTxt = AH.text(meter, 0, M.y + M.h / 2, '', { anchor: 'start' });

  // Heel inset (rear view).
  const IN = { x: 10, y: 10, w: 168, h: 150, s: 66 };
  const inset = AH.el('g', { transform: `translate(${IN.x} ${IN.y})` }, s);
  AH.el('rect', { width: IN.w, height: IN.h, rx: 10, fill: '#fff', stroke: C.muted, 'stroke-opacity': 0.35 }, inset);
  AH.text(inset, 10, 15, 'achteraanzicht', { cls: 'lbl small', fill: C.muted, anchor: 'start' });
  const iw = AH.el('g', { transform: `translate(${IN.w / 2} 92)` }, inset);
  AH.el('rect', { x: -IN.w / 2 + 6, y: 0, width: IN.w - 12, height: 52, fill: C.water, rx: 0 }, iw);
  const iHull = AH.el('path', { fill: C.hull, stroke: C.hullLine, 'stroke-width': 2, 'stroke-linejoin': 'round' }, iw);
  const iMast = AH.el('line', { stroke: C.hullLine, 'stroke-width': 3 }, iw);
  const iWet = AH.el('path', { fill: 'none', stroke: C.lp, 'stroke-width': 5, 'stroke-linecap': 'round' }, iw);
  AH.el('line', { x1: -IN.w / 2 + 6, x2: IN.w / 2 - 6, y1: 0, y2: 0, stroke: '#5aa9d6', 'stroke-width': 1.5 }, iw);
  const iTxt = AH.text(inset, IN.w / 2, IN.h - 12, '', { cls: 'lbl small', fill: C.lp });

  /* ---------- Controls ---------- */
  const wind = AH.choice(controls, { label: 'Wind', options: [{ value: 'weinig', label: 'weinig wind' }, { value: 'veel', label: 'veel wind' }], value: 'weinig' });
  const crew = AH.slider(controls, { label: 'Bemanning', min: -1.9, max: 0.7, step: 0.05, value: XN, fmt: (v) => Math.abs(v) < 0.025 ? 'midden' : `${AH.fmt(Math.abs(v), 1)} m ${v > 0 ? 'naar voren' : 'naar achteren'}` });
  const heel = AH.slider(controls, { label: 'Helling', min: 0, max: 25, step: 1, value: 0, fmt: (v) => `${v}°` });
  const out = AH.readouts(controls);
  const rTrim = out.add('Trim');
  const rWet = out.add('Nat oppervlak', C.lp);
  const rRes = out.add('Weerstand', C.kracht);
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[C.lp, 'nat oppervlak'], [C.kracht, 'krachten']]);

  /* ---------- Update ---------- */
  const streaks = [];
  for (let i = 0; i < 18; i++) streaks.push({ x: Math.random() * W, y: WL + 70 + Math.random() * 120, e: AH.el('line', {}, streakG) });
  let speedPx = 0;

  // Crew drag: the grip follows the pointer along the boat.
  let grabOff = 0;
  AH.drag(grip, s, (p) => {
    const x = AH.clamp(p[0] / S - grabOff, crew.input.min, crew.input.max);
    crew.value = Math.round(x / 0.05) * 0.05;
    update();
  }, { space: boatInner, onStart: (p) => { grabOff = p[0] / S - crew.value; } });

  function rangeFor(windKey, h) {
    let lo = Infinity, hi = 0, bestX = 0;
    for (let x = -1.9; x <= 0.7001; x += 0.05) {
      const r = solve(x, windKey, h).R;
      if (r < lo) { lo = r; bestX = x; }
      hi = Math.max(hi, r);
    }
    return { lo, hi, bestX };
  }
  let rangeKey = '', range = null;

  function update() {
    const xc = crew.value, wk = wind.value, h = heel.value;
    const r = solve(xc, wk, h);
    const k = `${wk}|${h}`;
    if (k !== rangeKey) { range = rangeFor(wk, h); rangeKey = k; }
    const thd = r.th / RAD;
    const ang = thd * DRAW;

    AH.attr(boatG, { transform: `translate(${CF[0]} ${CF[1]}) rotate(${ang.toFixed(2)})` });
    // Crew: helmsman aft, crew in front.
    AH.attr(p1, { transform: `translate(${(xc + 0.32) * S} 0)` });
    AH.attr(p2, { transform: `translate(${(xc - 0.38) * S} 0)` });
    AH.attr(grip, { x: (xc - 0.7) * S });
    const hy = -0.25 * S;
    AH.attr(hintL, { points: AH.pts([[(xc - 0.82) * S, hy], [(xc - 0.68) * S, hy - 7], [(xc - 0.68) * S, hy + 7]]) });
    AH.attr(hintR, { points: AH.pts([[(xc + 0.82) * S, hy], [(xc + 0.68) * S, hy - 7], [(xc + 0.68) * S, hy + 7]]) });

    // Forces: length grows with the square root, so both wind settings stay readable.
    const len = 4 * Math.sqrt(r.R);
    const zp = [0.35 * S, -AHM.P.zpHeight * S];
    aDrive.set(zp, V.add(zp, [len, 0]));
    const wr = [-0.2 * S, 0.33 * S];
    aRes.set(wr, V.add(wr, [-len, 0]));

    // Wetted part: hull outline in the earth frame (drawn angle), below the waterline.
    const toEarth = (p) => V.add(V.rot([(p[0] - XCF) * S, p[1] * S], ang), [0, 0]);
    const earth = hullPoly.map(toEarth);
    const wet = AHM.clipBelow(earth, 0).map((p) => V.add(p, CF));
    AH.attr(wetPath, { d: wet.length > 2 ? AH.pathD(wet, true) : '' });
    const cx = wet.reduce((a, p) => a + p[0], 0) / Math.max(1, wet.length);
    AH.attr(wetLbl, { x: cx + 110, y: WL + 30 });

    // Transom and bow.
    const transom = V.add(toEarth([-L2, D * 0.1]), CF);
    const stem = V.add(toEarth([L2 - 0.15, -0.1]), CF);
    eddyG.textContent = '';
    sprayG.textContent = '';
    const drags = r.transom > 0.6;
    sternLbl.style.display = drags ? '' : 'none';
    if (drags) {
      const n = Math.min(5, 1 + Math.floor(r.transom / 3));
      for (let i = 0; i < n; i++) {
        const c = [transom[0] - 14 - i * 17, WL + 6 + (i % 2) * 7];
        const rr = 6 + (i % 3) * 2;
        AH.el('path', { d: `M${c[0] + rr} ${c[1]}A${rr} ${rr} 0 1 1 ${c[0]} ${c[1] - rr}A${rr * 0.6} ${rr * 0.6} 0 1 1 ${c[0] - rr * 0.3} ${c[1] + rr * 0.3}`, opacity: 0.9 - i * 0.12 }, eddyG);
      }
      AH.attr(sternLbl, { x: transom[0] - 60, y: WL + 40 });
    }
    const dives = r.dig > Math.max(1.5, 0.04 * r.R);
    bowLbl.style.display = dives ? '' : 'none';
    if (dives) {
      const big = AH.clamp(r.dig / (0.3 * r.R), 0.3, 1);
      const b = [stem[0] + 4, WL];
      AH.el('path', { d: `M${b[0] - 30} ${b[1]}Q${b[0] - 8} ${b[1] - 26 * big} ${b[0] + 18 * big} ${b[1] - 34 * big}Q${b[0] + 8} ${b[1] - 12 * big} ${b[0] + 34 * big} ${b[1]}Z`, fill: '#fff', stroke: '#5aa9d6', 'stroke-width': 1.5 }, sprayG);
      for (let i = 0; i < 5; i++) AH.el('circle', { cx: b[0] + 10 + i * 8 * big, cy: b[1] - 30 * big - (i % 2) * 8, r: 2 + (i % 2), fill: '#fff', stroke: '#5aa9d6' }, sprayG);
      AH.attr(bowLbl, { x: Math.min(stem[0] + 50, W - 46), y: WL - 48 });
    }

    // Meter.
    const max = Math.min(range.hi * 1.05, range.lo * 2.2);
    const wBar = M.w * AH.clamp(r.R / max, 0, 1);
    AH.attr(bar, { width: Math.max(M.h, wBar) });
    AH.attr(best, { transform: `translate(${M.x + M.w * range.lo / max} ${M.y})` });
    AH.attr(barTxt, { x: M.x + Math.max(M.h, wBar) + 8 });
    barTxt.textContent = `${Math.round(r.R)} N`;
    if (M.x + wBar + 60 > M.x + M.w + 90) AH.attr(barTxt, { x: M.x + wBar - 8, 'text-anchor': 'end', fill: '#fff' });
    else AH.attr(barTxt, { 'text-anchor': 'start', fill: C.fg });

    // Inset.
    const hf = heelFloat(h);
    AH.attr(iHull, { d: AH.pathD(hf.f.rotated[0].map((p) => V.mul(p, IN.s)), true) });
    const mastBase = V.mul(V.sub(AHM.rotPt([0, -0.45], h), [0, hf.f.waterline]), IN.s);
    const mastTop = V.mul(V.sub(AHM.rotPt([0, -0.95], h), [0, hf.f.waterline]), IN.s);
    AH.attr(iMast, { x1: mastBase[0], y1: mastBase[1], x2: mastTop[0], y2: mastTop[1] });
    AH.attr(iWet, { d: hf.edges.map(([a, b]) => `M${a[0] * IN.s} ${a[1] * IN.s}L${b[0] * IN.s} ${b[1] * IN.s}`).join('') });
    const gPct = Math.round((hf.girth / girth0 - 1) * 100);
    iTxt.textContent = gPct === 0 ? 'nat oppervlak: 100%' : `nat oppervlak: ${100 + gPct}%`;

    // Readouts.
    rTrim.set(Math.abs(thd) < 0.1 ? 'vlak' : `${AH.fmt(Math.abs(thd), 1)}° ${thd > 0 ? 'boeg omlaag' : 'spiegel omlaag'}`);
    rWet.set(`${AH.fmt(r.wetted, 2)} m²`);
    rRes.set(`${Math.round(r.R)} N`);

    const nearBest = r.R <= range.lo * 1.015 + 0.4;
    if (wk === 'weinig') {
      if (drags) verdict.set('De spiegel sleept door het water. Zet de bemanning naar voren.', 'bad');
      else if (nearBest) verdict.set(h > 3 && h <= 15 ? 'Goed: spiegel vrij en een beetje helling. Weinig nat oppervlak.' : 'Goed: de spiegel is vrij, weinig nat oppervlak.', 'good');
      else if (dives) verdict.set('Te ver naar voren: de boeg duikt in het water.', 'bad');
      else verdict.set('Bijna: zoek de plek met de minste weerstand.', '');
    } else {
      if (dives) verdict.set('De boeg duikt: het zeil duwt de neus omlaag. Zet de bemanning naar achteren.', 'bad');
      else if (nearBest) verdict.set(h > 8 ? 'Goede trim. Maar houd de boot vlak: helling kost zeilkracht.' : 'Goed: de boeg blijft vrij, de boot vaart vlak.', 'good');
      else verdict.set('Iets te ver naar achteren. De spiegel remt een beetje.', '');
    }
    speedPx = r.v * S * 0.6;
  }

  function moveStreaks(dt) {
    for (const it of streaks) {
      it.x -= speedPx * dt;
      if (it.x < -30) it.x += W + 60;
      const len = 6 + speedPx * 0.05;
      AH.attr(it.e, { x1: it.x, y1: it.y, x2: it.x + len, y2: it.y });
    }
  }

  [wind, crew, heel].forEach((c) => c.on(update));
  update();
  moveStreaks(0);
  if (!AH.reduceMotion) AH.loop(root, (dt) => moveStreaks(dt));
});
