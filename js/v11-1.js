/*
 * 11.1 VMG. Hoog en langzaam, of laag en snel? Left the polar of the chosen boat
 * (wedstrijd.js): the boat speed per angle to the wind, wind from the top. The arrow is the
 * boat speed on the chosen course; its part straight into the wind (or away from it) is the
 * VMG, velocity made good. Right the VMG per course, with the best course aan de wind and voor
 * de wind. Boats: the Laser Vago, the Polyvalk and the Topaz 16 (a cat). The Vago and the
 * Topaz can hoist a gennaker, the Polyvalk can set a spinnaker; the crew sets it wherever it
 * makes the boat faster, and that part of the polar is drawn in the colour of the kite.
 */
AH.viz('v11-1', ({ stage, controls }) => {
  // The boat is the one of the site (the picker at the top of the page).
  const KEY = AHW.KITES[AH.boatKey] ? AH.boatKey : 'vago';
  const { C, V, RAD } = AH;
  const KN = AHM.KN;
  const KITE = '#d6336c';
  const W = 500, H = 470;
  const O = [250, 245], R = 205;                 // polar centre, radius in px for VMAX knots
  let VMAX = 9;
  const pp = (twa, kn) => V.add(O, V.mul(V.dir(twa), kn / VMAX * R));

  // Two drawings: next to each other on a wide screen, one at a time on a phone.
  const pair = AH.htmlEl('div', { class: 'pair' }, stage);
  const s = AH.svg(pair, { viewBox: [0, 0, W, H], label: 'De snelheid van de boot per koers (polar)' });
  const s2 = AH.svg(pair, { viewBox: [0, 0, 400, H], label: 'De snelheid richting de wind (VMG) per koers' });
  AH.panels(stage, [[s, 'Polar'], [s2, 'VMG']]);
  AH.el('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, s);
  AH.el('rect', { x: 0, y: 0, width: 400, height: H, fill: '#fff' }, s2);
  // Rings and spokes; redrawn when the scale changes.
  const grid = AH.el('g', {}, s);
  function drawGrid() {
    grid.textContent = '';
    const step = VMAX > 12 ? 4 : 2;
    for (let k = step; k < VMAX; k += step) {
      AH.el('circle', { cx: O[0], cy: O[1], r: k / VMAX * R, fill: 'none', stroke: C.muted, 'stroke-opacity': 0.25 }, grid);
      if (k > 2) AH.text(grid, O[0] + 4, O[1] - k / VMAX * R - 8, `${k} kn`, { cls: 'lbl small', fill: C.muted, anchor: 'start' });
    }
    for (let a = 0; a <= 180; a += 30) {
      const e = pp(a, VMAX);
      AH.el('line', { x1: O[0], y1: O[1], x2: e[0], y2: e[1], stroke: C.muted, 'stroke-opacity': 0.2 }, grid);
      const l = pp(a, VMAX * 1.08);
      if (a > 0 && a < 180) AH.text(grid, l[0], l[1], `${a}°`, { cls: 'lbl small', fill: C.muted });
    }
  }
  AH.arrow(s, { color: C.werkelijk, width: 5, label: 'wind', side: -1 }).set([O[0], 8], [O[0], 52]);
  const mirror = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-width': 2, opacity: 0.2 }, s);
  const curve = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-width': 3 }, s);
  const kiteCurve = AH.el('path', { fill: 'none', stroke: KITE, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
  const kiteLbl = AH.text(s, W - 12, H - 14, '', { cls: 'lbl small', fill: KITE, anchor: 'end' });
  const bestUp = AH.el('line', { stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '6 5', opacity: 0.6 }, s);
  const bestDown = AH.el('line', { stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '6 5', opacity: 0.6 }, s);
  const proj = AH.el('line', { stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '3 4' }, s);
  const vmgA = AH.arrow(s, { color: C.accent, width: 6, label: 'VMG', side: 1, labelGap: 26 });
  const speedA = AH.arrow(s, { color: C.vaart, width: 5, label: 'snelheid', side: 1, labelAt: 0.8 });
  const boatG = AH.el('g', {}, s);
  const kiteSail = AH.el('path', { fill: KITE, 'fill-opacity': 0.75, stroke: KITE, 'stroke-width': 1.5 });

  // The boat of the site, drawn by AH.boatTop (the Polyvalk longer, the Topaz as a cat).
  const BS = 13;                                 // px per metre
  function makeBoat(key) {
    const g = AH.el('g', {}, boatG);
    return { g, b: AH.boatTop(g, { s: BS, crew: 2, type: key }) };
  }
  const BOATS = { [KEY]: makeBoat(KEY) };
  let boat = BOATS[KEY].b;
  drawGrid();

  // VMG chart; rebuilt when its scale changes.
  const chG = AH.el('g', {}, s2);
  let ch = null, chMax = 0, vmgLine, kiteLine, upDot, downDot, meDot;
  function buildChart(ymax) {
    if (ymax === chMax) return;
    chMax = ymax;
    chG.textContent = '';
    const st = ymax > 8 ? 4 : 2, yt = [];
    for (let y = -ymax; y <= ymax; y += st) yt.push(y);
    ch = AH.chart(chG, { x: 60, y: 40, w: 310, h: 360, xr: [0, 180], yr: [-ymax, ymax], xticks: [0, 45, 90, 135, 180], yticks: yt, xlabel: 'koers: hoek met de wind (°)', ylabel: 'VMG (kn), + = naar de wind toe' });
    vmgLine = ch.line(C.accent);
    kiteLine = ch.line(KITE, { width: 4 });
    upDot = ch.dot(C.vaart, 5); downDot = ch.dot(C.vaart, 5);
    meDot = ch.dot(C.accent, 7);
  }

  /* ---------- Controls ---------- */
  const kiteT = AH.toggle(controls, { label: 'Gennaker hijsen', value: false });
  const kiteLabel = kiteT.el.querySelector('span');
  const windC = AH.choice(controls, { label: 'Wind', value: 'matig', options: Object.entries(AHZ.WINDS).map(([k, w]) => ({ value: k, label: `${w.name} ${w.tws10} kn` })) });
  const twaSl = AH.slider(controls, { label: 'Koers: hoek met de wind', min: 20, max: 180, step: 1, value: 60, fmt: (v) => `${v}°` });
  const out = AH.readouts(controls);
  const rV = out.add('Snelheid', C.vaart);
  const rVmg = out.add('VMG', C.accent);
  const rUp = out.add('Beste koers aan de wind');
  const rDown = out.add('Beste koers voor de wind');
  const rKite = out.add('Gennaker', KITE);
  const verdict = AH.verdict(controls);

  // Scales per boat and kite: the fastest wind sets them, so they stay put when the wind changes.
  function scales(key, kite) {
    let v = 0, vmg = 0;
    for (const k of Object.keys(AHZ.WINDS)) {
      const P = AHW.boatPolar(key, AHW.tws(k), kite);
      v = Math.max(v, ...P.v);
      vmg = Math.max(vmg, P.up.vmg, P.down.vmg);
    }
    return { vmax: Math.max(9, Math.ceil(v / KN + 0.8)), ymax: Math.max(6, 2 * Math.ceil(vmg / KN / 2)) };
  }

  // Path pieces of the polar where the kite is up.
  function kiteRuns(P, map) {
    const runs = [];
    let cur = null;
    for (let t = 20; t <= 180; t++) {
      if (P.kiteOn[t]) { if (!cur) runs.push(cur = []); cur.push(map(t)); } else cur = null;
    }
    return runs.filter((r) => r.length > 1);
  }

  function update() {
    const key = KEY, K = AHW.KITES[key], kite = kiteT.value;
    const kname = K.name[0].toUpperCase() + K.name.slice(1);
    kiteLabel.textContent = key === 'polyvalk' ? 'Spinnaker zetten' : 'Gennaker hijsen';
    rKite.row.firstChild.textContent = kname;
    const sc = scales(key, kite);
    if (sc.vmax !== VMAX) { VMAX = sc.vmax; drawGrid(); }
    buildChart(sc.ymax);

    const w = AHW.tws(windC.value);
    const P = AHW.boatPolar(key, w, kite);
    const kn = (t) => P.at(t) / KN;
    const pts = [], mpts = [], vm = [];
    for (let t = 20; t <= 180; t += 1) { pts.push(pp(t, kn(t))); mpts.push(pp(-t, kn(t))); vm.push([t, kn(t) * Math.cos(t * RAD)]); }
    AH.attr(curve, { d: AH.pathD(pts) });
    AH.attr(mirror, { d: AH.pathD(mpts) });
    AH.attr(kiteCurve, { d: kiteRuns(P, (t) => pp(t, kn(t))).map((r) => AH.pathD(r)).join(' ') });
    vmgLine.set(vm);
    kiteLine.el.setAttribute('d', kiteRuns(P, (t) => [ch.X(t), ch.Y(kn(t) * Math.cos(t * RAD))]).map((r) => AH.pathD(r)).join(' '));
    const kiteFrom = P.kiteOn.indexOf(true);
    kiteLbl.textContent = kite ? (kiteFrom > 0 ? `${K.name} op vanaf ${kiteFrom}°` : `${K.name} helpt hier niet`) : '';

    const up = P.up.vmg / KN, down = P.down.vmg / KN;
    upDot.set(P.up.twa, up);
    downDot.set(P.down.twa, -down);
    AH.attr(bestUp, { x1: O[0] - 30, x2: O[0] + R, y1: O[1] - up / VMAX * R, y2: O[1] - up / VMAX * R });
    AH.attr(bestDown, { x1: O[0] - 30, x2: O[0] + R, y1: O[1] + down / VMAX * R, y2: O[1] + down / VMAX * R });
    // The chosen course.
    const t = twaSl.value, v = kn(t), vmg = v * Math.cos(t * RAD);
    const tip = pp(t, v), foot = [O[0], O[1] - vmg / VMAX * R];
    speedA.set(O, tip);
    AH.attr(proj, { x1: tip[0], y1: tip[1], x2: foot[0], y2: foot[1] });
    if (Math.abs(vmg) > 0.15) vmgA.show(true).set(O, foot).place(0.5, vmg > 0 ? 1 : -1, 26); else vmgA.show(false);
    for (const [k, d] of Object.entries(BOATS)) d.g.style.display = k === key ? '' : 'none';
    boat = BOATS[key].b;
    boat.inner.appendChild(kiteSail);
    AHW.poseBoat(boat, O, t, 0, { w: P.w, v: P.at(t) });
    // On the cat the crew sits on the windward hull.
    if (key === 'topaz') { const sd = t >= 0 ? 1 : -1; boat.crew([[-1.0 * sd, 0.9], [-1.0 * sd, 0.2]]); }
    // The kite: tack on the bowsprit (gennaker) or on the end of the spinnakerboom to windward.
    const kOn = P.kiteOn[Math.round(t)];
    if (kOn) {
      const ka = AHW.kiteAngle(key, P.w, t, P.at(t)) * RAD;
      const tack = key === 'polyvalk' ? [-0.9 * Math.sin(ka), -2.1] : [0, -2.9];
      const clew = V.add(tack, V.mul([Math.sin(ka), Math.cos(ka)], 2.8));
      const mid = V.lerp(tack, clew, 0.5);
      const ctrl = V.add(mid, V.mul([Math.cos(ka), -Math.sin(ka)], 1.6));
      const m = (p) => V.mul(p, boat.s);
      const [a, c, b] = [m(tack), m(ctrl), m(clew)];
      kiteSail.setAttribute('d', `M${a.join(' ')}Q${c.join(' ')} ${b.join(' ')}Q${V.lerp(m(mid), c, 0.4).join(' ')} ${a.join(' ')}Z`);
      kiteSail.style.display = '';
    } else kiteSail.style.display = 'none';
    meDot.set(t, vmg);
    rV.set(`${AH.fmt(v, 1)} kn`);
    rVmg.set(`${AH.fmt(Math.abs(vmg), 1)} kn ${vmg >= 0 ? 'naar de wind toe' : 'van de wind af'}`);
    rUp.set(`${P.up.twa}° · ${AH.fmt(up, 1)} kn`);
    rDown.set(`${P.down.twa}° · ${AH.fmt(down, 1)} kn`);
    rKite.set(!kite ? 'niet gezet' : kOn ? 'staat' : 'gestreken: zo hoog staat hij niet');
    let msg;
    if (v < 0.2) msg = 'Zo hoog vaart de boot niet: de zeilen klapperen.';
    else if (t < P.up.twa - 3) msg = 'Te hoog: de boot gaat zo langzaam dat je minder hoogte wint.';
    else if (t <= P.up.twa + 3) msg = 'De beste VMG aan de wind: hier kom je het snelst bij de bovenboei.';
    else if (t < 80) msg = 'Te laag voor een kruisrak: je gaat snel, maar wint minder hoogte.';
    else if (t <= 100) msg = 'Halve wind: snel, maar je komt niet dichter bij de wind en niet verder ervan af.';
    else if (t < P.down.twa - 3) msg = 'Te hoog voor de wind: snel, maar je komt minder snel bij de onderboei.';
    else if (t <= P.down.twa + 3) msg = 'De beste VMG voor de wind: hier kom je het snelst bij de onderboei.';
    else msg = kite && K.name === 'gennaker'
      ? 'Te laag: achter het grootzeil krijgt de gennaker weinig wind. Ga hoger en gijp vaker.'
      : 'Te laag: je vaart langzaam en komt minder snel bij de onderboei.';
    verdict.set(msg);
  }

  kiteT.on(update);
  windC.on(update);
  twaSl.on(update);
  update();
});
