/*
 * Vinea-theorie: kopie van Zeilnerd 3.2 (alleen de namen van de schepen: beladen/onbeladen).
 *
 * 3.2 Remweg. A noodstop for six vehicles side by side, in lanes on one scale (0–400 m).
 * The big ships use AHS.stop: full astern against their mass, with the water slowing them a
 * little. The duwbak (4 bakken, about 11,000 t) has twice the power. The car and the truck
 * brake on a dry road (7 and 5 m/s²). The oil tanker is the one of the presentation: 8.9 km
 * from 15 knots (28 km/u); its time is an estimate. All speeds are in km/u.
 * The animation runs five times faster than real.
 */
AH.viz('s3-2', ({ root, stage, controls }) => {
  const { C } = AH;
  const W = 760, LANE = 46, TOP = 34, LEFT = 135, RIGHT = 40, MAXD = 400, FAST = 5;
  const KMH = AHS.KMH;

  // Each: name, start speed (m/s), and x(t) and v(t) of the stop.
  const brake = (v0, a) => ({ dist: v0 * v0 / (2 * a), time: v0 / a, x: (t) => (t >= v0 / a ? v0 * v0 / (2 * a) : v0 * t - a * t * t / 2), v: (t) => Math.max(0, v0 - a * t) });
  const ship = (sh, v0, opts) => {
    const r = AHS.stop(sh, v0, opts);
    const at = (t, k) => { const i = Math.min(r.path.length - 1, Math.floor(t / 0.25)); return r.path[i][k]; };
    return { dist: r.dist, time: r.time, x: (t) => at(t, 1), v: (t) => at(t, 2) };
  };
  const duw = AHS.ship('vracht', 1);
  const duwbak = { ...duw, mass: duw.mass * 3.3, T: 3.5 };          // 4 bakken and a pusher
  const tanker = (() => { const v0 = 28 * KMH, d = 8900, a = v0 * v0 / (2 * d); return brake(v0, a); })();
  const ITEMS = [
    { name: 'auto', v0: 50 * KMH, ...brake(50 * KMH, 7) },
    { name: 'vrachtwagen', v0: 80 * KMH, ...brake(80 * KMH, 5) },
    { name: 'schip onbeladen', v0: 18 * KMH, ...ship(AHS.ship('vracht', 0), 18 * KMH) },
    { name: 'schip beladen', v0: 13 * KMH, ...ship(AHS.ship('vracht', 1), 13 * KMH) },
    { name: 'duwbak 4 bakken', v0: 12 * KMH, ...ship(duwbak, 12 * KMH, { Frev: 140e3 }) },
    { name: 'olietanker', v0: 28 * KMH, ...tanker },
  ];
  const H = TOP + ITEMS.length * LANE + 30;
  const X = (d) => LEFT + Math.min(d, MAXD) / MAXD * (W - LEFT - RIGHT);

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Remweg van een auto, een vrachtwagen en grote schepen naast elkaar' });
  s.classList.add('remweg');
  AH.el('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, s);
  for (let d = 0; d <= MAXD; d += 50) {
    AH.el('line', { x1: X(d), x2: X(d), y1: TOP - 6, y2: H - 26, stroke: C.muted, 'stroke-opacity': d % 100 ? 0.12 : 0.3 }, s);
    if (d % 100 === 0) AH.text(s, X(d), H - 12, `${d} m`, { cls: 'lbl small', fill: C.muted });
  }
  const clock = AH.text(s, W - RIGHT, 16, '', { cls: 'lbl', fill: C.fg, anchor: 'end' });
  const lanes = ITEMS.map((it, i) => {
    const y = TOP + i * LANE + LANE / 2;
    AH.el('rect', { x: LEFT, y: y - LANE / 2 + 4, width: W - LEFT - RIGHT, height: LANE - 8, rx: 6, fill: i >= 2 ? C.water : '#eef1f7', opacity: 0.6 }, s);
    AH.text(s, LEFT - 8, y, it.name, { cls: 'lbl small', fill: C.fg, anchor: 'end' });
    const trail = AH.el('rect', { x: LEFT, y: y - 3, height: 6, rx: 3, fill: C.kracht, opacity: 0.5 }, s);
    const dot = AH.el('circle', { r: 7, cy: y, fill: i >= 2 ? '#2b3550' : C.title, stroke: '#fff', 'stroke-width': 2 }, s);
    const txt = AH.text(s, 0, y - 13, '', { cls: 'lbl small', fill: C.fg, anchor: 'start' });
    return { it, y, trail, dot, txt };
  });

  /* ---------- Controls ---------- */
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  AH.button(btns, { label: 'Noodstop!', onClick: () => start() });
  const out = AH.readouts(controls);
  const rows = ITEMS.slice(2).map((it) => out.add(it.name));
  const verdict = AH.verdict(controls);
  const fmtT = (t) => (t < 90 ? `${Math.round(t)} s` : `${Math.round(t / 60)} min`);
  const fmtD = (d) => (d >= 1000 ? `${AH.fmt(d / 1000, 1)} km` : `${Math.round(d)} m`);
  ITEMS.slice(2).forEach((it, i) => rows[i].set(`${fmtD(it.dist)}, ${fmtT(it.time)}`));

  let t = 0, running = false;
  function start() { t = 0; running = true; draw(); }
  function draw() {
    for (const L of lanes) {
      const x = L.it.x(t), v = L.it.v(t);
      AH.attr(L.trail, { width: Math.max(0, X(x) - LEFT) });
      AH.attr(L.dot, { cx: X(x) });
      const off = x > MAXD;
      L.txt.textContent = off ? `→ ${fmtD(x)}` : v > 0.05 ? `${AH.fmt(v * 3.6, 0)} km/u` : `stil na ${fmtD(L.it.dist)}`;
      AH.attr(L.txt, { x: Math.min(X(x) + 10, W - RIGHT - 70) });
    }
    clock.textContent = running || t > 0 ? `${fmtT(t)} na de noodstop` : '';
    if (!running && t === 0) verdict.set('Druk op Noodstop! Alle zes remmen tegelijk, vanaf hun eigen snelheid.');
    else if (t < ITEMS[1].time + 1) verdict.set('De auto en de vrachtwagen staan al bijna stil…');
    else if (t < ITEMS[3].time) verdict.set('De grote schepen varen nog door, met vaart.', 'bad');
    else verdict.set('Een vol schip vaart na een noodstop honderden meters door, en de tanker bijna 9 km. Ga er nooit van uit dat een groot schip voor jou stopt.', 'bad');
  }
  draw();
  // Also with reduced motion: the animation only runs when you press the button.
  AH.loop(root, (dt) => {
    if (!running) return;
    t += dt * FAST;
    if (t > ITEMS[4].time + 5) running = false;
    draw();
  });
});
