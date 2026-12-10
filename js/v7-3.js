/*
 * 7.3 Uitdaging: sturen zonder roer. A small game: sail through the gates in order with only the
 * sheets and the crew weight. Speed comes from AHM.sailForce and AHM.hullResistance; the turning
 * comes from the balance of the sails around the lateraalpunt (as in 7.1) plus the heel (as in 7.2).
 * Simplifications: the yaw rate follows the moment directly (no yaw inertia beyond a short lag),
 * and there is no leeway drift.
 * The boat is the one of the site (AHM.BOATS): its sail areas, mass and speed. A heavier boat
 * turns slower. On the cat (Topaz) the crew does not heel the boat: the hull with the weight
 * drags most and the boat turns towards it (as in 7.2), the other way round from a dinghy.
 */
AH.viz('v7-3', ({ root, stage, controls }) => {
  const { C, V, RAD } = AH;
  const P = AHM.BOATS[AH.boatKey];
  const K_AREA = (P.mainArea + P.jibArea) / (AHM.P.mainArea + AHM.P.jibArea);

  const PX = 8;                 // pixels per metre on the course
  const W = 80, H = 50;         // course size in metres
  const TWS = 5;                // werkelijke wind, m/s (about 10 knots)
  const MASS = P.mass * 1.3;    // mass plus the water that moves with the hull
  const TURN = 0.2 * Math.sqrt(AHM.P.mass / P.mass) * (P.cat ? 0.85 : 1);   // yaw rate (deg/s) per Nm at full speed
  const LP = [0, -0.33];        // lateraalpunt with the zwaard down (see 7.1)
  const GATE = 6;               // half the width of a gate, m
  const START = { x: 8, y: 33, h: 70 };
  // A boat with a big grootzeil (Polyvalk, Topaz) bears away badly without a rudder: past
  // about 110° the grootzeil turns it back into the wind, even when eased. Its course zigzags less.
  const GATES = P.key === 'vago' ? [[24, 21], [40, 33], [56, 19], [72, 31]] : [[24, 23], [40, 30], [56, 21], [72, 29]];

  const s = AH.svg(stage, { viewBox: [0, 0, W * PX, H * PX], label: 'Wedstrijdbaan van boven met boeien en een boot zonder roer' });
  AH.el('rect', { x: 0, y: 0, width: W * PX, height: H * PX, fill: C.water }, s);
  const streaks = AH.windStreaks(s, { box: [0, 0, W * PX, H * PX], n: 36, color: C.werkelijk });
  const windA = AH.arrow(s, { color: C.werkelijk, width: 6, label: 'wind', side: 1 });
  windA.set([26, 8], [26, 62]);
  AH.flowKey(s, 18, H * PX - 18, { air: C.werkelijk, airLabel: 'wind', water: false });

  // Gates: two buoys with a dashed line between them, numbered in order.
  const gatesG = AH.el('g', {}, s);
  const gateEls = GATES.map(([gx, gy], i) => {
    const g = AH.el('g', {}, gatesG);
    const line = AH.el('line', { x1: gx * PX, y1: (gy - GATE) * PX, x2: gx * PX, y2: (gy + GATE) * PX, 'stroke-width': 3, 'stroke-dasharray': '6 6' }, g);
    const b1 = AH.el('circle', { cx: gx * PX, cy: (gy - GATE) * PX, r: 9, stroke: C.hullLine, 'stroke-width': 1.5 }, g);
    const b2 = AH.el('circle', { cx: gx * PX, cy: (gy + GATE) * PX, r: 9, stroke: C.hullLine, 'stroke-width': 1.5 }, g);
    const num = AH.text(g, gx * PX, (gy - GATE) * PX - 20, String(i + 1), { cls: 'lbl big' });
    return { line, b1, b2, num };
  });
  const trail = AH.el('polyline', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8 }, s);
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: 17 * Math.min(1, 4.9 / P.length), crew: 2, type: P.key });   // a bit larger than the course scale
  const turnArc = AH.arc(s, { color: C.moment, width: 4 });
  const banner = AH.el('g', { opacity: 0 }, s);
  AH.el('rect', { x: W * PX / 2 - 170, y: H * PX / 2 - 34, width: 340, height: 68, rx: 14, fill: '#fff', stroke: C.title, 'stroke-width': 3 }, banner);
  const bannerTxt = AH.text(banner, W * PX / 2, H * PX / 2, '', { cls: 'lbl big', fill: C.title, size: 26 });

  /* ---------- Controls ---------- */
  const sheetFmt = (v) => (v > 0.8 ? 'strak aan' : v > 0.55 ? 'aan' : v > 0.3 ? 'half' : v > 0.1 ? 'gevierd' : 'los');
  const jibSl = AH.slider(controls, { label: 'Fok', min: 0, max: 1, step: 0.05, value: 0.6, fmt: sheetFmt });
  const mainSl = AH.slider(controls, { label: 'Grootzeil', min: 0, max: 1, step: 0.05, value: 0.6, fmt: sheetFmt });
  const wSl = AH.slider(controls, { label: 'Gewicht', min: -1, max: 1, step: 0.1, value: 0, fmt: (v) => (Math.abs(v) < 0.05 ? 'midden' : v < 0 ? 'naar loef' : 'naar lij') });
  const side = AH.htmlEl('div', { class: 'ctl' }, controls);
  const btns = AH.htmlEl('div', { class: 'btns' }, side);
  const startBtn = AH.button(btns, { label: 'Start', onClick: () => (game.state === 'run' ? null : start()) });
  AH.button(btns, { label: 'Opnieuw', secondary: true, onClick: reset });
  const out = AH.readouts(side);
  const rTime = out.add('Tijd');
  const rSpeed = out.add('Snelheid');
  const rBest = out.add('Beste tijd');
  const verdict = AH.verdict(side);

  let best = null;
  const bestKey = P.key === 'vago' ? 'ah-v7-3-best' : `ah-v7-3-best-${P.key}`;   // per boat
  try { const b = parseFloat(localStorage.getItem(bestKey)); if (b > 0) best = b; } catch (e) { /* no storage */ }

  /* ---------- Physics ---------- */

  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const ce = (start, deg, len) => V.add(start, V.mul([Math.sin(deg * RAD), Math.cos(deg * RAD)], len * 0.42));

  // Sail angles from the sheets; a sail cannot be further out than the wind lets it.
  const boomOf = (sheet, awa) => Math.min(AHM.P.minBoom + (1 - sheet) * 73, Math.max(0, awa));

  /*
   * Forces for a true wind angle twa (0..180), speed v (m/s). Tack frame: x to leeward, y aft.
   * Returns drive (N) and the moment about Lp (+ = bow away from the wind = afvallen).
   */
  function forces(twa, v) {
    const aw = AHM.apparent(TWS, twa, v);
    const heel = P.cat ? 0 : 15 * wSl.value * Math.sqrt(AHM.P.mass / P.mass);   // crew to leeward heels the boat to leeward
    const sin = Math.sin(heel * RAD), cos = Math.cos(heel * RAD);
    const mb = boomOf(mainSl.value, aw.awa), jb = boomOf(jibSl.value, aw.awa);
    const fm = AHM.sailForce(aw.aws, aw.awa, mb, { area: P.mainArea });
    const fj = AHM.sailForce(aw.aws, aw.awa, jb, { area: P.jibArea });
    // Heel swings each sail centre out over the water (by its height), and Lp a little the other way.
    const cm = V.add(ce([0, AH.BOAT.mastY], mb, AH.BOAT.boom), [P.zpHeight * sin, 0]);
    const cj = V.add(ce([0, AH.BOAT.jibTackY], jb, AH.BOAT.jibClewY - AH.BOAT.jibTackY), [2.0 * sin, 0]);
    const lp = [-AHM.P.lpDepth * sin, LP[1]];
    const Fm = [fm.side * cos, -fm.drive * cos], Fj = [fj.side * cos, -fj.drive * cos];
    let M = cross(V.sub(cm, lp), Fm) + cross(V.sub(cj, lp), Fj);
    // Cat: the hull with the crew drags more, about 1 m beside the middle. Weight to leeward
    // turns the bow away from the wind (afvallen), weight to windward makes it oploeven.
    if (P.cat) M += 0.6 * wSl.value * resistance(v) * 1.0;
    return { drive: (fm.drive + fj.drive) * cos, M, mb, jb, awa: aw.awa, luff: fm.state === 'klappert' };
  }

  // Hull plus zwaard drag, roughly; the other boats scaled as in AHM.equilibrium.
  const resistance = (v) => { const u = v / P.speed; return K_AREA * (AHM.hullResistance(u).total + 12 * u * u); };

  const game = { state: 'ready', x: START.x, y: START.y, h: START.h, v: 2, r: 0, t: 0, next: 0, trail: [], M: 0 };

  function step(dt) {
    const a = AH.angDiff(game.h, 0);              // bearing relative to the wind direction
    const sideSign = a >= 0 ? 1 : -1;             // +1: wind over port, sails to starboard
    const twa = Math.abs(a);
    const f = forces(twa, game.v);
    game.M = f.M;
    // Speed: drive against the resistance of hull and zwaard.
    game.v = Math.max(0, game.v + (f.drive - resistance(game.v)) / MASS * dt);
    // Turning: the boat needs speed for the water to hold Lp; when it stops, the wind blows the bow off.
    const grip = 0.3 + 0.7 * Math.min(1, game.v / 2.5);
    const blowOff = twa < 100 ? 6 * Math.max(0, 1 - game.v / 1.2) : 0;
    const target = AH.clamp(TURN * f.M * grip, -30, 30) + blowOff;
    game.r += (target - game.r) * Math.min(1, dt * 2.5);
    game.h = (game.h + sideSign * game.r * dt + 360) % 360;
    const px = game.x, py = game.y;
    const d = V.dir(game.h);
    game.x += d[0] * game.v * dt;
    game.y += d[1] * game.v * dt;
    // Gates: cross the line of the next gate, left to right, between the buoys.
    const g = GATES[game.next];
    if (g && px < g[0] && game.x >= g[0]) {
      const yc = py + (game.y - py) * (g[0] - px) / (game.x - px);
      if (Math.abs(yc - g[1]) <= GATE) {
        game.next++;
        if (game.next === GATES.length) finish();
      } else fail(`Boei ${game.next + 1} gemist.`);
    }
    if (game.x < 0 || game.x > W || game.y < 0 || game.y > H) fail('Buiten de baan.');
  }

  /* ---------- Game flow ---------- */

  function start() {
    if (game.state !== 'ready') reset();
    game.state = 'run';
    startBtn.disabled = true;
    lastHint = '';
    loop.start();
  }
  function reset() {
    Object.assign(game, { state: 'ready', x: START.x, y: START.y, h: START.h, v: 2, r: 0, t: 0, next: 0, trail: [], M: 0 });
    startBtn.disabled = false;
    banner.setAttribute('opacity', 0);
    verdict.set('Druk op Start. Vaar door de poortjes 1 tot en met 4.');
    draw();
  }
  function finish() {
    game.state = 'done';
    const t = game.t;
    const record = best === null || t < best;
    if (record) {
      best = t;
      try { localStorage.setItem(bestKey, String(t)); } catch (e) { /* no storage */ }
    }
    showBanner(`Gelukt! ${AH.fmt(t, 1)} s`);
    verdict.set(record ? 'Gelukt! Nieuwe beste tijd.' : 'Gelukt!', 'good');
    startBtn.disabled = false;
  }
  function fail(msg) {
    game.state = 'fail';
    showBanner(msg);
    verdict.set(`${msg} Druk op Opnieuw.`, 'bad');
    startBtn.disabled = false;
  }
  function showBanner(t) { bannerTxt.textContent = t; banner.setAttribute('opacity', 1); }

  /* ---------- Drawing ---------- */

  // core.js may draw positive sail angles to either side; find the sign that puts the boom to starboard.
  const SB = (() => {
    const g = AH.el('g');
    const b = AH.boatTop(g, { s: 10 });
    b.set({ sail: 30 });
    const l = g.querySelector('line[stroke-dasharray]');
    return l && +l.getAttribute('x2') < 0 ? -1 : 1;
  })();
  const LEE = (() => {
    const g = AH.el('g');
    const b = AH.boatTop(g, { s: 10 });
    b.set({ sail: SB * 20, lee: 1, bulge: 0.5 });
    const paths = g.querySelectorAll('path');
    const n = paths[paths.length - 1].getAttribute('d').replace(/[ML]/g, ' ').trim().split(/[\s,]+/).map(Number);
    return n[12] > (n[0] + n[24]) / 2 ? 1 : -1;
  })();

  function draw() {
    const a = AH.angDiff(game.h, 0);
    const sd = a >= 0 ? 1 : -1;                   // +1: sails out to starboard
    const f = forces(Math.abs(a), game.v);
    const pos = [game.x * PX, game.y * PX];
    boat.pose(pos, game.h).set({ sail: SB * sd * f.mb, jib: SB * sd * f.jb, bulge: f.luff ? 0.03 : 0.25, lee: LEE * sd });
    const cx = (P.cat ? 1 : 0.6) * wSl.value * sd;   // crew to leeward (+) or windward (-), boat frame
    boat.crew([[cx, 0.9], [cx * (P.cat ? 1 : 0.9), 0.35]]);
    // Purple arc: which way and how hard the sails turn the boat.
    const M = game.state === 'ready' ? f.M : game.M;
    const span = AH.clamp(Math.abs(M) * 0.35, 0, 100);
    const turnSign = Math.sign(M) * sd;           // + = clockwise on screen
    if (span < 10) turnArc.show(false);
    else turnArc.show(true).set(pos, 56, game.h - turnSign * span / 2, game.h + turnSign * span / 2);
    AH.attr(trail, { points: AH.pts(game.trail.length ? game.trail.concat([pos]) : [pos]) });
    gateEls.forEach((g, i) => {
      const done = i < game.next, isNext = i === game.next;
      const col = done ? C.vaart : isNext ? C.title : C.muted;
      AH.attr(g.line, { stroke: col, opacity: isNext ? 1 : 0.6 });
      AH.attr(g.b1, { fill: done ? C.vaart : '#ffd23f' });
      AH.attr(g.b2, { fill: done ? C.vaart : '#ffd23f' });
      AH.attr(g.num, { fill: col });
    });
    if (game.state === 'run') {
      const hint = f.luff && game.v < 1 ? 'De zeilen klapperen: je ligt stil.' : game.M < -25 ? 'De boot loeft op.' : game.M > 25 ? 'De boot valt af.' : 'De boot vaart rechtdoor.';
      if (hint !== lastHint) { lastHint = hint; verdict.set(hint); }
    }
    rTime.set(`${AH.fmt(game.t, 1)} s`);
    rSpeed.set(`${AH.fmt(game.v / AHM.KN, 1)} kn`);
    rBest.set(best === null ? '–' : `${AH.fmt(best, 1)} s`);
  }

  let trailT = 0, lastHint = '';
  const loop = AH.loop(root, (dt) => {
    if (!AH.reduceMotion) streaks.update(dt, [0, 45]);
    if (game.state === 'run') {
      const n = 4;
      for (let i = 0; i < n && game.state === 'run'; i++) step(dt / n);
      game.t += dt;
      trailT += dt;
      if (trailT > 0.25) { trailT = 0; game.trail.push([game.x * PX, game.y * PX]); if (game.trail.length > 400) game.trail.shift(); }
    }
    draw();
  });
  if (AH.reduceMotion) streaks.update(0, [0, 45]);

  [jibSl, mainSl, wSl].forEach((c) => c.on(() => { if (game.state !== 'run') draw(); }));
  // Debug/testing hook (harmless): lets a test read the game state.
  reset();
});
