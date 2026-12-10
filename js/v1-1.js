/* 1.1 Vectorspeeltuin: forces on one line, the parallellogram and ontbinden. */
AH.viz('v1-1', ({ stage, controls }) => {
  const { C, V } = AH;
  const RES = '#8f1424';        // resulterende kracht: darker red, so it stands apart from the two forces
  const K = 1;                  // pixels per newton (grid line every 10 N)
  const BOX = [-280, -200, 560, 400];
  const M = 14;                 // keep tips this far inside the drawing

  // Bigger labels inside the drawing when the stage is narrow (phones).
  function narrowLabels(id) {
    if (document.getElementById('narrow-' + id)) return;
    const st = document.createElement('style');
    st.id = 'narrow-' + id;
    st.textContent = `#${id} .stage.narrow .lbl { font-size: 20px; stroke-width: 5px; }
  #${id} .stage.narrow .lbl.big { font-size: 24px; }
  #${id} .stage.narrow .lbl.small { font-size: 17px; }
  #${id} .stage.narrow .pt-label { font-size: 19px; }`;
    document.head.appendChild(st);
  }

  // On a narrow screen the drawing is scaled down a lot, so the labels get bigger.
  let FS = 1;
  narrowLabels('v1-1');

  const s = AH.svg(stage, { viewBox: BOX, label: 'Twee krachten en hun resulterende kracht. Sleep de punten van de pijlen.' });
  AH.el('rect', { x: BOX[0], y: BOX[1], width: BOX[2], height: BOX[3], fill: '#fbfdff' }, s);
  const grid = AH.el('g', {}, s);
  const back = AH.el('g', {}, s);       // boat (ontbinden) and lanes
  const constr = AH.el('g', {}, s);     // dashed helper lines
  const arrows = AH.el('g', {}, s);
  const handles = AH.el('g', {}, s);
  const top = AH.el('g', {}, s);

  /* ---------- Small helpers ---------- */

  const N = (v) => `${Math.round(V.len(v) / K)} N`;
  const inBox = (p) => p[0] > BOX[0] + M && p[0] < BOX[0] + BOX[2] - M && p[1] > BOX[1] + M && p[1] < BOX[1] + BOX[3] - M;
  const dashLine = (parent, color = C.muted, dash = '6 5', w = 1.6) => AH.el('line', { stroke: color, 'stroke-width': w, 'stroke-dasharray': dash }, parent);
  const setLine = (l, a, b) => AH.attr(l, { x1: a[0], y1: a[1], x2: b[0], y2: b[1] });

  // A round handle with a large invisible touch area.
  function handle(color) {
    const g = AH.el('g', {}, handles);
    AH.el('circle', { r: 22, fill: 'transparent' }, g);
    AH.el('circle', { r: 8, fill: '#fff', stroke: color, 'stroke-width': 3 }, g);
    return { el: g, set(p) { AH.attr(g, { transform: `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})` }); }, show(on) { g.style.display = on ? '' : 'none'; } };
  }

  // Grid aligned to the aangrijpingspunt, so every square is 10 N.
  function drawGrid(o) {
    grid.textContent = '';
    for (let x = o[0] - Math.ceil((o[0] - BOX[0]) / 10) * 10; x < BOX[0] + BOX[2]; x += 10) {
      const major = Math.round((x - o[0]) / 10) % 5 === 0;
      AH.el('line', { x1: x, x2: x, y1: BOX[1], y2: BOX[1] + BOX[3], stroke: '#9fc4dc', 'stroke-opacity': major ? 0.55 : 0.22, 'stroke-width': 1 }, grid);
    }
    for (let y = o[1] - Math.ceil((o[1] - BOX[1]) / 10) * 10; y < BOX[1] + BOX[3]; y += 10) {
      const major = Math.round((y - o[1]) / 10) % 5 === 0;
      AH.el('line', { y1: y, y2: y, x1: BOX[0], x2: BOX[0] + BOX[2], stroke: '#9fc4dc', 'stroke-opacity': major ? 0.55 : 0.22, 'stroke-width': 1 }, grid);
    }
  }

  // Two-line label just beyond the tip of an arrow (tip t, direction u).
  function tipText(t, tip, u, lines) {
    const p = V.add(tip, V.mul(u, 22 * FS));
    const anchor = u[0] > 0.35 ? 'start' : u[0] < -0.35 ? 'end' : 'middle';
    const dy = (u[1] < -0.35 ? -22 : u[1] > 0.35 ? 8 : -8) * FS;
    t.textContent = '';
    lines.forEach((str, i) => {
      const sp = AH.el('tspan', { x: p[0], y: p[1] + dy + i * 18 * FS }, t);
      sp.textContent = str;
    });
    AH.attr(t, { 'text-anchor': anchor });
  }

  /* ---------- Shared drawing elements ---------- */

  const eq = AH.el('text', { x: 0, y: BOX[1] + 26, class: 'lbl big', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, top);
  const tsp = (str, fill) => { const t = AH.el('tspan', { fill }, eq); t.textContent = str; return t; };

  // Parallellogram / kop-staart helpers.
  const d1 = dashLine(constr), d2 = dashLine(constr);
  const ghost = AH.arrow(arrows, { color: C.krachtLicht, width: 4, dash: '8 6' });
  const a1 = AH.arrow(arrows, { color: C.kracht, width: 5, label: 'F1' });
  const a2 = AH.arrow(arrows, { color: C.kracht, width: 5, label: 'F2' });
  const aR = AH.arrow(arrows, { color: RES, width: 8, label: 'resulterende kracht', labelGap: 18 });
  const c1 = AH.arrow(arrows, { color: C.krachtLicht, width: 5, label: '', labelGap: 16 });
  const c2 = AH.arrow(arrows, { color: C.krachtLicht, width: 5, label: '', labelGap: 16 });
  const c1t = AH.text(arrows, 0, 0, '', { fill: C.kracht }), c2t = AH.text(arrows, 0, 0, '', { fill: C.kracht });
  const rLbl = AH.text(arrows, 0, 0, '', { fill: RES });
  const origin = AH.el('circle', { r: 6, fill: C.fg, stroke: '#fff', 'stroke-width': 2 }, arrows);
  const originLbl = AH.text(arrows, 0, 0, 'aangrijpingspunt', { cls: 'lbl small', fill: C.muted });

  const h1 = handle(C.kracht), h2 = handle(C.kracht);

  // Lanes for "op één lijn".
  const lanes = AH.el('g', {}, back);
  // Ontbinden: boat, two direction lines and their rotate handles.
  const boatG = AH.el('g', { opacity: 0.55 }, back);
  const boat = AH.boatTop(boatG, { s: 62 });
  // Which sign of `sail` puts the boom to starboard (core.js documents +, but draws it to port).
  const SB = AH.sailCurve([0, 0], 30, 1, 0)[12][0] > 0 ? 1 : -1;
  const dirLines = [dashLine(constr, C.fg, '2 6', 2.2), dashLine(constr, C.fg, '2 6', 2.2)];
  const dirLbl = [AH.text(constr, 0, 0, '', { fill: C.fg }), AH.text(constr, 0, 0, '', { fill: C.fg })];
  const hd = [handle(C.fg), handle(C.fg)];

  /* ---------- Controls ---------- */

  const mode = AH.choice(controls, {
    label: 'Kies',
    value: 'lijn',
    options: [{ value: 'lijn', label: 'Op één lijn' }, { value: 'para', label: 'Parallellogram' }, { value: 'ontb', label: 'Ontbinden' }],
  });
  const kop = AH.toggle(controls, { label: 'Kop aan staart', value: false });
  const snap = AH.toggle(controls, { label: 'Op het rooster (10 N)', value: true });
  const out = AH.readouts(controls);
  const r1 = out.add('F1', C.kracht);
  const r2 = out.add('F2', C.kracht);
  const rR = out.add('Resulterende kracht', RES);
  const rA = out.add('Hoek tussen F1 en F2', C.muted);
  const verdict = AH.verdict(controls);
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  AH.button(btns, { label: 'Opnieuw', secondary: true, onClick: () => { reset(); update(); } });
  const hint = AH.htmlEl('p', { class: 'legend', text: 'Sleep de rondjes.' }, controls);
  hint.style.margin = '0';

  /* ---------- State per mode ---------- */

  const L = { o: [-40, 0], f1: 100, f2: 125, lane: [-60, 0, 100] };   // lane y for F1, F2 and the result
  const P = { o: [-120, 110], f1: [150, -80], f2: [-60, -80] };
  const D = { o: [20, 10], f: [120, -90], dir: [0, 90] };                    // dir: bearings of the two directions

  function reset() {
    if (mode.value === 'lijn') Object.assign(L, { f1: 100, f2: 125 });
    if (mode.value === 'para') Object.assign(P, { f1: [150, -80], f2: [-60, -80] });
    if (mode.value === 'ontb') Object.assign(D, { f: [120, -90], dir: [0, 90] });
  }

  const snapV = (v) => snap.value ? [Math.round(v[0] / 10) * 10, Math.round(v[1] / 10) * 10] : v;
  const snapX = (x) => snap.value ? Math.round(x / 10) * 10 : Math.round(x);

  /* ---------- Dragging ---------- */

  AH.drag(h1.el, s, (p) => {
    if (mode.value === 'lijn') {
      L.f1 = AH.clamp(snapX(p[0] - L.o[0]), -200, 200);
      if (kop.value) L.f2 = laneClamp(L.f2);
    }
    else if (mode.value === 'para') setPara('f1', V.sub(p, P.o));
    else setOntb(V.sub(p, D.o));
    update();
  });
  AH.drag(h2.el, s, (p) => {
    if (mode.value === 'lijn') {
      const base = kop.value ? L.o[0] + L.f1 : L.o[0];
      L.f2 = laneClamp(AH.clamp(snapX(p[0] - base), -200, 200));
    } else if (mode.value === 'para') {
      const base = kop.value ? V.add(P.o, P.f1) : P.o;
      setPara('f2', V.sub(p, base));
    }
    update();
  });
  hd.forEach((h, i) => AH.drag(h.el, s, (p) => {
    let b = V.bearing(V.sub(p, D.o));
    b = Math.round(b / 5) * 5 % 360;
    // The two directions must differ, or the force cannot be split.
    const other = D.dir[1 - i];
    const diff = Math.abs(AH.angDiff(b, other));
    if (diff < 30 || diff > 150) return;
    D.dir[i] = b;
    update();
  }));

  // Keeps F2 and the resulterende kracht inside the drawing.
  function laneClamp(f2) {
    const lim = [BOX[0] + 16 - L.o[0], BOX[0] + BOX[2] - 16 - L.o[0]];
    return AH.clamp(f2, lim[0] - L.f1, lim[1] - L.f1);
  }

  // Sets a force in the parallellogram, but never lets a tip or the result leave the drawing.
  function setPara(key, v) {
    v = snapV(v);
    if (V.len(v) > 230) v = V.mul(v, 230 / V.len(v));
    const test = { ...P, [key]: v };
    const ok = (q) => inBox(V.add(P.o, q.f1)) && inBox(V.add(P.o, q.f2)) && inBox(V.add(P.o, V.add(q.f1, q.f2)));
    if (ok(test)) { P[key] = v; return; }
    // Walk back towards the old value until everything fits.
    let lo = 0, hi = 1;
    const old = P[key];
    for (let i = 0; i < 20; i++) {
      const m = (lo + hi) / 2;
      if (ok({ ...P, [key]: V.lerp(old, v, m) })) lo = m; else hi = m;
    }
    P[key] = snapV(V.lerp(old, v, lo));
    if (!ok(P)) P[key] = old;
  }

  function setOntb(v) {
    v = snapV(v);
    if (V.len(v) > 170) v = V.mul(v, 170 / V.len(v));
    if (V.len(v) < 10) return;
    D.f = v;
  }

  /* ---------- Drawing per mode ---------- */

  function setEq(parts) {
    eq.textContent = '';
    parts.forEach(([str, col]) => tsp(str, col));
  }

  function side(u, away) {
    // Label side for an arrow along u so that the label sits away from direction `away`.
    return V.dot(V.mul(V.perp(u), -1), away) > 0 ? -1 : 1;
  }

  function drawLijn() {
    const o = L.o;
    drawGrid(o);
    lanes.textContent = '';
    const [y1, y2, yR] = L.lane;
    // The object the forces pull on: a crate on the aangrijpingspunt.
    AH.el('rect', { x: o[0] - 16, y: y1 - 22, width: 32, height: y2 - y1 + 44, rx: 6, fill: '#e7d3b5', stroke: C.hullLine, 'stroke-width': 2 }, lanes);
    AH.el('line', { x1: BOX[0] + 10, x2: BOX[0] + BOX[2] - 10, y1: (y2 + yR) / 2 + 6, y2: (y2 + yR) / 2 + 6, stroke: C.muted, 'stroke-opacity': 0.4, 'stroke-width': 1.5 }, lanes);
    AH.el('line', { x1: o[0], x2: o[0], y1: y2 + 22, y2: yR, stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, lanes);
    for (const y of [y1, y2]) AH.el('circle', { cx: o[0], cy: y, r: 4, fill: C.fg }, lanes);
    AH.el('circle', { cx: o[0], cy: yR, r: 6, fill: C.fg, stroke: '#fff', 'stroke-width': 2 }, lanes);

    const t1 = [o[0] + L.f1, y1];
    const s2 = kop.value ? [o[0] + L.f1, y2] : [o[0], y2];
    const t2 = [s2[0] + L.f2, y2];
    const R = L.f1 + L.f2;
    a1.set([o[0], y1], t1).label('');
    a2.set(s2, t2).label('');
    aR.set([o[0], yR], [o[0] + R, yR]).label('');
    if (Math.abs(R) < 2) aR.show(false);
    // Labels just past the tips, where nothing else is drawn.
    // Beyond the tip when there is room, otherwise above the arrow, ending at the tip.
    const tipLbl = (x, y, v, str, col) => {
      const right = v > 0 || (v === 0 && x >= o[0]);
      const w = (str.length * 8.4 + 4) * FS + 20;
      const room = right ? BOX[0] + BOX[2] - x : x - BOX[0];
      if (room > w) AH.text(lanes, x + (right ? 20 : -20), y, str, { fill: col, anchor: right ? 'start' : 'end' });
      else AH.text(lanes, x, y - 20 * FS, str, { fill: col, anchor: right ? 'end' : 'start' });
    };
    tipLbl(t1[0], y1, L.f1, `F1 = ${Math.abs(L.f1)} N`, C.kracht);
    tipLbl(t2[0], y2, L.f2 || (kop.value ? L.f1 : 0), `F2 = ${Math.abs(L.f2)} N`, C.kracht);
    AH.text(lanes, o[0] + R / 2, yR + 26 * FS, `resulterende kracht ${Math.abs(R)} N`, { fill: RES });
    // Kop aan staart: a thin line from the tip of F1 down to where F2 now starts.
    ghost.show(false);
    if (kop.value) {
      AH.el('line', { x1: t1[0], x2: t1[0], y1, y2, stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, lanes);
      AH.el('line', { x1: t2[0], x2: t2[0], y1: y2, y2: yR, stroke: RES, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, lanes);
    }
    h1.set(t1); h2.set(t2);
    origin.style.display = 'none';
    originLbl.style.display = 'none';

    const same = Math.sign(L.f1) === Math.sign(L.f2) || L.f1 === 0 || L.f2 === 0;
    const a = Math.abs(L.f1), b = Math.abs(L.f2);
    const dirTxt = R > 0 ? ' naar rechts' : R < 0 ? ' naar links' : '';
    if (same) setEq([[`${a} N`, C.kracht], [' + ', C.fg], [`${b} N`, C.kracht], [' = ', C.fg], [`${Math.abs(R)} N${dirTxt}`, RES]]);
    else setEq([[`${Math.max(a, b)} N`, C.kracht], [' − ', C.fg], [`${Math.min(a, b)} N`, C.kracht], [' = ', C.fg], [`${Math.abs(R)} N${dirTxt}`, RES]]);

    r1.set(`${a} N ${L.f1 >= 0 ? '→' : '←'}`);
    r2.set(`${b} N ${L.f2 >= 0 ? '→' : '←'}`);
    rR.set(`${Math.abs(R)} N ${R > 0 ? '→' : R < 0 ? '←' : ''}`.trim());
    rA.set(same ? '0°' : '180°');
    if (R === 0) verdict.set('Even sterk tegen elkaar in: de resulterende kracht is 0 N. Niets beweegt.', 'good');
    else if (same) verdict.set('Dezelfde kant op: tel de krachten op.');
    else verdict.set('Tegen elkaar in: trek de krachten van elkaar af.');
  }

  function drawPara() {
    const o = P.o;
    drawGrid(o);
    const t1 = V.add(o, P.f1), t2 = V.add(o, P.f2), R = V.add(P.f1, P.f2), tR = V.add(o, R);
    // Dashed helper lines, parallel to the forces, meet at the tip of the resulterende kracht.
    setLine(d1, t1, tR); setLine(d2, t2, tR);
    d1.style.display = d2.style.display = '';
    const u1 = V.norm(P.f1), u2 = V.norm(P.f2), uR = V.norm(R);
    a1.set(o, t1).label(`F1 = ${N(P.f1)}`).place(0.55, side(u1, P.f2), 16 * FS);
    const s2 = kop.value ? t1 : o;
    if (kop.value) {
      ghost.show(true).set(o, t2);
      a2.set(t1, tR).label(`F2 = ${N(P.f2)}`).place(0.5, side(u2, V.mul(P.f1, -1)), 16 * FS);
    } else {
      ghost.show(false);
      a2.set(o, t2).label(`F2 = ${N(P.f2)}`).place(0.55, side(u2, P.f1), 16 * FS);
    }
    aR.set(o, tR).label('');
    if (V.len(R) < 3) aR.show(false);
    tipText(rLbl, tR, uR, ['resulterende kracht', N(R)]);
    h1.set(t1); h2.set(kop.value ? tR : t2);
    origin.style.display = '';
    AH.attr(origin, { cx: o[0], cy: o[1] });
    originLbl.style.display = '';
    AH.attr(originLbl, { x: o[0], y: o[1] + 20 * FS });
    setEq([['F1', C.kracht], [' + ', C.fg], ['F2', C.kracht], [' = ', C.fg], [`resulterende kracht ${N(R)}`, RES]]);

    const ang = Math.abs(AH.angDiff(V.bearing(P.f1), V.bearing(P.f2)));
    r1.set(N(P.f1)); r2.set(N(P.f2)); rR.set(N(R)); rA.set(`${Math.round(ang)}°`);
    const sum = Math.round(V.len(P.f1) + V.len(P.f2));
    rLbl.style.display = V.len(R) < 3 ? 'none' : '';
    if (V.len(R) < 3) verdict.set('De krachten heffen elkaar op: resulterende kracht 0 N.', 'good');
    else if (ang < 3) verdict.set(`Dezelfde richting: gewoon optellen, ${sum} N.`);
    else if (ang > 177) verdict.set('Tegen elkaar in: van elkaar aftrekken.');
    else if (ang < 90) verdict.set('Kleine hoek: de krachten helpen elkaar. Hoe kleiner de hoek, hoe groter de resulterende kracht.');
    else verdict.set('Grote hoek: de krachten werken elkaar deels tegen.');
  }

  function drawOntb() {
    const o = D.o;
    drawGrid(o);
    boat.pose([0, 10], 0).set({ sail: 22 * SB, jib: 16 * SB, bulge: 0.28, lee: 1 });
    const F = D.f, tF = V.add(o, F);
    const u = D.dir.map((b) => V.dir(b));
    const det = V.cross(u[0], u[1]);
    const a = V.cross(F, u[1]) / det, b = V.cross(u[0], F) / det;
    const p1 = V.mul(u[0], a), p2 = V.mul(u[1], b);
    // Direction lines across the drawing.
    u.forEach((d, i) => {
      setLine(dirLines[i], V.sub(o, V.mul(d, 600)), V.add(o, V.mul(d, 600)));
      const hp = V.add(o, V.mul(d, 145));
      hd[i].set(hp);
      // Label beside the handle: clockwise of the first direction, anticlockwise of the second.
      const off = V.mul(V.rot(d, i === 0 ? 90 : -90), 22 * FS);
      const anchor = off[0] > 5 ? 'start' : off[0] < -5 ? 'end' : 'middle';
      AH.attr(dirLbl[i], { x: hp[0] + off[0], y: hp[1] + off[1], 'text-anchor': anchor });
    });
    const standard = D.dir[0] === 0 && D.dir[1] === 90;
    dirLbl[0].textContent = standard ? 'vooruit' : 'richting 1';
    dirLbl[1].textContent = standard ? 'opzij' : 'richting 2';
    // Parallellogram back from the tip of the force.
    setLine(d1, tF, V.add(o, p1)); setLine(d2, tF, V.add(o, p2));
    d1.style.display = d2.style.display = '';
    c1.set(o, V.add(o, p1)); c2.set(o, V.add(o, p2));
    const name1 = standard ? 'voortstuwing ' : '', name2 = standard ? 'dwarskracht ' : '';
    const place = (t, p, other, str) => {
      const uu = V.norm(p);
      const sd = side(uu, other);
      // Beside the arrow, near its tip, on the side away from the other part.
      const m = V.add(o, V.mul(p, Math.max(0.5, 1 - 40 / Math.max(1, V.len(p)))));
      const off = V.mul(V.perp(uu), -16 * FS * sd);
      const anchor = off[0] > 5 ? 'start' : off[0] < -5 ? 'end' : 'middle';
      AH.attr(t, { x: m[0] + off[0], y: m[1] + off[1] + (Math.abs(off[0]) <= 5 ? Math.sign(off[1]) * 4 : 0), 'text-anchor': anchor });
      t.textContent = str;
      t.style.display = V.len(p) < 6 ? 'none' : '';
    };
    place(c1t, p1, p2, `${name1}${Math.round(Math.abs(a) / K)} N`);
    place(c2t, p2, p1, `${name2}${Math.round(Math.abs(b) / K)} N`);
    aR.set(o, tF).label('');
    tipText(rLbl, tF, V.norm(F), [standard ? 'zeilkracht' : 'kracht', N(F)]);
    rLbl.style.display = '';
    h1.set(tF);
    origin.style.display = '';
    AH.attr(origin, { cx: o[0], cy: o[1] });
    originLbl.style.display = 'none';
    setEq(standard
      ? [['zeilkracht', RES], [' = ', C.fg], ['voortstuwing', C.kracht], [' + ', C.fg], ['dwarskracht', C.kracht]]
      : [['kracht', RES], [' = ', C.fg], ['deel 1', C.kracht], [' + ', C.fg], ['deel 2', C.kracht]]);

    r1.set(`${Math.round(Math.abs(a) / K)} N${a < -0.5 ? ' (achteruit)' : ''}`);
    r2.set(`${Math.round(Math.abs(b) / K)} N`);
    rR.set(N(F));
    rA.set(`${Math.round(Math.abs(AH.angDiff(D.dir[0], D.dir[1])))}°`);
    if (a < -0.5 && standard) verdict.set('De kracht wijst naar achteren: de boot remt af.', 'bad');
    else if (standard) verdict.set('Alleen de voortstuwing duwt de boot vooruit. De dwarskracht duwt hem opzij.');
    else verdict.set('Draai de stippellijnen: de twee delen samen geven weer dezelfde kracht.');
  }

  function update() {
    const m = mode.value;
    const lijn = m === 'lijn', para = m === 'para', ontb = m === 'ontb';
    lanes.style.display = lijn ? '' : 'none';
    rLbl.style.display = lijn ? 'none' : '';
    boatG.style.display = ontb ? '' : 'none';
    dirLines.forEach((l) => { l.style.display = ontb ? '' : 'none'; });
    dirLbl.forEach((l) => { l.style.display = ontb ? '' : 'none'; });
    hd.forEach((h) => h.show(ontb));
    a1.show(!ontb); a2.show(!ontb); h2.show(!ontb);
    c1.show(ontb); c2.show(ontb);
    c1t.style.display = c2t.style.display = ontb ? '' : 'none';
    kop.el.style.display = ontb ? 'none' : '';
    if (!para && !ontb) { d1.style.display = d2.style.display = 'none'; }
    if (ontb) ghost.show(false);
    aR.show(true);
    r1.row.firstChild.textContent = ontb ? (D.dir[0] === 0 && D.dir[1] === 90 ? 'Voortstuwing' : 'Deel 1') : 'F1';
    r2.row.firstChild.textContent = ontb ? (D.dir[0] === 0 && D.dir[1] === 90 ? 'Dwarskracht' : 'Deel 2') : 'F2';
    rR.row.firstChild.textContent = ontb ? 'Kracht' : 'Resulterende kracht';
    rA.row.firstChild.textContent = ontb ? 'Hoek tussen de richtingen' : 'Hoek tussen F1 en F2';
    if (lijn) drawLijn();
    else if (para) drawPara();
    else drawOntb();
  }

  mode.on(update);
  kop.on(update);
  snap.on(update);
  new ResizeObserver(() => {
    const k = stage.clientWidth > 0 && stage.clientWidth < 520 ? 1.45 : 1;
    if (k === FS) return;
    FS = k;
    stage.classList.toggle('narrow', k > 1);
    update();
  }).observe(stage);
  update();
});

