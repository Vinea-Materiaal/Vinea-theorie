/*
 * 11.2 Laylijn. From the start you sail over stuurboord to the left. When do you tack to reach
 * the bovenboei? Tack on the laylijn and you fetch it in one go. Too early: on bakboord you
 * reach the other laylijn and need two more tacks. Too late (overzeild): you sail the last
 * stretch freer than needed. Boat speeds from the polar of the boat of the site (wedstrijd.js),
 * plus an estimated loss per tack: more for the Topaz (a cat stops in the wind), a little
 * more for the heavy Polyvalk.
 * World in metres: x to the right, y down; the wind comes from the top.
 */
AH.viz('v11-2', ({ stage, controls }) => {
  const { C, V } = AH;
  const BOOT = matchMedia('(max-width: 860px)').matches ? 16 : 10;   // op een telefoon de boten groter dan op schaal
  const TACK = AHW.SITE.tack;                     // s lost per tack (estimate, per boat)
  const S = [60, 0], M = [0, -200];               // start and bovenboei
  const X0 = -230, X1 = 130, Y0 = -235, Y1 = 30, PX = 2.4;
  const W_PX = (X1 - X0) * PX, H_PX = (Y1 - Y0) * PX;
  const toMap = (p) => [(p[0] - X0) * PX, (p[1] - Y0) * PX];

  /* ---------- Drawing ---------- */
  const s = AH.svg(stage, { viewBox: [0, 0, W_PX, H_PX], label: 'Een kruisrak van boven: de start, de bovenboei, de laylijnen en de koers die je vaart' });
  s.classList.add('start-map');
  AH.el('rect', { x: 0, y: 0, width: W_PX, height: H_PX, fill: C.water }, s);
  const streaks = AH.windStreaks(s, { box: [0, 0, W_PX, H_PX], n: 30, color: C.werkelijk });
  const layEls = [0, 1].map(() => AH.el('line', { stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '8 6', opacity: 0.8 }, s));
  const layLbl = AH.text(s, 0, 0, 'laylijn', { cls: 'lbl', fill: C.accent });
  const ideal = AH.el('polyline', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '2 6', opacity: 0.9 }, s);
  const path = AH.el('polyline', { fill: 'none', stroke: C.fg, 'stroke-width': 4, 'stroke-linejoin': 'round' }, s);
  const tackDots = AH.el('g', {}, s);
  AH.el('circle', { cx: toMap(M)[0], cy: toMap(M)[1], r: 10, fill: '#ffd23f', stroke: C.hullLine, 'stroke-width': 2 }, s);
  AH.text(s, toMap(M)[0] + 16, toMap(M)[1] - 4, 'bovenboei', { cls: 'lbl', anchor: 'start' });
  AH.text(s, toMap(S)[0] + 14, toMap(S)[1] + 6, 'start', { cls: 'lbl', anchor: 'start' });
  AH.arrow(s, { color: C.werkelijk, width: 6, label: 'wind', side: 1 }).set([W_PX - 100, 24], [W_PX - 100, 84]);
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: BOOT, crew: 2, type: AHW.SITE.key });
  const tag = AH.text(s, 0, 0, '', { cls: 'lbl big', fill: C.title });

  /* ---------- Controls ---------- */
  const windC = AH.choice(controls, { label: 'Wind', value: 'matig', options: Object.entries(AHZ.WINDS).map(([k, w]) => ({ value: k, label: `${w.name} ${w.tws10} kn` })) });
  const tackSl = AH.slider(controls, { label: 'Overstag na', min: 20, max: 300, step: 1, value: 120, fmt: (v) => `${v} m` });
  const out = AH.readouts(controls);
  const rTime = out.add('Tijd tot de boei');
  const rTacks = out.add('Keer overstag');
  const rLoss = out.add('Verlies', C.kracht);
  const verdict = AH.verdict(controls);

  // Where the lines p + t·d and q + u·e cross: returns t.
  const cross = (p, d, q, e) => V.cross(V.sub(q, p), e) / V.cross(d, e);

  /*
   * The course for a tack after `dist` metres over stuurboord. Returns the points, the time
   * (s) and the number of tacks. P is the polar.
   */
  function course(dist, P) {
    const th = P.up.twa, vUp = P.up.v;
    const stb = V.dir(-th), port = V.dir(th);
    const T = V.add(S, V.mul(stb, dist));
    const side = V.cross(port, V.sub(M, T));                   // > 0: the mark lies left of the bakboord course
    if (side <= 1e-6) {
      // Too early (or exactly on it): bakboord until the stuurboord laylijn, then tack again.
      const u = cross(T, port, M, V.dir(180 - th));
      const U = V.add(T, V.mul(port, u));
      const exact = V.len(V.sub(U, M)) < 1;
      return { pts: exact ? [S, T, M] : [S, T, U, M], time: (dist + u + (exact ? 0 : V.len(V.sub(M, U)))) / vUp + TACK * (exact ? 1 : 2), tacks: exact ? 1 : 2, T, late: false, early: !exact };
    }
    // Overzeild: straight to the mark on a freer course.
    const d = V.sub(M, T), twa = Math.abs(AH.angDiff(V.bearing(d), 0));
    return { pts: [S, T, M], time: dist / vUp + TACK + V.len(d) / P.at(twa), tacks: 1, T, late: true, twa };
  }

  function update() {
    const P = AHW.SITE.polar(AHW.tws(windC.value));
    const th = P.up.twa;
    // The perfect tack: where the stuurboord course meets the bakboord laylijn.
    const best = cross(S, V.dir(-th), M, V.dir(180 + th));
    const ideal1 = course(best, P);
    // Within 3 m of the laylijn counts as on it.
    const c = course(Math.abs(tackSl.value - best) < 3 ? best : tackSl.value, P);
    AH.attr(path, { points: AH.pts(c.pts.map(toMap)) });
    AH.attr(ideal, { points: AH.pts(ideal1.pts.map(toMap)) });
    tackDots.replaceChildren();
    c.pts.slice(1, -1).forEach((p) => AH.el('circle', { cx: toMap(p)[0], cy: toMap(p)[1], r: 6, fill: C.title, stroke: '#fff', 'stroke-width': 2 }, tackDots));
    [-1, 1].forEach((k, i) => {
      const e = toMap(V.add(M, V.mul(V.dir(180 + k * th), 330)));
      AH.attr(layEls[i], { x1: toMap(M)[0], y1: toMap(M)[1], x2: e[0], y2: e[1] });
    });
    const lp = toMap(V.add(M, V.mul(V.dir(180 + th), 120)));
    AH.attr(layLbl, { x: lp[0] - 16, y: lp[1], 'text-anchor': 'end' });
    // The boat on its tack point, on its new course.
    const tp = toMap(c.T);
    AHW.poseBoat(boat, tp, c.late ? V.bearing(V.sub(M, c.T)) : th, 0, { w: P.w });
    AH.attr(tag, BOOT > 10 ? { x: tp[0] - 34, y: tp[1] + 46 } : { x: tp[0] - 22, y: tp[1] + 36 });
    tag.textContent = c.late ? 'overzeild' : c.early ? 'te vroeg' : 'op de laylijn';
    AH.attr(tag, { 'text-anchor': 'end' });
    const loss = c.time - ideal1.time;
    rTime.set(`${Math.round(c.time)} s`);
    rTacks.set(String(c.tacks));
    rLoss.set(loss < 0.5 ? '–' : `${Math.round(loss)} s · ${Math.round(loss * P.up.vmg)} m`);
    if (c.late) verdict.set(`Overzeild: het laatste stuk vaar je ${Math.round(c.twa)}° van de wind, ruimer dan nodig. Dat kost ${Math.round(loss)} s.`, 'bad');
    else if (c.early) verdict.set(`Te vroeg overstag: je haalt de boei niet en moet nog een keer overstag. Dat kost ${Math.round(loss)} s.`, loss < 5 ? null : 'bad');
    else verdict.set('Precies op de laylijn: je haalt de boei met één keer overstag.', 'good');
  }

  windC.on(update);
  tackSl.on(update);
  update();
  if (AH.reduceMotion) streaks.update(0, [0, 30]);
  AH.loop(stage.closest('.viz'), (dt) => { if (!AH.reduceMotion) streaks.update(dt, [0, 30]); });
});
