/*
 * 3.2 Zeil als vleugel: a horizontal section through the sail in the schijnbare wind.
 * The flow and the pressure colors come from potential flow around a circular arc
 * (window.AH3, defined in v3-1.js). Potential flow never stalls, so for an overtrokken sail
 * a separated wake with eddies is blended in by hand on the lee side. The force numbers come
 * from AHM.sailCoeffs, like everywhere else on the site.
 */
AH.viz('v3-2', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const W = 620, H = 420;
  const S = 230;                       // pixels per chord
  const LE = [205, 165];               // the mast (luff) on screen; the sail swings around it
  const AWS = 12;                      // schijnbare wind for the force numbers, knots
  const AREA = Number(root.dataset.zeiloppervlak) || (AHM.P.mainArea + AHM.P.jibArea);
  const Q = 0.5 * AHM.RHO_AIR * Math.pow(AWS * AHM.KN, 2) * AREA;   // N per unit coefficient
  const FS = 0.36;                     // pixels per newton
  const SPEED = 0.36;                  // particle speed in chords per second
  const smooth = (x) => { const t = AH.clamp(x, 0, 1); return t * t * (3 - 2 * t); };

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Doorsnede van het zeil in de schijnbare wind, met de stroming, de druk en de zeilkracht' });
  const field = AH.el('image', { x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, s);
  const linesEl = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-opacity': 0.18, 'stroke-width': 1.2 }, s);
  const partsEl = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-opacity': 0.65, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, s);
  const eddyG = AH.el('g', { fill: 'none', stroke: C.fg, 'stroke-width': 2, 'stroke-linecap': 'round' }, s);
  const eddyEls = [];
  for (let i = 0; i < 12; i++) eddyEls.push(AH.el('path', {}, eddyG));
  const sailEl = AH.el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s);
  const ttG = AH.el('g', {}, s);
  const TT = '#e8178a';                // tell-tale color (only used for these threads)
  const ttEls = [0, 1].map(() => {
    const g = AH.el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, ttG);
    const under = AH.el('path', { stroke: '#fff', 'stroke-width': 6 }, g);
    const top = AH.el('path', { stroke: TT, 'stroke-width': 3 }, g);
    return { setAttribute: (k, v) => { under.setAttribute(k, v); top.setAttribute(k, v); } };
  });
  const ttLbl = [AH.text(ttG, 0, 0, 'lij', { cls: 'lbl small', fill: C.fg }), AH.text(ttG, 0, 0, 'loef', { cls: 'lbl small', fill: C.fg })];
  AH.el('circle', { cx: LE[0], cy: LE[1], r: 6, fill: C.hullLine }, s);
  const lowLbl = AH.text(s, 0, 0, 'lage druk', { cls: 'lbl', fill: '#2a5fb0' });
  const highLbl = AH.text(s, 0, 0, 'hoge druk', { cls: 'lbl', fill: '#b33a22' });
  const stateLbl = AH.text(s, 0, 0, '', { cls: 'lbl big' });

  const forces = AH.el('g', {}, s);
  const aLift = AH.arrow(forces, { color: C.krachtLicht, width: 3, dash: '7 5', label: 'lift', side: 1, labelAt: 0.6 });
  const aDrag = AH.arrow(forces, { color: C.krachtLicht, width: 3, dash: '7 5', label: 'weerstand', side: 1 });
  const dragLbl = AH.text(forces, 0, 0, 'weerstand', { cls: 'lbl', fill: C.krachtLicht, anchor: 'start' });
  const aTot = AH.arrow(forces, { color: C.kracht, width: 5, label: 'zeilkracht', side: -1, labelAt: 0.75 });
  const zp = AH.point(forces, { label: 'Zp', color: C.zp, r: 6, dx: -14, dy: -12 });
  zp.labelPos(-10, -12, 'end');

  const windArrow = AH.arrow(s, { color: C.schijn, width: 6 });
  const windLbl = AH.text(s, 0, 0, `schijnbare wind ${AWS} kn`, { cls: 'lbl', fill: C.schijn, anchor: 'start' });
  // On a phone, show only the part around the sail so the labels stay readable.
  const narrowQ = matchMedia('(max-width: 520px)');
  const setView = () => {
    const x0 = narrowQ.matches ? 95 : 0;
    s.setAttribute('viewBox', narrowQ.matches ? `${x0} 20 440 380` : `0 0 ${W} ${H}`);
    windArrow.set([x0 + 14, narrowQ.matches ? 66 : 44], [x0 + 104, narrowQ.matches ? 66 : 44]);
    AH.attr(windLbl, { x: x0 + 14, y: narrowQ.matches ? 40 : 72 });
  };
  setView();
  narrowQ.addEventListener('change', setView);
  // Drag the leech to change the aanvalshoek.
  const handle = AH.el('circle', { r: 13, fill: '#fff', 'fill-opacity': 0.01, stroke: C.accent, 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }, s);

  /* ---------- Controls ---------- */
  const alphaS = AH.slider(controls, { label: 'Aanvalshoek', min: -5, max: 40, step: 1, value: 16, fmt: (v) => `${v}°` });
  const camberS = AH.slider(controls, { label: 'Bolling', min: 2, max: 18, step: 1, value: 10, fmt: (v) => `${v}% ${v <= 5 ? '(vlak)' : v >= 14 ? '(vol)' : ''}`.trim() });
  const showParts = AH.toggle(controls, { label: 'Lift en weerstand tonen', value: true });
  const out = AH.readouts(controls);
  const rTot = out.add('Zeilkracht', C.kracht);
  const rLift = out.add('Lift', C.kracht);
  const rDrag = out.add('Weerstand', C.kracht);
  const verdict = AH.verdict(controls);

  // Small chart: the C_L-kromme (and C_D) against aanvalshoek, as in the trim presentation.
  // Coefficients, not newtons: the curve depends on the angle and the bolling, not on the wind.
  const cs = AH.el('svg', { viewBox: '0 0 300 200', role: 'img', 'aria-label': 'Grafiek van de liftcoëfficiënt en de weerstandscoëfficiënt tegen de aanvalshoek' }, controls);
  cs.style.width = '100%';
  cs.style.height = 'auto';
  const ch = AH.chart(cs, { x: 46, y: 22, w: 240, h: 140, xr: [-5, 40], yr: [0, 2.4], xticks: [0, 10, 20, 30, 40], yticks: [0, 0.5, 1, 1.5, 2], xlabel: 'aanvalshoek (°)', ylabel: 'coëfficiënt' });
  const zones = AH.el('g', {}, null);
  ch.el.insertBefore(zones, ch.el.children[1]);
  const zLuff = AH.el('rect', { y: 0, height: 140, fill: '#7b3fbf', opacity: 0.09 }, zones);
  const zStall = AH.el('rect', { y: 0, height: 140, fill: C.kracht, opacity: 0.08 }, zones);
  const zLuffT = AH.text(cs, 0, 34, 'klappert', { cls: 'lbl small', fill: '#7b3fbf' });
  const zStallT = AH.text(cs, 0, 34, 'overtrokken', { cls: 'lbl small', fill: C.kracht });
  const lLift = ch.line(C.kracht, { width: 3 });
  const lDrag = ch.line(C.krachtLicht, { width: 2.5, dash: '6 4' });
  const dLift = ch.dot(C.kracht, 6);
  const dDrag = ch.dot(C.krachtLicht, 5);
  AH.legend(controls, [[AH3.rgb(AH3.LOW), 'lage druk'], [AH3.rgb(AH3.HIGH), 'hoge druk'], [C.kracht, 'liftcoëfficiënt'], [C.krachtLicht, 'weerstandscoëfficiënt'], [TT, 'tell-tales']]);

  /* ---------- State ---------- */
  let st = null;              // everything derived from the sliders
  const vortices = [];
  let shedT = 0, shedSide = 0, time = 0;

  const toS = (p) => [st.mid[0] + p[0] * S, st.mid[1] - p[1] * S];
  const toW = (q) => [(q[0] - st.mid[0]) / S, -(q[1] - st.mid[1]) / S];

  // Weight 0..1 of the separated wake (lee side, behind the separation point), world coords.
  function wakeWeight(x, y) {
    if (st.w < 0.02) return 0;
    const { sep, te } = st;
    if (x < sep[0] - 0.02) return 0;
    const top = sep[1] + 0.12 * st.w * (x - sep[0]);
    let k = smooth((top - y) / 0.1);
    const bot = te[1] - 0.1 * Math.max(0, x - te[0]);
    k *= smooth((y - bot) / 0.08 + 0.5);
    if (x > te[0]) {
      k *= 1 - smooth((x - te[0] - 0.5) / 0.8);
    } else {
      const sd = st.flow.side(x, y);
      if (sd.span) k *= smooth(sd.d / 0.02);
      else if (sd.xc < 0) k = 0;
    }
    return k * smooth((x - sep[0] + 0.02) / 0.06);
  }

  function eddyVel(x, y) {
    let u = 0.32, v = (st.wakeMid - y) * 0.4;
    for (const e of vortices) {
      const dx = x - e.x, dy = y - e.y, r2 = dx * dx + dy * dy + 1e-6;
      const k = e.g / (2 * Math.PI * r2) * (1 - Math.exp(-r2 / (e.rc * e.rc)));
      u += -dy * k; v += dx * k;
    }
    return [u, v];
  }

  function vel(x, y) {
    const p = st.flow.vel(x, y);
    const k = st.w * wakeWeight(x, y);
    if (k < 0.01) return p;
    const e = eddyVel(x, y);
    return [p[0] + (e[0] - p[0]) * k, p[1] + (e[1] - p[1]) * k];
  }

  function compute() {
    const alpha = alphaS.value, camber = camberS.value / 100;
    const k = AHM.sailCoeffs(alpha, camber);
    // Same blend factors as inside AHM.sailCoeffs: fill (0 luffing .. 1 full), w (0 attached .. 1 stalled).
    const fill = alpha <= 0 ? 0 : smooth((alpha - (k.luffAt - 5)) / 5);
    const w = smooth((Math.abs(alpha) - k.stallAt) / 8);
    const camberVis = camber * (0.35 + 0.65 * fill);
    const flow = AH3.arcFlow({ alpha, camber: camberVis });
    const al = alpha * AH.RAD;
    const mid = [LE[0] + Math.cos(al) * S / 2, LE[1] + Math.sin(al) * S / 2];
    const sSep = 0.95 - 0.8 * w;
    st = { alpha, camber, k, fill, w, flow, mid, sep: flow.surface(sSep).p, te: flow.surface(1).p, sSep };
    st.wakeMid = (st.sep[1] + st.te[1]) / 2;
    st.lift = k.cl * Q;
    st.drag = k.cd * Q;
  }

  function paint() {
    const colorScale = 0.15 + 0.85 * st.fill;
    const rect = [-st.mid[0] / S, st.mid[1] / S, (W - st.mid[0]) / S, -(H - st.mid[1]) / S];
    AH3.paintField(field, rect, (x, y) => {
      let c = st.flow.cp(x, y);
      const k = st.w * wakeWeight(x, y);
      if (k > 0) c += (-0.3 - c) * k;
      return c * colorScale;
    }, 155, 105);
    // Static streamlines, cut where the flow has separated.
    const box = [toW([0, 0])[0] - 0.02, toW([0, H])[1] - 0.02, toW([W, 0])[0] + 0.02, toW([0, 0])[1] + 0.02];
    let d = '';
    for (let i = 0; i <= 17; i++) {
      const y = box[1] + 0.05 + (box[3] - box[1] - 0.1) * i / 17;
      const line = st.flow.streamline([box[0] + 0.01, y], { box, velFn: vel, stopIf: (p) => st.w * wakeWeight(p[0], p[1]) > 0.4 });
      d += AH.pathD(line.map(toS));
    }
    AH.attr(linesEl, { d });
  }

  function update(repaint = true) {
    compute();
    if (repaint) paint();
    const { flow, k } = st;
    // Labels for the pressure sides.
    const showP = st.fill > 0.6;
    lowLbl.style.display = highLbl.style.display = showP ? '' : 'none';
    const m1 = flow.surface(0.85), m2 = flow.surface(0.6);
    const pl = toS(V.add(m1.p, V.mul(m1.n, 0.38))), ph = toS(V.sub(m2.p, V.mul(m2.n, 0.2)));
    AH.attr(lowLbl, { x: pl[0], y: pl[1] });
    AH.attr(highLbl, { x: ph[0], y: ph[1] });
    // Forces from the zeilpunt: lift perpendicular to the wind (up), weerstand along it.
    const zpW = flow.surface(0.42).p;
    const z = toS(zpW);
    zp.set(z);
    const L = [0, -st.lift * FS], D = [st.drag * FS, 0];
    aTot.set(z, V.add(z, V.add(L, D)));
    aLift.set(z, V.add(z, L)).show(showParts.value);
    aDrag.set(z, V.add(z, D)).show(showParts.value);
    // Short arrows: labels would sit on the sail, so hide them (the readouts give the numbers).
    aLift.el.querySelector('text').style.display = V.len(L) > 40 ? '' : 'none';
    aTot.el.querySelector('text').style.display = V.len(V.add(L, D)) > 40 ? '' : 'none';
    aDrag.el.querySelector('text').style.display = 'none';
    AH.attr(dragLbl, { x: z[0] + D[0] + 6, y: z[1] - 14 });
    dragLbl.style.display = showParts.value && V.len(D) > 25 ? '' : 'none';
    rTot.set(`${Math.round(Math.hypot(st.lift, st.drag))} N`);
    rLift.set(`${Math.round(st.lift)} N`);
    rDrag.set(`${Math.round(st.drag)} N`);
    // State label behind the sail.
    const te = toS(st.te);
    const names = { klappert: 'klappert', goed: 'goed', overtrokken: 'overtrokken' };
    const colors = { klappert: '#7b3fbf', goed: C.vaart, overtrokken: C.kracht };
    stateLbl.textContent = names[k.state];
    AH.attr(stateLbl, { x: Math.min(narrowQ.matches ? 451 : W - 70, te[0] + 40), y: Math.min(H - 20, te[1] + 40), fill: colors[k.state] });
    AH.attr(handle, { cx: te[0], cy: te[1] });
    // Verdict, also warning before the edges like the tell-tales do.
    const a = st.alpha;
    if (k.state === 'klappert') verdict.set('Te weinig aanvalshoek: het zeil klappert. Bijna geen kracht.', 'bad');
    else if (k.state === 'overtrokken') verdict.set('Overtrokken: de lucht laat los aan de lijkant. Minder lift, meer weerstand.', 'bad');
    else if (a < k.luffAt + 2) verdict.set('Bijna klapperen: de tell-tale aan de loefkant gaat omhoog.');
    else if (a > k.stallAt - 2) verdict.set('Bijna overtrokken: de tell-tale aan de lijkant gaat draaien.');
    else verdict.set('Goed: de lucht volgt het zeil aan beide kanten en buigt mooi af.', 'good');
    drawChart();
    if (AH.reduceMotion) frame(0);
  }

  function drawChart() {
    const c = st.camber, lift = [], drag = [];
    let luffEnd = -5, stallStart = 41;
    for (let a = -5; a <= 40; a += 0.5) {
      const k = AHM.sailCoeffs(a, c);
      lift.push([a, k.cl]);
      drag.push([a, k.cd]);
      if (k.state === 'klappert') luffEnd = a;
      if (k.state === 'overtrokken' && stallStart > 40) stallStart = a;
    }
    lLift.set(lift);
    lDrag.set(drag);
    dLift.set(st.alpha, st.lift / Q);
    dDrag.set(st.alpha, st.drag / Q);
    const x0 = 46;
    AH.attr(zLuff, { x: 0, width: ch.X(luffEnd + 0.25) });
    AH.attr(zStall, { x: ch.X(stallStart - 0.25), width: Math.max(0, 240 - ch.X(stallStart - 0.25)) });
    AH.attr(zLuffT, { x: x0 + ch.X(luffEnd + 0.25) / 2 });
    AH.attr(zStallT, { x: Math.min(259, x0 + (ch.X(stallStart - 0.25) + 240) / 2) });
    zStallT.style.display = stallStart <= 40 ? '' : 'none';
  }

  /* ---------- Particles, eddies, sail flutter and tell-tales ---------- */
  const parts = [];
  const spawn = (p, anywhere) => {
    p.x = anywhere ? Math.random() * W : -4 + Math.random() * 6;
    p.y = Math.random() * H;
    p.age = 0;
  };
  for (let i = 0; i < 260; i++) { const p = {}; spawn(p, true); parts.push(p); }
  const ttState = [0, 1].map(() => ({ phase: Math.random() * 10 }));

  // The sail as drawn: the arc plus a flapping wave when it luffs.
  function sailPoints(t) {
    const pts = [];
    const flap = 1 - st.fill;
    for (let i = 0; i <= 32; i++) {
      const sv = i / 32;
      const sf = st.flow.surface(sv);
      const wave = flap * (0.05 * Math.sin(2 * Math.PI * (1.3 * sv - 2.2 * t)) * Math.sin(Math.PI * sv) - 0.05 * Math.sin(Math.PI * sv) * (1 - sv));
      pts.push({ p: V.add(sf.p, V.mul(sf.n, wave)), n: sf.n, t: sf.t });
    }
    return pts;
  }

  function telltale(idx, base, outward, agit, t) {
    // idx 0 = lij (lee side), 1 = loef (windward side).
    const segs = 7, len = 0.022;
    let p = base;
    const pts = [toS(p)];
    const ts = ttState[idx];
    for (let i = 1; i <= segs; i++) {
      const f = vel(p[0], p[1]);
      let ang = Math.atan2(f[1], f[0]);
      const out = Math.atan2(outward[1], outward[0]);
      const r = i / segs;
      // Lifting away from the cloth and twirling when the flow is not attached on that side.
      const lift = AH.angDiff(out / AH.RAD, ang / AH.RAD) * AH.RAD;
      ang += agit * lift * 0.9 * Math.pow(r, 0.6);
      ang += agit * 1.4 * r * Math.sin(t * 11 + i * 0.9 + ts.phase) + (1 - agit) * 0.08 * Math.sin(t * 7 + i * 1.3 + ts.phase);
      p = [p[0] + Math.cos(ang) * len, p[1] + Math.sin(ang) * len];
      pts.push(toS(p));
    }
    AH.attr(ttEls[idx], { d: AH.pathD(pts) });
    const lp = toS(V.add(base, V.mul(outward, 0.06)));
    AH.attr(ttLbl[idx], { x: lp[0] - 22, y: lp[1] });
  }

  function frame(dt) {
    time += dt;
    const t = time;
    // Eddies are shed alternately from the separation point and the leech.
    if (st.w > 0.05 && dt > 0) {
      shedT -= dt;
      if (shedT <= 0) {
        shedT = 0.75 - 0.2 * st.w;
        shedSide = 1 - shedSide;
        const at = shedSide ? st.sep : st.te;
        const j = Math.random();
        vortices.push({ x: at[0] + 0.06, y: at[1] + (shedSide ? -0.05 : 0.04) + (j - 0.5) * 0.05, g: (shedSide ? -1 : 1) * (0.12 + 0.2 * st.w), rc: (0.035 + 0.04 * j) * (0.6 + 0.4 * st.w), rot: j * 6, age: 0 });
        if (vortices.length > 12) vortices.shift();
      }
    }
    for (let i = vortices.length - 1; i >= 0; i--) {
      const e = vortices[i];
      e.x += 0.38 * SPEED * dt;
      e.y += (st.wakeMid - e.y) * 0.25 * SPEED * dt;
      e.rot += Math.sign(e.g) * dt * 4;
      e.age += dt;
      if (e.x > st.te[0] + 1.6 || st.w < 0.02) vortices.splice(i, 1);
    }
    eddyEls.forEach((el, i) => {
      const e = vortices[i];
      if (!e) { el.setAttribute('d', ''); return; }
      const c = toS([e.x, e.y]);
      const r0 = e.rc * S * 1.1;
      const pts = [];
      for (let j = 0; j <= 30; j++) {
        const a = e.rot - Math.sign(e.g) * j * 0.42;
        const r = r0 * (1 - j / 32);
        pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
      }
      el.setAttribute('d', AH.pathD(pts));
      el.setAttribute('stroke-opacity', (0.4 * Math.min(1, st.w * 1.5) * Math.min(1, e.age * 3) * (1 - AH.clamp((e.x - st.te[0] - 1) / 0.6, 0, 1))).toFixed(2));
    });

    // Particles (screen coordinates, flow in world units).
    let d = '';
    for (const p of parts) {
      if (dt > 0) {
        const q = st.flow.step(toW([p.x, p.y]), dt * SPEED, vel);
        const sp = toS(q);
        p.x = sp[0]; p.y = sp[1]; p.age += dt;
        if (p.x > W + 4 || p.y < -4 || p.y > H + 4 || p.age > 16) spawn(p, false);
      }
      const wp = toW([p.x, p.y]);
      const v = vel(wp[0], wp[1]);
      let tx = v[0] * S * SPEED * 0.13, ty = -v[1] * S * SPEED * 0.13;
      const l = Math.hypot(tx, ty);
      if (l > 30) { tx *= 30 / l; ty *= 30 / l; }
      d += `M${(p.x - tx).toFixed(1)} ${(p.y - ty).toFixed(1)}L${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    AH.attr(partsEl, { d });

    // Sail and tell-tales.
    const sp = sailPoints(t);
    AH.attr(sailEl, { d: AH.pathD(sp.map((q) => toS(q.p))) });
    const at = sp[5];                         // about 15% of the chord behind the mast
    const a = st.alpha, k = st.k;
    const gWind = Math.max(1 - smooth((a - k.luffAt + 1) / 5), 0.5 * (1 - st.fill));
    const gLee = Math.max(smooth((a - k.stallAt + 3) / 6), 0.6 * (1 - st.fill));
    telltale(0, V.add(at.p, V.mul(at.n, 0.025)), at.n, gLee, t);
    telltale(1, V.sub(at.p, V.mul(at.n, 0.025)), V.mul(at.n, -1), gWind, t);
  }

  /* ---------- Wiring ---------- */
  alphaS.on(() => update());
  camberS.on(() => update());
  showParts.on(() => update(false));
  AH.drag(handle, s, (p) => {
    const a = Math.round(Math.atan2(p[1] - LE[1], p[0] - LE[0]) / AH.RAD);
    alphaS.value = AH.clamp(a, -5, 40);
    update();
  });
  update();
  frame(0);
  if (!AH.reduceMotion) AH.loop(root, (dt) => frame(dt));
});
