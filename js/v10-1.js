/*
 * 10.1 Welke kant van de lijn? The start line from above, with the bovenboei. Turn the wind and
 * move the bovenboei. For every point on the line: the time to the bovenboei with the polar of
 * the boat of the site (wedstrijd.js). Within the laylines only the distance into the wind counts (you
 * kruis at the best VMG, the number of tacks aside); outside them you sail straight at the
 * boei on a freer course. The difference is shown in metres: how far ahead a boat from that
 * point is of one from the worst point.
 * World in metres: x to the right, y down. Wind and headings are bearings.
 */
AH.viz('v10-1', ({ stage, controls }) => {
  const { C, V } = AH;
  const PIN = [-50, 0], SHIP = [50, 0];
  const D = 140;                                  // line to bovenboei, m
  const X0 = -150, X1 = 150, Y0 = -165, Y1 = 40, PX = 2.4;
  const W_PX = (X1 - X0) * PX, H_PX = (Y1 - Y0) * PX;
  const toMap = (p) => [(p[0] - X0) * PX, (p[1] - Y0) * PX];
  const P = AHW.SITE.polar(AHW.tws('matig'));
  const N = 24;                                   // segments of the line

  /* ---------- Drawing ---------- */
  const s = AH.svg(stage, { viewBox: [0, 0, W_PX, H_PX], label: 'De startlijn en de bovenboei van boven, met de wind en de laylijnen' });
  s.classList.add('start-map');
  AH.el('rect', { x: 0, y: 0, width: W_PX, height: H_PX, fill: C.water }, s);
  const streaks = AH.windStreaks(s, { box: [0, 0, W_PX, H_PX], n: 30, color: C.werkelijk });
  const lay = [0, 1].map(() => AH.el('line', { stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '8 6', opacity: 0.7 }, s));
  const layLbl = AH.text(s, 0, 0, 'laylijn', { cls: 'lbl', fill: C.accent });
  const square = AH.el('line', { stroke: C.fg, 'stroke-width': 2, 'stroke-dasharray': '3 5' }, s);
  const squareLbl = AH.text(s, 0, 0, 'haaks op de wind', { cls: 'lbl', fill: C.fg, anchor: 'start' });
  const segs = [];
  for (let i = 0; i < N; i++) segs.push(AH.el('line', { 'stroke-width': 9, 'stroke-linecap': 'butt' }, s));
  AH.el('circle', { cx: toMap(PIN)[0], cy: toMap(PIN)[1], r: 9, fill: '#ff8c1a', stroke: C.hullLine, 'stroke-width': 2 }, s);
  const shipG = AH.el('g', {}, s);
  AH.el('path', { d: AH.pathD([[0, -8], [2.2, -4], [2.2, 6], [-2.2, 6], [-2.2, -4]].map((p) => V.mul(p, PX * 1.6)), true), fill: '#fff', stroke: C.hullLine, 'stroke-width': 2 }, shipG);
  const pinLbl = AH.text(s, toMap(PIN)[0], toMap(PIN)[1] + 44, '', { cls: 'lbl big' });
  const shipLbl = AH.text(s, toMap(SHIP)[0] + 8, toMap(SHIP)[1] + 44, '', { cls: 'lbl big' });
  const markEl = AH.el('circle', { r: 10, fill: '#ffd23f', stroke: C.hullLine, 'stroke-width': 2 }, s);
  const markLbl = AH.text(s, 0, 0, 'bovenboei', { cls: 'lbl', anchor: 'start' });
  const windA = AH.arrow(s, { color: C.werkelijk, width: 6, label: 'wind', side: 1 });
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: 10, crew: 2, type: AHW.SITE.key });

  /* ---------- Controls ---------- */
  const side = (v, l, r) => (Math.abs(v) < 0.5 ? 'recht' : `${Math.round(Math.abs(v))}° naar ${v < 0 ? l : r}`);
  const windSl = AH.slider(controls, { label: 'Wind', min: -20, max: 20, step: 1, value: 8, fmt: (v) => side(v, 'links', 'rechts') });
  const markSl = AH.slider(controls, { label: 'Bovenboei', min: -60, max: 60, step: 1, value: 0, fmt: (v) => side(v, 'links', 'rechts') });
  const noseT = AH.toggle(controls, { label: 'Neus in de wind', value: false });
  const out = AH.readouts(controls);
  const rFav = out.add('Gunstige kant');
  const rGain = out.add('Voorsprong');
  const verdict = AH.verdict(controls);

  /* ---------- Time to the bovenboei ---------- */
  const up = (wind) => V.dir(wind);
  function timeTo(p, m, wind) {
    const d = V.sub(m, p), dist = V.len(d);
    const beta = Math.abs(AH.angDiff(V.bearing(d), wind));
    if (beta <= P.up.twa) return V.dot(d, up(wind)) / P.up.vmg;    // kruisen
    return dist / P.at(beta);                                       // straight there, freer
  }

  function update() {
    const wind = windSl.value;
    const m = V.mul(V.dir(markSl.value), D);
    // Time from each point of the line; the gain in metres against the worst point.
    const pts = [];
    for (let i = 0; i <= N; i++) pts.push(V.lerp(PIN, SHIP, i / N));
    const T = pts.map((p) => timeTo(p, m, wind));
    const worst = Math.max(...T), best = Math.min(...T);
    const gain = (t) => (worst - t) * P.up.vmg;
    const span = Math.max(gain(best), 0.5);
    for (let i = 0; i < N; i++) {
      const a = toMap(pts[i]), b = toMap(pts[i + 1]);
      const g = gain((T[i] + T[i + 1]) / 2) / span;
      const col = gain(best) < 0.5 ? C.vaart : `hsl(${Math.round(g * 120)}, 65%, 45%)`;
      AH.attr(segs[i], { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: col });
    }
    pinLbl.textContent = `+${Math.round(gain(T[0]))} m`;
    shipLbl.textContent = `+${Math.round(gain(T[N]))} m`;
    // Bovenboei, laylines and the line square to the wind.
    const mp = toMap(m);
    AH.attr(markEl, { cx: mp[0], cy: mp[1] });
    AH.attr(markLbl, { x: mp[0] + 16, y: mp[1] });
    [-1, 1].forEach((k, i) => {
      const e = V.add(m, V.mul(V.dir(wind + 180 + k * P.up.twa), 260));
      AH.attr(lay[i], { x1: mp[0], y1: mp[1], x2: toMap(e)[0], y2: toMap(e)[1] });
    });
    // Label on the layline that runs into the middle of the drawing.
    const k = m[0] < 0 ? -1 : 1;
    const lp = toMap(V.add(m, V.mul(V.dir(wind + 180 + k * P.up.twa), 55)));
    AH.attr(layLbl, { x: lp[0] - k * 34, y: lp[1] });
    const shipAt = toMap(V.add(SHIP, [2.2, 0]));
    AH.attr(shipG, { transform: `translate(${shipAt[0]} ${shipAt[1]}) rotate(${wind})` });
    const mid = V.mul(V.add(PIN, SHIP), 0.5);
    const sq = V.dir(wind + 90);
    const a = toMap(V.sub(mid, V.mul(sq, 75))), b = toMap(V.add(mid, V.mul(sq, 75)));
    AH.attr(square, { x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
    AH.attr(squareLbl, { x: b[0] + 6, y: b[1] - 10 });
    square.style.display = squareLbl.style.display = boatG.style.display = noseT.value ? '' : 'none';
    AHW.poseBoat(boat, toMap(mid), wind, wind, { w: AHW.tws('matig'), v: 0, main: 0, jib: 0 });
    const c = [W_PX - 90, 60], d = V.dir(wind + 180);
    windA.set(V.sub(c, V.mul(d, 36)), V.add(c, V.mul(d, 36)));
    if (AH.reduceMotion) streaks.update(0, V.mul(d, 30));
    // Words.
    const diff = Math.abs(gain(T[0]) - gain(T[N]));
    const fav = diff < 1 ? null : T[0] < T[N] ? 'boei' : 'startschip';
    rFav.set(fav === null ? 'maakt niet uit' : fav === 'boei' ? 'bij de boei' : 'bij het startschip');
    rGain.set(fav === null ? '–' : `${Math.round(diff)} m`);
    const inside = T.every((t, i) => Math.abs(AH.angDiff(V.bearing(V.sub(m, pts[i])), wind)) <= P.up.twa);
    if (fav === null) verdict.set('De lijn ligt haaks op de wind: overal starten is even goed.');
    else if (inside) verdict.set(`De wind komt van de kant van ${fav === 'boei' ? 'de boei' : 'het startschip'}. Daar ligt de lijn dichter bij de bovenboei: je wint ${Math.round(diff)} m.`);
    else verdict.set(`De bovenboei ligt ver opzij, buiten de laylijn. Vanaf ${fav === 'boei' ? 'de boei' : 'het startschip'} is de weg korter: je wint ${Math.round(diff)} m.`);
  }

  [windSl, markSl, noseT].forEach((c) => c.on(update));
  update();
  AH.loop(stage.closest('.viz'), (dt) => { if (!AH.reduceMotion) streaks.update(dt, V.mul(V.dir(windSl.value + 180), 30)); });
});
