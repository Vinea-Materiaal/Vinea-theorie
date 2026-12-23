/*
 * 11.3 Ruimen en krimpen. A game on a kruisrak in a wind that swings left and right. Both boats
 * sail at the best course aan de wind of the boat of the site (wedstrijd.js), so their heading follows
 * every shift. You choose when to tack. The other boat ignores the shifts and only tacks at the
 * edge of the field. Tack when the wind krimpt (comes more from ahead): on the other tack it
 * then ruimt, and you point higher. Time runs faster than real: the wind swings in about a
 * minute, which takes a few seconds on screen.
 * World in metres: x to the right, y down; the mean wind comes from the top.
 */
AH.viz('v11-3', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const D = 260;                                  // start to the finish line, m
  const EDGE = 170;                               // half the width of the field, m
  const BOOT = matchMedia('(max-width: 860px)').matches ? 14 : 11;   // op een telefoon de boten groter dan op schaal
  const TACK = AHW.SITE.tack;                     // s a tack takes (per boat, an estimate)
  const FAST = 6;                                 // seconds of race per second on screen
  const SHIFT = 10, PERIOD = 60;                  // the wind swings ±SHIFT° in PERIOD s
  const X0 = -200, X1 = 200, Y0 = -285, Y1 = 22, PX = 2;
  const W_PX = (X1 - X0) * PX, H_PX = (Y1 - Y0) * PX;
  const toMap = (p) => [(p[0] - X0) * PX, (p[1] - Y0) * PX];

  /* ---------- Drawing ---------- */
  const s = AH.svg(stage, { viewBox: [0, 0, W_PX, H_PX], label: 'Een kruisrak van boven met twee boten in een draaiende wind' });
  s.classList.add('start-map');
  AH.el('rect', { x: 0, y: 0, width: W_PX, height: H_PX, fill: C.water }, s);
  const streaks = AH.windStreaks(s, { box: [0, 0, W_PX, H_PX], n: 36, color: C.werkelijk });
  for (const x of [-EDGE, EDGE]) AH.el('line', { x1: toMap([x, 0])[0], y1: toMap([0, Y0])[1], x2: toMap([x, 0])[0], y2: toMap([0, Y1])[1], stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '4 8', opacity: 0.8 }, s);
  const fin = [toMap([-EDGE, -D]), toMap([EDGE, -D])];
  AH.el('line', { x1: fin[0][0], y1: fin[0][1], x2: fin[1][0], y2: fin[1][1], stroke: C.hullLine, 'stroke-width': 3, 'stroke-dasharray': '10 6' }, s);
  AH.text(s, W_PX / 2, fin[0][1] - 16, 'finish', { cls: 'lbl', fill: C.fg });
  const ghostTrail = AH.el('polyline', { fill: 'none', stroke: C.muted, 'stroke-width': 3, opacity: 0.5 }, s);
  const meTrail = AH.el('polyline', { fill: 'none', stroke: '#fff', 'stroke-width': 3 }, s);
  const ghostG = AH.el('g', { opacity: 0.5 }, s);
  const ghost = AH.boatTop(ghostG, { s: BOOT, crew: 2, type: AHW.SITE.key });
  const meG = AH.el('g', {}, s);
  const me = AH.boatTop(meG, { s: BOOT, crew: 2, type: AHW.SITE.key });
  const windC0 = [W_PX - 80, 80];
  AH.el('circle', { cx: windC0[0], cy: windC0[1], r: 52, fill: '#fff', opacity: 0.7 }, s);
  // Dashed: the mean wind. The arrow: the wind now.
  AH.el('line', { stroke: C.werkelijk, 'stroke-width': 2, 'stroke-dasharray': '4 4', x1: windC0[0], y1: windC0[1] - 44, x2: windC0[0], y2: windC0[1] + 44 }, s);
  const windA = AH.arrow(s, { color: C.werkelijk, width: 6 });
  AH.text(s, windC0[0], windC0[1] + 66, 'wind', { cls: 'lbl', fill: C.werkelijk });
  const shiftTxt = AH.text(s, 24, 40, '', { cls: 'lbl big', anchor: 'start' });
  const clock = AH.text(s, 24, 80, '', { cls: 'lbl', anchor: 'start', fill: C.fg });
  const banner = AH.el('g', { opacity: 0 }, s);
  AH.el('rect', { x: W_PX / 2 - 300, y: H_PX * 0.55 - 34, width: 600, height: 68, rx: 14, fill: '#fff', stroke: C.title, 'stroke-width': 3 }, banner);
  const bannerTxt = AH.text(banner, W_PX / 2, H_PX * 0.55, '', { cls: 'lbl banner', fill: C.title });

  /* ---------- Controls ---------- */
  const btns = AH.htmlEl('div', { class: 'btns' }, AH.htmlEl('div', { class: 'ctl' }, controls));
  const startBtn = AH.button(btns, { label: 'Start', onClick: () => { if (game.state !== 'run') start(); } });
  const tackBtn = AH.button(btns, { label: 'Overstag (spatie)', onClick: () => tack(game.me) });
  AH.button(btns, { label: 'Opnieuw', secondary: true, onClick: reset });
  const hardT = AH.toggle(controls, { label: 'Moeilijk: alleen het kompas, geen ruimen of krimpen' });
  const out = AH.readouts(controls);
  const rCompass = out.add('Kompas');
  const rAhead = out.add('Voorsprong');
  const verdict = AH.verdict(controls);

  /* ---------- Race ---------- */
  const P = AHW.SITE.polar(AHW.tws('matig'));
  const TH = P.up.twa;
  const game = { state: 'ready' };
  const windAt = (t) => SHIFT * Math.sin(2 * Math.PI * t / PERIOD + game.phase) + 3 * Math.sin(2 * Math.PI * t / 23 + 2 * game.phase);

  const newBoat = (x) => ({ x, y: 0, side: 1, tackT: -1, done: null, trail: [] });   // side 1: over stuurboord
  // Heading: over stuurboord the wind comes over starboard, so you sail left of the wind.
  const heading = (b, w) => (b.side === 1 ? w - TH : w + TH);

  function reset() {
    Object.assign(game, { state: 'ready', t: 0, phase: Math.random() * 2 * Math.PI, me: newBoat(6), ghost: newBoat(-6), trailT: 0 });
    startBtn.disabled = false;
    tackBtn.disabled = true;
    banner.setAttribute('opacity', 0);
    verdict.set('Druk op Start. Ga overstag als de wind krimpt: dan wint de andere boeg.');
    draw();
  }
  function start() {
    if (game.state !== 'ready') reset();
    game.state = 'run';
    startBtn.disabled = true;
    tackBtn.disabled = false;
    verdict.set('Let op de wind. Moet je afvallen? Dan krimpt hij: ga overstag.');
  }
  function tack(b) {
    if (game.state !== 'run' || b.tackT >= 0 || b.done !== null) return;
    b.tackT = 0;
    b.side = -b.side;
  }

  function move(b, dt, w) {
    if (b.done !== null) return;
    let v = P.up.v;
    if (b.tackT >= 0) {                         // during a tack the boat slows down
      b.tackT += dt;
      v *= 0.35;
      if (b.tackT > TACK) b.tackT = -1;
    }
    const d = V.dir(heading(b, w));
    b.x += d[0] * v * dt;
    b.y += d[1] * v * dt;
    if (b.y <= -D) b.done = game.t;
  }

  function step(dt) {
    game.t += dt;
    const w = windAt(game.t);
    for (const b of [game.me, game.ghost]) {
      // At the edge everyone tacks.
      if ((b.x < -EDGE + 4 && b.side === 1) || (b.x > EDGE - 4 && b.side === -1)) tack(b);
      move(b, dt, w);
    }
    if (game.me.done !== null && game.ghost.done !== null) finish();
  }

  function finish() {
    game.state = 'done';
    startBtn.disabled = false;
    tackBtn.disabled = true;
    const d = game.ghost.done - game.me.done;
    bannerTxt.textContent = d >= 0 ? `${AH.fmt(d, 0)} s eerder dan de andere boot` : `${AH.fmt(-d, 0)} s later dan de andere boot`;
    banner.setAttribute('opacity', 1);
    verdict.set(d > 3 ? 'Goed gespeeld: je ging overstag op de krimpers.' : d >= -3 ? 'Gelijk op. Let op het kompas: ga overstag als je moet afvallen.' : 'De andere boot was eerder. Ga overstag als de wind krimpt, niet als hij ruimt.', d > 3 ? 'good' : d < -3 ? 'bad' : null);
  }

  /* ---------- Drawing ---------- */
  function draw() {
    const w = windAt(game.t);
    for (const [b, g, trail] of [[game.me, me, meTrail], [game.ghost, ghost, ghostTrail]]) {
      const pos = toMap([b.x, b.y]);
      const h = b.tackT >= 0 ? w + (b.side === 1 ? 1 : -1) * TH * (1 - 2 * Math.min(1, b.tackT / 1.2)) : heading(b, w);
      AHW.poseBoat(g, pos, h, w, { w: P.w });
      AH.attr(trail, { points: AH.pts(b.trail.concat([pos])) });
    }
    const d = V.dir(w + 180);
    windA.set(V.sub(windC0, V.mul(d, 44)), V.add(windC0, V.mul(d, 44)));
    // Krimpen or ruimen for your boat: does the wind come more from ahead than on average?
    const lift = (game.me.side === 1 ? 1 : -1) * w;   // > 0: you can point higher (ruimer)
    const deg = Math.round(Math.abs(lift));
    if (hardT.value || game.state === 'ready') shiftTxt.textContent = '';
    else {
      shiftTxt.textContent = deg < 2 ? 'gemiddelde wind' : lift > 0 ? `ruimer, ${deg}°` : `krimper, ${deg}°`;
      AH.attr(shiftTxt, { fill: deg < 2 ? C.fg : lift > 0 ? C.vaart : C.kracht });
    }
    // The compass: your heading against your heading in the mean wind.
    rCompass.set(deg < 2 ? 'gemiddeld' : `${deg}° ${lift > 0 ? 'hoger' : 'lager'} dan gemiddeld`);
    const ahead = game.ghost.y - game.me.y;
    if (game.state === 'done') {
      const dt = game.ghost.done - game.me.done;
      rAhead.set(`${Math.round(Math.abs(dt))} s ${dt >= 0 ? 'eerder' : 'later'}`);
    } else rAhead.set(game.state === 'ready' ? '–' : `${Math.round(Math.abs(ahead))} m ${ahead >= 0 ? 'voor' : 'achter'}`);
    clock.textContent = `${Math.floor(game.t)} s`;
  }

  addEventListener('keydown', (e) => {
    if (game.state !== 'run' || e.key !== ' ') return;
    const r = root.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    e.preventDefault();
    tack(game.me);
  });

  root._game = game;              // for tests
  hardT.on(draw);
  reset();
  AH.loop(root, (dt) => {
    const w = windAt(game.t);
    if (!AH.reduceMotion) streaks.update(dt, V.mul(V.dir(w + 180), 30));
    if (game.state === 'run') {
      const n = 6, h = dt * FAST / n;
      for (let i = 0; i < n && game.state === 'run'; i++) step(h);
      game.trailT += dt;
      if (game.trailT > 0.15) {
        game.trailT = 0;
        for (const b of [game.me, game.ghost]) if (b.done === null) b.trail.push(toMap([b.x, b.y]));
      }
    }
    draw();
  });
});
