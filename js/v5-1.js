/*
 * 5.1 Boot in balans: the boat speeds up until voortstuwing = weerstand. The speed is integrated in
 * time (m·dv/dt = voortstuwing − weerstand) with the same recipe as AHM.equilibrium, and every
 * course you sail fills in a polar diagram.
 */
AH.viz('v5-1', ({ root, stage, controls }) => {
  const { C, V, BOAT } = AH;
  const { KN, P } = AHM;
  const S = 40;                       // pixels per metre (boat)
  const PXN = 0.2;                    // pixels per newton
  let MAXF = 210;
  const PXW = 4.6;                    // pixels per knot for the small wind triangle
  const O = [0, -10];                 // boat centre
  // Wide screens: roomy drawing. Phones: cropped closer around the boat so the text stays readable.
  const LAYOUTS = {
    wide: { box: [-300, -300, 600, 655], maxF: 210, bx: -150, bw: 330 },
    narrow: { box: [-200, -235, 400, 525], maxF: 150, bx: -62, bw: 180 },
  };
  let box = LAYOUTS.wide.box, BX = -150, BW = 330, mode = '';
  const RAD = AH.RAD;
  // Boom-side sign convention of AH.sailCurve (read it rather than assume it).
  const STB = AH.sailCurve([0, 0], 10, 1, 0)[12][0] > 0 ? 1 : -1;

  const s = AH.svg(stage, { viewBox: box, label: 'Bovenaanzicht van de boot met de wind van boven, de zeilkracht, de weerstand en de lateraalkracht' });
  const bg = AH.el('rect', { fill: C.water }, s);

  // No-go zone: courses where the model finds no speed.
  const nogo = AH.el('path', { fill: '#ffd9d9', 'fill-opacity': 0.75, stroke: C.kracht, 'stroke-opacity': 0.5, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, s);
  const nogoLbl = AH.text(s, 0, -190, 'in de wind', { fill: C.kracht });

  // Water specks and the wake move past the boat.
  const specksG = AH.el('g', { opacity: 0.75 }, s);
  const specks = [];
  for (let i = 0; i < 60; i++) {
    specks.push({ x: box[0] + Math.random() * box[2], y: box[1] + Math.random() * 520, e: AH.el('line', { stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, specksG) });
  }
  const wake = AH.el('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': 0.6, 'stroke-width': 12, 'stroke-linecap': 'round' }, s);

  const windLbl = AH.text(s, 0, 0, 'wind', { fill: C.werkelijk, cls: 'lbl big' });
  const windArrow = AH.arrow(s, { color: C.werkelijk, width: 5 });

  // Boat and drag handle at the bow.
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: S });
  const windG = AH.el('g', {}, s);
  const wTrue = AH.arrow(windG, { color: C.werkelijk, width: 3.5, head: 10 });
  const wBoat = AH.arrow(windG, { color: C.vaart, width: 3.5, head: 10 });
  const wApp = AH.arrow(windG, { color: C.schijn, width: 3.5, head: 10 });

  const forceG = AH.el('g', {}, s);
  const guides = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-width': 1.2, 'stroke-dasharray': '2 4', opacity: 0.55 }, forceG);
  const aDrive = AH.arrow(forceG, { color: C.krachtLicht, width: 4 });
  const aSide = AH.arrow(forceG, { color: C.krachtLicht, width: 4 });
  const aSail = AH.arrow(forceG, { color: C.kracht, width: 5 });
  const aRes = AH.arrow(forceG, { color: C.kracht, width: 5 });
  const aLat = AH.arrow(forceG, { color: C.kracht, width: 5 });
  // Labels sit just beyond the tip of each arrow, so they do not cover each other.
  const lbl = (str) => AH.text(forceG, 0, 0, str, { fill: C.kracht });
  const lDrive = lbl('voortstuwing'), lSide = lbl('dwarskracht'), lSail = lbl('zeilkracht'), lRes = lbl('weerstand'), lLat = lbl('lateraalkracht');
  function tipLabel(t, a, gap = 12) {
    const d = V.sub(a.to, a.from), L = V.len(d);
    if (L < 20 || a.el.style.display === 'none') { t.style.display = 'none'; return; }
    t.style.display = '';
    const u = V.mul(d, 1 / L);
    const p = V.add(a.to, V.mul(u, gap));
    AH.attr(t, { x: p[0], y: p[1] + u[1] * 6, 'text-anchor': u[0] > 0.35 ? 'start' : u[0] < -0.35 ? 'end' : 'middle' });
    keepInside(t);
  }
  // Shifts a label sideways so it stays inside the drawing.
  function keepInside(t) {
    let b;
    try { b = t.getBBox(); } catch (e) { return; }
    if (!b.width) return;
    const x = +t.getAttribute('x'), lo = box[0] + 6, hi = box[0] + box[2] - 6;
    if (b.x < lo) t.setAttribute('x', x + lo - b.x);
    else if (b.x + b.width > hi) t.setAttribute('x', x - (b.x + b.width - hi));
  }
  const lpPt = AH.point(forceG, { label: 'Lp', color: C.lp, r: 5, dx: 8, dy: -9 });
  const zpPt = AH.point(forceG, { label: 'Zp', color: C.zp, r: 5, dx: 8, dy: -9 });

  const handle = AH.el('g', { cursor: 'grab' }, s);
  AH.el('circle', { r: 22, fill: '#fff', 'fill-opacity': 0.01 }, handle);
  AH.el('circle', { r: 9, fill: C.title, stroke: '#fff', 'stroke-width': 3 }, handle);
  const speedLbl = AH.text(s, 0, 0, '', { fill: C.vaart, cls: 'lbl big', anchor: 'start' });
  speedLbl.style.fontSize = '24px';

  // Balance panel at the bottom: voortstuwing against weerstand.
  const panelG = AH.el('g', {}, s);
  const panelBg = AH.el('rect', { y: -8, height: 90, rx: 12, fill: '#fff', 'fill-opacity': 0.9 }, panelG);
  const tD = AH.text(panelG, 0, 12, 'voortstuwing', { fill: C.kracht, anchor: 'end' });
  const tR = AH.text(panelG, 0, 38, 'weerstand', { fill: C.kracht, anchor: 'end' });
  const barD = AH.el('rect', { y: 3, height: 18, rx: 4, fill: C.kracht }, panelG);
  const barR = AH.el('rect', { y: 29, height: 18, rx: 4, fill: C.kracht, 'fill-opacity': 0.55 }, panelG);
  const valD = AH.text(panelG, 0, 12, '', { fill: C.fg, anchor: 'start', cls: 'lbl small' });
  const valR = AH.text(panelG, 0, 38, '', { fill: C.fg, anchor: 'start', cls: 'lbl small' });
  const netLbl = AH.text(panelG, 0, 64, '', { fill: C.fg });

  let key = null;
  function layout() {
    const m = stage.clientWidth && stage.clientWidth < 520 ? 'narrow' : 'wide';
    if (m === mode) return;
    mode = m;
    const L = LAYOUTS[m];
    box = L.box; MAXF = L.maxF; BX = L.bx; BW = L.bw;
    s.setAttribute('viewBox', box.join(' '));
    AH.attr(bg, { x: box[0], y: box[1], width: box[2], height: box[3] });
    AH.attr(windLbl, { x: 0, y: box[1] + 18 });
    AH.attr(nogoLbl, { y: box[1] + 100 });
    windArrow.set([0, box[1] + 32], [0, box[1] + 66]);
    AH.attr(speedLbl, { x: box[0] + 14, y: box[1] + 24 });
    if (key) AH.attr(key, { transform: `translate(${box[0] + 16} ${box[1] + box[3] - 112})` });
    panelG.setAttribute('transform', `translate(0 ${box[1] + box[3] - 92})`);
    AH.attr(panelBg, { x: box[0] + 8, width: box[2] - 16 });
    AH.attr(tD, { x: BX - 8 }); AH.attr(tR, { x: BX - 8 });
    AH.attr(barD, { x: BX }); AH.attr(barR, { x: BX });
    for (const sp of specks) { sp.x = box[0] + Math.random() * box[2]; sp.y = box[1] + Math.random() * (box[3] - 90); }
    if (f) draw();
  }

  /* ---- Controls: polar diagram first, then the sliders ---- */
  const polarWrap = AH.htmlEl('div', {}, controls);
  const ps = AH.svg(polarWrap, { viewBox: [-160, -150, 320, 300], label: 'Grafiek: bootsnelheid per koers' });
  ps.style.width = '100%';
  ps.style.height = 'auto';
  ps.style.display = 'block';
  const PR = 118;                     // polar radius in px
  const polarBg = AH.el('g', {}, ps);
  const polarNogo = AH.el('path', { fill: C.kracht, 'fill-opacity': 0.12 }, ps);
  const polarCurve = AH.el('path', { fill: 'none', stroke: C.vaart, 'stroke-width': 2.5, 'stroke-linejoin': 'round', opacity: 0.85 }, ps);
  const vmgG = AH.el('g', {}, ps);
  const polarDots = AH.el('g', {}, ps);
  const curLine = AH.el('line', { stroke: C.fg, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, ps);
  const curDot = AH.el('circle', { r: 7, fill: C.title, stroke: '#fff', 'stroke-width': 2.5 }, ps);
  AH.text(ps, -156, -138, 'snelheid per koers', { fill: C.fg, anchor: 'start', cls: 'lbl small' });

  const course = AH.slider(controls, { label: 'Koers t.o.v. de wind', min: -180, max: 180, step: 1, value: 75, fmt: (v) => `${Math.abs(v)}° ${v > 0 && v < 180 ? 'BB' : v < 0 && v > -180 ? 'SB' : ''}`.trim() });
  const boomS = AH.slider(controls, { label: 'Schoot: giekhoek', min: P.minBoom, max: 90, step: 1, value: 40, fmt: (v) => `${v}°` });
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  const bTrim = AH.button(btns, { label: 'schoot goed', secondary: true });
  const bAll = AH.button(btns, { label: 'maak de hele grafiek' });
  const twsS = AH.slider(controls, { label: 'Werkelijke wind', min: 4, max: 20, step: 1, value: 12, fmt: (v) => `${v} kn` });
  const outR = AH.readouts(controls);
  const rSpeed = outR.add('Bootsnelheid', C.vaart);
  const rApp = outR.add('Schijnbare wind', C.schijn);
  const rLee = outR.add('Driftwinkel');
  const say = AH.verdict(controls);
  AH.legend(controls, [[C.kracht, 'krachten'], [C.werkelijk, 'werkelijke wind'], [C.vaart, 'vaartwind'], [C.schijn, 'schijnbare wind']]);

  /* ---- Physics: the recipe of AHM.equilibrium, but integrated in time ---- */
  function forces(tws, twa, v, boom) {
    const aw = AHM.apparent(tws, twa, v);
    const b = boom === 'best' ? AHM.bestBoom(aw.awa) : boom;
    const f = AHM.sailForce(aw.aws, aw.awa, b);
    // The crew cannot hold more than rmMax upright: then the sail is eased (depower).
    const hm = f.side * (P.zpHeight + P.lpDepth);
    const dep = hm > P.rmMax ? P.rmMax / hm : 1;
    const drive = f.drive * dep, side = f.side * dep;
    const lee = AHM.leewayFor(side, v, 1);
    const lat = AHM.lateral(v, Math.min(lee, 30), 1);
    // Windage of hull and crew along the apparent wind.
    const air = 0.5 * AHM.RHO_AIR * aw.aws * aw.aws * P.windage * Math.cos(aw.awa * RAD);
    const hull = AHM.hullResistance(v).total;
    return { drive, side, res: hull + lat.drag + air, lee, aw, boom: b, state: f.state, dep };
  }

  let v = 0;                          // boat speed, m/s
  let auto = true;                    // "schoot goed": keep the boom at AHM.bestBoom
  let calm = 0;                       // seconds the speed has been steady
  let f = null;
  let nogoAngle = 25;
  const visited = new Map();          // signed course bin (5°) -> speed in kn
  let sweep = null;                   // full polar, [twa 0..180] -> kn, for the current wind
  let showAll = false;
  let sweepToken = 0;

  const heading = () => course.value;
  const twaOf = (h) => Math.abs(h);
  // Leeward side: starboard (+1) when the wind comes over port, i.e. the bow is right of the wind.
  const leeSide = (h) => (h >= 0 ? 1 : -1);

  /* ---- Model sweeps for the wind: no-go edge and the full polar ---- */
  function computeSweep() {
    const token = ++sweepToken;
    const tws = twsS.value * KN;
    // No-go edge: smallest course where the equilibrium speed is not ~0 (bisection).
    let lo = 0, hi = 60;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      if (AHM.equilibrium({ tws, twa: mid }).possible) hi = mid; else lo = mid;
    }
    nogoAngle = hi;
    drawNogo();
    // Full polar in small chunks so the page stays smooth.
    const res = [];
    let twa = 0;
    const chunk = () => {
      if (token !== sweepToken) return;
      for (let k = 0; k < 6 && twa <= 180; k++, twa += 5) {
        const e = AHM.equilibrium({ tws, twa });
        res.push([twa, e.possible ? e.bs / KN : 0]);
      }
      if (twa <= 180) setTimeout(chunk, 0);
      else { sweep = res; drawPolar(); }
    };
    sweep = null;
    chunk();
  }

  function drawNogo() {
    const a = nogoAngle, R = 300;
    const p0 = V.add(O, V.mul(V.dir(-a), R)), p1 = V.add(O, V.mul(V.dir(a), R));
    AH.attr(nogo, { d: `M${O[0]} ${O[1]}L${p0[0]} ${p0[1]}A${R} ${R} 0 0 1 ${p1[0]} ${p1[1]}Z` });
    const q0 = V.mul(V.dir(-a), PR), q1 = V.mul(V.dir(a), PR);
    AH.attr(polarNogo, { d: `M0 0L${q0[0]} ${q0[1]}A${PR} ${PR} 0 0 1 ${q1[0]} ${q1[1]}Z` });
  }

  /* ---- Polar diagram ---- */
  let polarMax = 10;
  const PP = (twaSigned, kn) => V.mul(V.dir(twaSigned), (kn / polarMax) * PR);

  function drawPolarGrid() {
    polarBg.textContent = '';
    const step = polarMax > 12 ? 4 : 2;
    for (let k = step; k <= polarMax; k += step) {
      const r = (k / polarMax) * PR;
      AH.el('circle', { r, fill: 'none', stroke: C.muted, 'stroke-opacity': 0.25 }, polarBg);
      AH.text(polarBg, 3, -r + 7, `${k}`, { fill: C.muted, cls: 'lbl small', anchor: 'start' });
    }
    AH.text(polarBg, 3 + (polarMax >= 10 ? 18 : 11), -PR + 7, 'kn', { fill: C.muted, cls: 'lbl small', anchor: 'start' });
    for (const a of [-135, -90, -45, 45, 90, 135, 180]) {
      const e = V.mul(V.dir(a), PR);
      AH.el('line', { x1: 0, y1: 0, x2: e[0], y2: e[1], stroke: C.muted, 'stroke-opacity': 0.18 }, polarBg);
    }
    AH.el('line', { x1: 0, y1: 0, x2: 0, y2: -PR, stroke: C.muted, 'stroke-opacity': 0.18 }, polarBg);
    AH.arrow(polarBg, { color: C.werkelijk, width: 3, head: 9 }).set([0, -PR - 30], [0, -PR - 6]);
    AH.text(polarBg, 10, -PR - 22, 'wind', { fill: C.werkelijk, cls: 'lbl small', anchor: 'start' });
    AH.text(polarBg, -PR - 2, 8, 'SB', { fill: C.muted, cls: 'lbl small', anchor: 'end' });
    AH.text(polarBg, PR + 2, 8, 'BB', { fill: C.muted, cls: 'lbl small', anchor: 'start' });
  }

  function drawPolar() {
    // Scale: from the full sweep if we have it, else from what has been sailed.
    let mx = 0;
    if (sweep) sweep.forEach(([, k]) => { mx = Math.max(mx, k); });
    visited.forEach((k) => { mx = Math.max(mx, k); });
    const nm = Math.max(6, Math.ceil((mx * 1.05) / 2) * 2);
    if (nm !== polarMax || !polarBg.firstChild) { polarMax = nm; drawPolarGrid(); }
    // Full curve (both halves) only after the button.
    if (showAll && sweep) {
      const pts = sweep.map(([a, k]) => PP(a, k));
      const left = sweep.slice().reverse().map(([a, k]) => PP(-a, k));
      AH.attr(polarCurve, { d: AH.pathD(left.concat(pts)) });
      // Best upwind course: most speed towards the wind (VMG).
      let best = null;
      sweep.forEach(([a, k]) => { if (a < 90 && (!best || k * Math.cos(a * RAD) > best[1] * Math.cos(best[0] * RAD))) best = [a, k]; });
      vmgG.textContent = '';
      if (best && best[1] > 0) {
        for (const sg of [-1, 1]) {
          const e = PP(sg * best[0], best[1]);
          AH.el('line', { x1: 0, y1: 0, x2: e[0], y2: e[1], stroke: C.vaart, 'stroke-width': 1.2, 'stroke-dasharray': '2 3', opacity: 0.8 }, vmgG);
          AH.el('line', { x1: e[0] - 7, y1: e[1], x2: e[0] + 7, y2: e[1], stroke: C.vaart, 'stroke-width': 2 }, vmgG);
        }
        const e = PP(best[0], best[1]);
        AH.text(vmgG, e[0] + 9, e[1] - 10, `hoogste koers ${best[0]}°`, { fill: C.vaart, cls: 'lbl small', anchor: 'start' });
      }
    } else {
      AH.attr(polarCurve, { d: '' });
      vmgG.textContent = '';
    }
    polarDots.textContent = '';
    const dots = [];
    visited.forEach((k, a) => dots.push([a, k]));
    for (const [a, k] of dots) {
      if (k <= 0.05) continue;
      const p = PP(a, k);
      AH.el('circle', { cx: p[0], cy: p[1], r: 3.6, fill: C.vaart, stroke: '#fff', 'stroke-width': 1.2 }, polarDots);
    }
  }

  /* ---- Drawing the boat state ---- */
  function draw() {
    const h = heading(), twa = twaOf(h), sg = leeSide(h);
    const fwd = V.dir(h), lee = V.dir(h + 90 * sg);
    const boomAngle = f.boom;
    boat.pose(O, h).set({ sail: STB * sg * boomAngle, jib: STB * sg * Math.min(boomAngle * 0.85, 70), bulge: f.state === 'klappert' ? 0.03 : 0.28, lee: sg });

    // Points: Zp on the boom, Lp at the zwaard.
    const toScr = (pm) => V.add(O, V.rot(V.mul(pm, S), h));
    const boomDir = [sg * Math.sin(boomAngle * RAD), Math.cos(boomAngle * RAD)];
    const zp = toScr(V.add([0, BOAT.mastY], V.mul(boomDir, 0.38 * BOAT.boom)));
    const lp = toScr([0, BOAT.zwaardY]);
    const stern = toScr([0, BOAT.length / 2]);
    zpPt.set(zp);
    lpPt.set(lp);
    // Point labels on the windward side, away from the force arrows.
    const wl0 = V.mul(lee, -16);
    lpPt.labelPos(wl0[0], wl0[1] + 4, wl0[0] < 0 ? 'end' : 'start');
    const wl1 = V.add(V.mul(lee, -14), V.mul(fwd, -10));
    zpPt.labelPos(wl1[0], wl1[1] + 4, wl1[0] < 0 ? 'end' : 'start');

    // Forces.
    const k0 = PXN;
    let sail = V.add(V.mul(fwd, f.drive * k0), V.mul(lee, f.side * k0));
    const k = V.len(sail) > MAXF ? MAXF / V.len(sail) : 1;
    sail = V.mul(sail, k);
    const dV = V.mul(fwd, f.drive * k0 * k), sV = V.mul(lee, f.side * k0 * k);
    aSail.set(zp, V.add(zp, sail));
    aDrive.set(zp, V.add(zp, dV));
    aSide.set(zp, V.add(zp, sV));
    const tip = V.add(zp, sail), dT = V.add(zp, dV), sT = V.add(zp, sV);
    AH.attr(guides, { d: `M${dT[0]} ${dT[1]}L${tip[0]} ${tip[1]}L${sT[0]} ${sT[1]}` });
    const resL = Math.min(f.res * k0 * k, MAXF);
    aRes.set(stern, V.add(stern, V.mul(fwd, -resL)));
    aLat.set(lp, V.add(lp, V.mul(lee, -f.side * k0 * k)));
    // Running before the wind the sail force points (almost) forward: no split needed.
    const split = Math.abs(f.side) * k0 * k > 14;
    aDrive.show(split); aSide.show(split);
    guides.style.display = split ? '' : 'none';
    lSail.textContent = split ? 'zeilkracht' : 'zeilkracht = voortstuwing';
    tipLabel(lDrive, aDrive); tipLabel(lSide, aSide); tipLabel(lSail, aSail);
    tipLabel(lRes, aRes); tipLabel(lLat, aLat);
    lDrive.setAttribute('fill', '#e06666'); lSide.setAttribute('fill', '#e06666');

    // Wind triangle at the mast (2.1 colors): werkelijke wind + vaartwind = schijnbare wind.
    const mast = toScr([0, BOAT.mastY]);
    const tws = twsS.value;
    const w = [0, tws];                               // air moving down the screen, knots
    const bv = V.mul(fwd, v / KN);
    const app = V.sub(w, bv);
    const start = V.sub(mast, V.mul(app, PXW));
    const mid = V.add(start, V.mul(w, PXW));
    wTrue.set(start, mid);
    wBoat.set(mid, mast);
    wApp.set(start, mast);

    // Drag handle at the bow, speed label beside the boat.
    const bow = toScr([0, -BOAT.length / 2 - 0.25]);
    handle.setAttribute('transform', `translate(${bow[0].toFixed(1)} ${bow[1].toFixed(1)})`);
    speedLbl.textContent = `${AH.fmt(v / KN, 1)} kn`;

    // Wake behind the stern, longer when faster; it runs off along the course through the water.
    const leeDeg = Math.min(f.lee, 30) * (v > 0.05 ? 1 : 0);
    const back = V.dir(h + 180 + sg * leeDeg);
    const wl = Math.min(220, 18 * v);
    const we = V.add(stern, V.mul(back, wl));
    AH.attr(wake, { d: wl > 2 ? `M${stern[0]} ${stern[1]}L${we[0]} ${we[1]}` : '' });

    // Balance bars.
    const fmax = Math.max(400, f.drive, f.res) * 1.05;
    AH.attr(barD, { width: Math.max(0, (Math.max(0, f.drive) / fmax) * BW) });
    AH.attr(barR, { width: Math.max(0, (f.res / fmax) * BW) });
    AH.attr(valD, { x: BX + (Math.max(0, f.drive) / fmax) * BW + 6, text: `${Math.round(f.drive)} N` });
    AH.attr(valR, { x: BX + (f.res / fmax) * BW + 6, text: `${Math.round(f.res)} N` });
    const net = f.drive - f.res;
    const steady = calm > 0.6 || (v < 0.03 && net <= 0);
    if (v < 0.03 && net <= 0) AH.attr(netLbl, { text: 'resulterende kracht = 0 → de boot ligt stil', fill: C.kracht });
    else if (steady) AH.attr(netLbl, { text: 'resulterende kracht = 0 → constante snelheid', fill: C.vaart });
    else if (net > 0) AH.attr(netLbl, { text: `resulterende kracht ${Math.round(net)} N → versnellen`, fill: C.fg });
    else AH.attr(netLbl, { text: `resulterende kracht ${Math.round(-net)} N → afremmen`, fill: C.fg });

    // Polar marker.
    const cp = PP(h, v / KN);
    AH.attr(curDot, { cx: cp[0], cy: cp[1] });
    const ce = V.mul(V.dir(h), PR);
    AH.attr(curLine, { x1: 0, y1: 0, x2: ce[0], y2: ce[1] });

    // Readouts and verdict.
    rSpeed.set(`${AH.fmt(v / KN, 1)} kn`);
    rApp.set(`${AH.fmt(f.aw.aws / KN, 1)} kn, ${Math.round(f.aw.awa)}°`);
    rLee.set(v < 0.05 ? '–' : f.lee > 14.05 ? 'boot glijdt weg' : `${Math.round(f.lee)}°`);
    if (twa < nogoAngle && v < 0.15) say.set('In de wind: het zeil klappert en de boot stopt.', 'bad');
    else if (f.state === 'klappert') say.set('Het zeil klappert: trek de schoot aan.', 'bad');
    else if (f.state === 'overtrokken' && f.aw.awa < 100) say.set('Schoot te strak: de stroming scheurt af.', 'bad');
    else if (f.lee > 14.05 && v > 0.05 && !steady && net > 0) say.set('De boot komt op gang. Het zwaard houdt pas goed als er vaart is.', '');
    else if (f.lee > 14.05 && v > 0.05 && !steady) say.set('Weinig vaart: het zwaard houdt nog niet. Even afvallen helpt.', '');
    else if (f.lee > 14.05 && v > 0.05) say.set('Te weinig vaart: de boot drijft weg. Val eerst af om vaart te maken.', 'bad');
    else if (steady) say.set('In balans: voortstuwing = weerstand.', 'good');
    else say.set(net > 0 ? 'De boot versnelt…' : 'De boot remt af…', '');
    bTrim.disabled = auto;
    bTrim.textContent = auto ? 'schoot staat goed' : 'schoot goed';
  }

  /* ---- Time step ---- */
  function step(dt) {
    const tws = twsS.value * KN, h = heading(), twa = twaOf(h);
    // Time runs at 40 % so you can watch the boat speed up.
    const n = 3, h3 = (dt * 0.4) / n;
    let acc = 0;
    for (let i = 0; i < n; i++) {
      f = forces(tws, twa, v, auto ? 'best' : boomS.value);
      acc = (f.drive - f.res) / P.mass;
      v = Math.max(0, v + acc * h3);
    }
    if (auto) boomS.value = Math.round(f.boom);
    calm = Math.abs(acc) < 0.006 ? calm + dt : 0;
    // A course is "sailed" once the boat is in balance there with the zwaard holding.
    if (calm > 0.6 && f.lee <= 14.05) {
      const bin = Math.round(h / 5) * 5;
      const key = bin === -180 ? 180 : bin;
      const kn = v / KN;
      const old = visited.get(key);
      if (old === undefined || Math.abs(old - kn) > 0.05) { visited.set(key, kn); drawPolar(); }
    }
    // Water specks move backwards past the boat.
    const leeDeg = Math.min(f.lee, 30) * (v > 0.05 ? 1 : 0);
    const wv = V.mul(V.dir(h + 180 + leeShift(h) * leeDeg), v * S * 0.8);
    const u = V.norm(wv);
    for (const sp of specks) {
      sp.x += wv[0] * dt; sp.y += wv[1] * dt;
      if (sp.x < box[0]) sp.x += box[2]; if (sp.x > box[0] + box[2]) sp.x -= box[2];
      const H = box[3] - 90;
      if (sp.y < box[1]) sp.y += H; if (sp.y > box[1] + H) sp.y -= H;
      const L = Math.min(10, 2 + v * 3);
      AH.attr(sp.e, { x1: sp.x, y1: sp.y, x2: sp.x - u[0] * L, y2: sp.y - u[1] * L });
    }
    draw();
  }
  const leeShift = (h) => leeSide(h);

  // Without motion: jump straight to the balance on every change.
  function settleNow() {
    const tws = twsS.value * KN, twa = twaOf(heading());
    const e = AHM.equilibrium({ tws, twa, boom: auto ? 'best' : boomS.value });
    v = e.possible ? e.bs : 0;
    f = forces(tws, twa, v, auto ? 'best' : boomS.value);
    if (auto) boomS.value = Math.round(f.boom);
    calm = 1;
    if (e.possible && f.lee <= 14.05) { visited.set(Math.round(heading() / 5) * 5, v / KN); drawPolar(); }
    draw();
  }

  /* ---- Events ---- */
  const changed = () => { calm = 0; if (AH.reduceMotion) settleNow(); };
  course.on(changed);
  boomS.on(() => { auto = false; changed(); });
  bTrim.addEventListener('click', () => { auto = true; changed(); });
  twsS.on(() => { visited.clear(); computeSweep(); drawPolar(); changed(); });
  bAll.addEventListener('click', () => { showAll = true; drawPolar(); });

  AH.drag(handle, s, (p) => {
    const b = V.bearing(V.sub(p, O));
    let hd = Math.round(b > 180 ? b - 360 : b);
    course.value = hd;
    changed();
    if (AH.reduceMotion) return;
    draw();
  });

  // Start: at rest on a halve-wind course, so you see the boat speed up.
  key = AH.flowKey(s, 0, 0, { water: true });
  mode = '';
  layout();
  new ResizeObserver(layout).observe(stage);
  computeSweep();
  f = forces(twsS.value * KN, twaOf(heading()), 0, 'best');
  drawPolar();
  if (AH.reduceMotion) settleNow();
  else {
    draw();
    AH.loop(root, step);
  }
});
