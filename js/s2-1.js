/*
 * Vinea-theorie: kopie van Zeilnerd 2.1, zonder de keuze van het vaarwater (feedback: het verschil
 * tussen het PM-kanaal en het Veerse Meer is niet relevant). Altijd een kanaal van 75 × 4,7 m.
 *
 * 2.1 Zuiging. A big ship passes your boat in a canal. Top view above, and below a cross-
 * section of the canal at the place of your boat.
 *
 * Model: the mean return current u and drop z of the water come from Schijf (AHS.schijf).
 * Across the canal the drop is largest at the ship's side and fades towards the bank (an
 * exponential, scaled so that its mean over the free width is z). Along the ship it acts
 * between bow and stern; just ahead of the bow the water is raised a little (bow wave), just
 * behind the stern it comes back (hekgolf). Your boat slides down the slope of the water:
 * m·dv/dt = m·g·slope − ½·ρ·Cd·A·v|v| − c·m·v sideways (c: the sailor steers against it), and it drifts with the water lengthwise.
 * The animation runs six times faster than real. It starts with the bow just behind your boat,
 * so the bow wave shows at once. The speed is limited to what the ship can sail in that water
 * (AHS.vTop), and your distance to the water beside the ship (you cannot sit on the bank).
 * On a phone the drawing is narrower (420 instead of 760), so the boats are drawn larger.
 */
