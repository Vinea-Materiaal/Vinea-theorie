/*
 * Vinea-theorie: kopie van Zeilnerd 3.2 (alleen de namen van de schepen: beladen/onbeladen).
 *
 * 3.2 Remweg. A noodstop for six vehicles side by side, in lanes on one scale (0–400 m).
 * The big ships use AHS.stop: full astern against their mass, with the water slowing them a
 * little. The duwbak (4 bakken, about 11,000 t) has twice the power. The car and the truck
 * brake on a dry road (7 and 5 m/s²). The oil tanker is the one of the presentation: 8.9 km
 * from 15 knots (28 km/u); its time is an estimate. All speeds are in km/u.
 * The animation runs five times faster than real.
 *
 * Vinea-theorie: duwbak en olietanker weg (de duwbak was elders al weg, de tanker past niet op de
 * schaal en staat in de tekst). Herkenbare voertuigen in plaats van stippen, en jouw boot op 150 m
 * voor de boeg: haalt het schip het?
 */
AH.viz('s3-2', ({ root, stage, controls }) => {
  const { C } = AH;
  let W = 760, LEFT = 205;
  const LANE = 58, TOP = 34, RIGHT = 40, MAXD = 400, FAST = 5;
  const KMH = AHS.KMH;

  // Each: name, start speed (m/s), and x(t) and v(t) of the stop.
  const brake = (v0, a) => ({ dist: v0 * v0 / (2 * a), time: v0 / a, x: (t) => (t >= v0 / a ? v0 * v0 / (2 * a) : v0 * t - a * t * t / 2), v: (t) => Math.max(0, v0 - a * t) });
  const ship = (sh, v0, opts) => {
    const r = AHS.stop(sh, v0, opts);
    const at = (t, k) => { const i = Math.min(r.path.length - 1, Math.floor(t / 0.25)); return r.path[i][k]; };
    return { dist: r.dist, time: r.time, x: (t) => at(t, 1), v: (t) => at(t, 2) };
  };
  const ITEMS = [
    { name: 'auto', kort: 'auto', v0: 50 * KMH, ...brake(50 * KMH, 7) },
    { name: 'vrachtwagen', kort: 'vrachtwagen', v0: 80 * KMH, ...brake(80 * KMH, 5) },
    { name: 'schip onbeladen', kort: 'onbeladen', v0: 18 * KMH, load: 0, ...ship(AHS.ship('vracht', 0), 18 * KMH) },
    { name: 'schip beladen', kort: 'beladen', v0: 13 * KMH, load: 1, ...ship(AHS.ship('vracht', 1), 13 * KMH) },
  ];
  const ME = 150;                                   // jouw boot: zoveel meter voor de boeg
  const LAST = Math.max(...ITEMS.map((it) => it.time));
  const H = TOP + ITEMS.length * LANE + 30;
  const X = (d) => LEFT + Math.min(d, MAXD) / MAXD * (W - LEFT - RIGHT);
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Remweg van een auto, een vrachtwagen en grote schepen naast elkaar' });
  s.classList.add('remweg');
  let lanes = [], clock = null;
  // Op een telefoon: smaller, met kortere namen (de tekening wordt anders onleesbaar klein).
  function build(n) {
  W = n ? 420 : 760; LEFT = n ? 178 : 205;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.textContent = '';
  AH.el('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, s);
  for (let d = 0; d <= MAXD; d += 50) {
    AH.el('line', { x1: X(d), x2: X(d), y1: TOP - 6, y2: H - 26, stroke: C.muted, 'stroke-opacity': d % 100 ? 0.12 : 0.3 }, s);
    if (d % (n ? 200 : 100) === 0) AH.text(s, X(d), H - 12, `${d} m`, { cls: 'lbl small', fill: C.muted });
  }
  clock = AH.text(s, W - RIGHT, 16, '', { cls: 'lbl', fill: C.fg, anchor: 'end' });
  lanes = ITEMS.map((it, i) => {
    const y = TOP + i * LANE + LANE / 2;
    AH.el('rect', { x: LEFT, y: y - LANE / 2 + 4, width: W - LEFT - RIGHT, height: LANE - 8, rx: 6, fill: i >= 2 ? C.water : '#eef1f7', opacity: 0.6 }, s);
    AH.text(s, LEFT - 80, y + 4, n ? it.kort : it.name, { cls: 'lbl small', fill: C.fg, anchor: 'end' });
    const trail = AH.el('rect', { x: LEFT, y: y - 3, height: 6, rx: 3, fill: C.kracht, opacity: 0.5 }, s);
    // Het voertuig zelf, met zijn voorkant op de plek waar hij is.
    const dot = AH.el('g', {}, s);
    const v = AH.el('g', { transform: `translate(0 ${y + 10})` }, dot);
    if (i === 0) {
      AH.el('path', { d: 'M-30 -4 L-29 -11 L-21 -12 L-15 -19 L-5 -19 L1 -12 L0 -4 Z', fill: C.title, stroke: C.hullLine, 'stroke-width': 1 }, v);
      AH.el('path', { d: 'M-19 -12 L-14 -17 L-10 -17 L-10 -12 Z M-8 -12 L-8 -17 L-5 -17 L-1 -12 Z', fill: '#cfe3f5' }, v);
      for (const cx of [-23, -6]) AH.el('circle', { cx, cy: -4, r: 3.6, fill: '#333', stroke: '#fff', 'stroke-width': 1 }, v);
    } else if (i === 1) {
      AH.el('rect', { x: -46, y: -24, width: 34, height: 19, rx: 1.5, fill: '#e9edf5', stroke: C.hullLine, 'stroke-width': 1 }, v);
      AH.el('path', { d: 'M-11 -5 L-11 -20 L-3 -20 L0 -12 L0 -5 Z', fill: C.title, stroke: C.hullLine, 'stroke-width': 1 }, v);
      AH.el('path', { d: 'M-9 -18 L-4 -18 L-2 -13 L-9 -13 Z', fill: '#cfe3f5' }, v);
      for (const cx of [-40, -28, -6]) AH.el('circle', { cx, cy: -4, r: 3.6, fill: '#333', stroke: '#fff', 'stroke-width': 1 }, v);
    } else {
      const sx = 0.62, sh = AHS.side(v, { sx, sy: 2.4 });
      sh.set({ kind: 'vracht', load: it.load });
      sh.pose([-sh.s.L * sx, 0]);
      AH.el('line', { x1: -sh.s.L * sx - 6, x2: 6, y1: 0, y2: 0, stroke: C.waterDeep, 'stroke-width': 1.5 }, v);
    }
    const txt = AH.text(s, 0, y - 18, '', { cls: 'lbl small', fill: C.fg, anchor: 'start' });
    return { it, y, trail, dot, txt };
  });

  // Jouw boot, 150 m voor de boeg van de schepen.
  const yMe0 = TOP + 2 * LANE + 4, yMe1 = TOP + 4 * LANE - 4;
  AH.el('line', { x1: X(ME), x2: X(ME), y1: yMe0, y2: yMe1, stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, s);
  AH.text(s, X(ME), TOP + 2 * LANE - 4, `jij, ${ME} m voor de boeg`, { cls: 'lbl small', fill: C.accent });
  for (const yy of [TOP + 2.5 * LANE + 10, TOP + 3.5 * LANE + 10]) {         // op de waterlijn van de baan
    AH.el('path', { d: `M${X(ME) - 9} ${yy - 5} L${X(ME) + 9} ${yy - 5} L${X(ME) + 7} ${yy} L${X(ME) - 7} ${yy} Z M${X(ME)} ${yy - 5} V${yy - 22} L${X(ME) + 9} ${yy - 7} L${X(ME)} ${yy - 7}`, fill: '#fff', stroke: C.hullLine, 'stroke-width': 1.2 }, s);
  }
  }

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
      AH.attr(L.dot, { transform: `translate(${X(x).toFixed(1)} 0)` });
      const off = x > MAXD;
      L.txt.textContent = off ? `→ ${fmtD(x)}` : v > 0.05 ? `${AH.fmt(v * 3.6, 0)} km/u` : `stil na ${fmtD(L.it.dist)}`;
      // Niet over jouw boot heen: vlak ervoor schuift de tekst naar rechts van je boot.
      let tx = X(x) + 10;
      if (L.it.load !== undefined && tx > X(ME) - 60 && tx < X(ME) + 16) tx = X(ME) + 16;
      AH.attr(L.txt, { x: Math.min(tx, W - RIGHT - 70) });
    }
    clock.textContent = running || t > 0 ? `${fmtT(t)} na de noodstop` : '';
    const past = ITEMS.slice(2).filter((it) => it.x(t) > ME).map((it) => it.name.replace('schip ', ''));
    if (!running && t === 0) verdict.set(`Druk op Noodstop! Alle vier remmen tegelijk, vanaf hun eigen snelheid. Jij ligt ${ME} m voor de boeg van de schepen.`);
    else if (t < ITEMS[1].time + 1) verdict.set('De auto en de vrachtwagen staan al bijna stil…');
    else if (t < LAST) verdict.set(past.length ? `Het ${past.join(' en het ')} schip vaart over jouw plek heen, terwijl het al remt.` : 'De schepen varen nog door, met vaart.', 'bad');
    else {
      const hit = ITEMS.slice(2).filter((it) => it.dist > ME);
      const safe = ITEMS.slice(2).filter((it) => it.dist <= ME);
      verdict.set(`${hit.length ? `Het ${hit.map((it) => it.name.replace('schip ', '')).join(' en het ')} schip vaart over jouw plek op ${ME} m heen, ook al remt het vol.` : ''}${safe.length ? ` Het ${safe.map((it) => it.name.replace('schip ', '')).join(' en het ')} schip staat net op tijd stil, met maar ${safe.map((it) => Math.round(ME - it.dist)).join(' en ')} m over.` : ''} Ga er nooit van uit dat een groot schip voor jou stopt.`, 'bad');
    }
  }
  AHS.narrow(stage, (n) => { build(n); draw(); });
  // Also with reduced motion: the animation only runs when you press the button.
  AH.loop(root, (dt) => {
    if (!running) return;
    t += dt * FAST;
    if (t > LAST + 5) running = false;
    draw();
  });
});