AH.viz('s2-1', ({ root, stage, controls }) => {
  const { C, V } = AH;
  let W = 760;                                     // 420 on a phone
  const H = 440, TOP_H = 225, GAP = 14;            // twee panelen: van boven, en de doorsnede
  const S = 3.4;                                   // px per metre in the top view
  const FAST = 6;                                  // animation speed-up
  const BT = AHM.BOATS[AH.boatKey];
  const BOAT_A = 0.6, CD = 1.2;                    // sideways area (m²) and drag of your boat

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Bovenaanzicht van een schip dat langs je boot vaart, met een doorsnede van het kanaal' });
  // Top view
  AH.el('rect', { x: 0, y: 0, width: 760, height: TOP_H, fill: C.water }, s);
  const bankTop = AH.el('rect', { x: 0, width: 760, fill: '#b9c99a' }, s);
  const bankTopTxt = AH.text(s, 12, 0, 'oever', { cls: 'lbl small', fill: C.muted, anchor: 'start' });
  const flowG = AH.el('g', {}, s);
  const flows = [];
  for (let i = 0; i < 18; i++) flows.push(AH.arrow(flowG, { color: C.drijf, width: 3, head: 8 }));
  const shipG = AH.el('g', {}, s);
  const ship = AHS.top(shipG, { s: S });
  const trail = AH.el('polyline', { fill: 'none', stroke: C.kracht, 'stroke-width': 2, 'stroke-dasharray': '3 4' }, s);
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: S * 2.6, type: AH.boatKey, crew: 2 });   // groter getekend dan op schaal
  boat.set({ sail: 0, jib: 0, bulge: 0.02 });
  const pull = AH.arrow(s, { color: C.kracht, width: 4, label: 'zuiging', side: -1 });
  const fastTxt = AH.text(s, W - 10, 16, `${FAST}× versneld · jouw boot groter getekend`, { cls: 'lbl small', fill: C.muted, anchor: 'end' });
  AH.text(s, 12, 18, 'Van boven', { cls: 'lbl', fill: C.title, anchor: 'start' });
  const dirTxt = AH.text(s, 0, 0, 'vaarrichting →', { cls: 'lbl small', fill: C.fg, anchor: 'start' });

  // Cross-section at the place of your boat
  const SEC_Y = TOP_H + GAP + 40, SEC_H = H - SEC_Y - 10;
  AH.el('rect', { x: 0, y: TOP_H, width: 760, height: GAP, fill: '#fff' }, s);
  AH.el('rect', { x: 0, y: TOP_H + GAP, width: 760, height: H - TOP_H - GAP, class: 'sky' }, s);
  const secTitle = AH.text(s, W - 10, TOP_H + GAP + 18, 'Doorsnede bij jouw boot', { cls: 'lbl', fill: C.title, anchor: 'end' });
  const secNote = AH.text(s, W - 10, TOP_H + GAP + 34, 'waterdaling 5× groter getekend', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
  const secWater = AH.el('path', { fill: C.water }, s);
  const secBed = AH.el('path', { fill: '#c9b48a', stroke: '#8a7650', 'stroke-width': 1.5 }, s);
  const secLevel = AH.el('line', { stroke: C.muted, 'stroke-width': 1.2, 'stroke-dasharray': '5 5' }, s);
  const secShipG = AH.el('g', {}, s);
  const secShip = AHS.section(secShipG, { s: 1 });
  const secBoat = AH.el('path', { d: 'M-8 -5 L8 -5 L6 2 L-6 2 Z', fill: '#fff', stroke: C.hullLine, 'stroke-width': 1.5 }, s);
  const dropTxt = AH.text(s, 0, 0, '', { fill: C.kracht, cls: 'lbl' });

  /* ---------- Controls ---------- */
  const water = { value: 'pm' };
  const load = AH.choice(controls, { label: 'Schip', value: 1, options: [{ value: 1, label: 'beladen' }, { value: 0, label: 'onbeladen' }] });
  let vTop = 20;                                   // the highest speed in this water (km/h)
  const speed = AH.slider(controls, { label: 'Snelheid van het schip', min: 6, max: 20, step: 1, value: 13, fmt: (v) => (v >= vTop ? `${v} km/u, harder kan niet` : `${v} km/u`) });
  let want = speed.value;                          // the speed you chose; back to it in wider water
  speed.on((v) => { want = v; });
  let gapTop = 40;                                 // the most water beside the ship (m)
  const gap = AH.slider(controls, { label: 'Jouw afstand tot het schip', min: 3, max: 40, step: 1, value: 10, fmt: (v) => (v >= gapTop && gapTop < 40 ? `${v} m, bij de oever` : `${v} m`) });
  let wantGap = gap.value;                         // the distance you chose; back to it in wider water
  gap.on((v) => { wantGap = v; });
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  AH.button(btns, { label: 'Laat het schip passeren', onClick: () => restart(true) });
  const out = AH.readouts(controls);
  const rU = out.add('Retourstroom', C.drijf);
  const rZ = out.add('Waterdaling naast het schip', C.kracht);
  const rPull = out.add('Jij: naar het schip', C.kracht);
  const rBack = out.add('Jij: naar achteren');
  const verdict = AH.verdict(controls);

  /* ---------- Model ---------- */
  let M = null;                                    // the current situation
  function situation() {
    const w = AHS.WATERS[water.value];
    const sh = AHS.ship('vracht', load.value);
    // In a narrow canal a loaded ship cannot go fast: limit the slider to what it can do.
    vTop = AHS.vTop(sh, w);
    speed.input.max = vTop;
    speed.value = Math.min(want, vTop);
    const Vs = speed.value * AHS.KMH;
    const r = AHS.schijf(Vs, w.W, w.D, sh.T, sh.B);
    const free = (w.W - sh.B) / 2;                 // water beside the ship (ship in the middle)
    // Your boat stays in the water: at most 2 m from the bank.
    gapTop = Math.min(40, Math.floor(free - 2));
    gap.input.max = gapTop;
    gap.value = Math.min(wantGap, gapTop);
    const lam = Math.min(free * 0.6, 3 * sh.B);    // how fast the drop fades towards the bank (estimate)
    const meanExp = lam / free * (1 - Math.exp(-free / lam));
    const b = 0.6, a = (1 - b) / meanExp;
    return { w, sh, Vs, r, free, lam, a, b };
  }
  // Drop of the water (m) at y metres from the ship's side, for the full effect alongside.
  const dropAt = (m, y) => m.r.z * (m.a * Math.exp(-y / m.lam) + m.b);
  const slopeAt = (m, y) => m.r.z * m.a / m.lam * Math.exp(-y / m.lam);   // downwards towards the ship
  // Along the ship: xi = (x − ship middle) / half length. 1 alongside, bow wave ahead, hekgolf behind.
  function along(xi) {
    const sm = (t) => { const c = AH.clamp(t, 0, 1); return c * c * (3 - 2 * c); };
    const side = sm((xi + 1.05) / 0.15) * sm((1.05 - xi) / 0.15);
    const bow = xi > 0.9 ? Math.exp(-Math.pow((xi - 1.25) / 0.2, 2)) : 0;
    const stern = xi < -0.9 ? Math.exp(-Math.pow((xi + 1.25) / 0.2, 2)) : 0;
    return { side, bow, stern };
  }

  /* ---------- Simulation ---------- */
  let st = null;
  // animate: play the passage. With reduced motion only the button plays it; a change of the
  // settings then shows the end of the passage at once.
  function restart(animate = !AH.reduceMotion) {
    M = situation();
    // The ship starts with its bow 10 m behind you: the bow wave reaches you at once.
    st = { xs: -M.sh.L / 2 - 10, x: 0, y: gap.value, vx: 0, vy: 0, trail: [], hit: false, done: false, maxPull: 0 };
    if (!animate) for (let i = 0; i < 6000 && !st.done; i++) step(0.05);
    update();
  }
  function step(dt) {
    if (!st || st.done || !M.r.ok) return;
    const m = M, sh = m.sh;
    st.xs += m.Vs * dt;
    const xi = (st.x - st.xs) / (sh.L / 2);
    const f = along(xi);
    // Sideways: down the slope of the water towards the ship; the bow wave pushes away.
    const slope = slopeAt(m, Math.max(0, st.y)) * (f.side - 0.5 * f.bow + 0.3 * f.stern);
    const k = 0.5 * 1000 * CD * BOAT_A / BT.mass;
    // The water resists sideways motion (quadratic), and the sailor steers against it (linear).
    st.vy += (-AHS.G * slope - k * st.vy * Math.abs(st.vy) - 0.5 * st.vy) * dt;
    // Lengthwise: the return current flows backwards alongside; the boat follows it.
    const u = m.r.u * (1 + 0.6 * Math.exp(-Math.max(0, st.y) / m.lam)) * f.side - 0.3 * m.Vs * f.stern;
    st.vx += (-u - st.vx) * Math.min(1, dt / 3);
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    st.maxPull = Math.max(st.maxPull, gap.value - st.y);
    if (st.y <= 0.3) { st.y = 0.3; st.hit = true; st.done = true; }
    if (st.xs - sh.L / 2 > st.x + 60) st.done = true;   // the hekgolf has passed
    if (st.trail.length === 0 || Math.hypot(st.trail[st.trail.length - 1][0] - st.x, st.trail[st.trail.length - 1][1] - st.y) > 0.4) st.trail.push([st.x, st.y]);
  }

  /* ---------- Drawing ---------- */
  function draw() {
    const m = M, sh = m.sh;
    const yShip = 40 + sh.B * S;                   // screen y of the ship's side towards you
    const camX = 0;
    const X = (x) => W / 2 + (x - camX) * S;
    const Y = (y) => yShip + y * S;
    // Bank on your side (when it fits).
    const bankY = Y(m.free);
    AH.attr(bankTop, { y: Math.min(bankY, TOP_H), height: Math.max(0, TOP_H - bankY) });
    bankTop.style.display = bankY < TOP_H ? '' : 'none';
    AH.attr(bankTopTxt, { y: Math.min(bankY + 14, TOP_H - 6) });
    bankTopTxt.style.display = bankY < TOP_H - 10 ? '' : 'none';
    ship.set({ kind: 'vracht', load: load.value });
    ship.pose([X(st.xs), yShip - sh.B / 2 * S], 90);
    // Vaarrichting rechts van de boeg; past dat niet, dan boven het schip.
    const bowX = X(st.xs + sh.L / 2) + 8;
    if (bowX + 95 < W) AH.attr(dirTxt, { x: Math.max(8, bowX), y: yShip - sh.B * S / 2 });
    else AH.attr(dirTxt, { x: Math.max(110, Math.min(W - 95, bowX - 100)), y: yShip - sh.B * S - 8 });
    // Return current along the ship, the bow wave pushing out ahead of it.
    flows.forEach((a, i) => {
      const col = i % 6, row = Math.floor(i / 6);
      const x = st.xs - sh.L / 2 + (col + 0.5) * sh.L / 6;
      const y = 2 + row * Math.min(10, m.free / 3);
      const xi = (x - st.xs) / (sh.L / 2), f = along(xi);
      const u = m.r.ok ? m.r.u * (1 + 0.6 * Math.exp(-y / m.lam)) * f.side : 0;
      const len = Math.min(60, u * 22);
      if (len < 3 || y > m.free) { a.show(false); return; }
      a.show(true).set([X(x) + len / 2, Y(y)], [X(x) - len / 2, Y(y)]);
    });
    boat.pose([X(st.x), Y(st.y)], 90);
    AH.attr(trail, { points: AH.pts(st.trail.map(([x, y]) => [X(x), Y(y)])) });
    const xi = (st.x - st.xs) / (sh.L / 2), f = along(xi);
    const sl = slopeAt(m, Math.max(0, st.y)) * f.side;
    if (m.r.ok && sl > 0.002) pull.show(true).set([X(st.x), Y(st.y) - 10], [X(st.x), Y(st.y) - 10 - Math.min(60, sl * 900)]);
    else pull.show(false);

    // Cross-section: from the ship's middle (left) to your bank (right).
    const range = Math.min(m.w.W / 2, 70);
    const sx = (W - 40) / range, sy = (SEC_H - 30) / m.w.D;
    const x0 = 20, y0 = SEC_Y + 18;                // water level at rest
    const PX = (u) => x0 + u * sx;
    const bedEnd = m.w.W / 2 <= range;
    AH.attr(secBed, { d: `M${x0} ${y0 + m.w.D * sy}L${PX(range - (bedEnd ? 6 : 0))} ${y0 + m.w.D * sy}L${PX(range)} ${y0 - 6}L${W} ${y0 - 6}L${W} ${H}L${x0} ${H}Z` });
    AH.attr(secLevel, { x1: x0, x2: PX(range), y1: y0, y2: y0 });
    const pts = [];
    const there = Math.abs(xi) < 1.1;
    for (let i = 0; i <= 60; i++) {
      const u = sh.B / 2 + (range - sh.B / 2) * i / 60;
      const y = u - sh.B / 2;
      const z = m.r.ok ? dropAt(m, y) * (f.side - 0.5 * f.bow + 0.4 * f.stern) : 0;
      pts.push([PX(u), y0 + z * sy * 5]);
    }
    const zHere = m.r.ok ? dropAt(m, Math.max(0, st.y)) * (f.side - 0.5 * f.bow + 0.4 * f.stern) : 0;
    const surfaceAtShip = pts[0][1];
    AH.attr(secWater, { d: AH.pathD([[x0, surfaceAtShip], ...pts, [PX(range), y0 + m.w.D * sy], [x0, y0 + m.w.D * sy]], true) });
    secShipG.style.display = there ? '' : 'none';
    // Only half of the ship is in view: its middle sits at the left edge.
    secShip.set({ kind: 'vracht', load: load.value });
    AH.attr(secShipG, { transform: `translate(${x0} ${surfaceAtShip}) scale(${sx} ${sy})` });
    const bx = PX(sh.B / 2 + Math.max(0, st.y)), by = y0 + zHere * sy * 5;
    AH.attr(secBoat, { transform: `translate(${bx} ${by})` });
    dropTxt.textContent = zHere > 0.01 ? `−${Math.round(zHere * 100)} cm` : zHere < -0.01 ? `+${Math.round(-zHere * 100)} cm` : '';
    AH.attr(dropTxt, { x: bx, y: by - 16 });

    // Readouts.
    if (!m.r.ok) {
      rU.set('–'); rZ.set('–');
      verdict.set('Zo hard kan dit schip hier niet: het water kan niet snel genoeg langs het schip terug. Het zakt diep weg en duwt een muur van water voor zich uit.', 'bad');
    } else {
      rU.set(`${AH.fmt(m.r.u, 1)} m/s (${AH.fmt(m.r.u * 3.6, 1)} km/u)`);
      rZ.set(`${Math.round(dropAt(m, 0) * 100)} cm`);
    }
    rPull.set(`${AH.fmt(Math.max(0, gap.value - st.y), 1)} m`);
    rBack.set(`${AH.fmt(Math.max(0, -st.x), 1)} m`);
    if (m.r.ok) {
      if (st.hit) verdict.set('Je bent tegen het schip getrokken! Houd veel meer afstand.', 'bad');
      else if (st.done) verdict.set(st.maxPull > 2 ? `Je bent ${AH.fmt(st.maxPull, 1)} m naar het schip getrokken. Dat is veel.` : 'Het schip is voorbij. Op deze afstand viel het mee.', st.maxPull > 2 ? 'bad' : 'good');
      else if (xi > 1.1) verdict.set('Het schip komt eraan.');
      else if (xi > 0.9) verdict.set('De boeggolf duwt je even weg.');
      else if (xi > -1) verdict.set('Naast het schip zakt het water: je glijdt naar het schip toe, en de retourstroom neemt je mee naar achteren.', 'bad');
      else verdict.set('Achter het schip komt het water terug, met de hekgolf.');
    }
  }
  function update() { if (!st) return; draw(); }

  AHS.narrow(stage, (n) => {
    W = n ? 420 : 760;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.attr(fastTxt, { x: W - 10 });
    AH.attr(secTitle, { x: W - 10 });
    AH.attr(secNote, { x: W - 10 });
    if (st) draw();
  });
  [load, speed, gap].forEach((c) => c.on(() => restart()));
  restart();
  AH.loop(root, (dt) => {
    if (st && !st.done) for (let i = 0; i < 4; i++) step(dt * FAST / 4);
    draw();
  });
});
