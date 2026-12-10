/*
 * Chapter 3 flow helper (window.AH3), used by 3.1 and 3.2.
 *
 * Potential flow around a thin circular-arc plate (a sail section) from the Joukowski
 * transform z = ζ + a²/ζ of a circle through ζ = ±a, with the Kutta condition at the
 * trailing edge: the flow leaves the leech smoothly. This gives exact streamlines and
 * surface pressures for an inviscid flow (it cannot stall; 3.2 adds that by hand).
 *
 * World units: chord = 1, mid-chord at the origin, the wind blows along +x, y is up.
 * Chord frame: x from the luff (-0.5) to the leech (+0.5), y towards the bolling.
 */
window.AH3 = (() => {
  'use strict';
  const RAD = Math.PI / 180;

  function arcFlow({ alpha = 10, camber = 0.1, gammaScale = 1 } = {}) {
    const a = 0.25;                       // chord = 4a = 1
    const f = Math.max(0, camber);        // arc height / chord
    const h = 2 * a * f;                  // circle centre (0, h): arc height = 2h
    const R2 = a * a + h * h;
    const al = alpha * RAD;
    const ca = Math.cos(al), sa = Math.sin(al);
    // Kutta: circulation that puts a stagnation point at ζ = a (the leech).
    const tx = a, ty = -h;                               // ζ' = ζ_T - ζc
    const t2r = tx * tx - ty * ty, t2i = 2 * tx * ty;    // ζ'²
    const t2m = t2r * t2r + t2i * t2i;
    const qr = R2 * (ca * t2r + sa * t2i) / t2m;          // R² e^{iα} / ζ'²
    const qi = R2 * (sa * t2r - ca * t2i) / t2m;
    const Br = ca - qr, Bi = -sa - qi;                   // e^{-iα} - R² e^{iα}/ζ'²
    // Γ = Re[2π i ζ' B]
    const gammaK = 2 * Math.PI * -(tx * Bi + ty * Br);
    const gamma = gammaK * gammaScale;

    // Arc geometry in the chord frame.
    const Rz = f > 1e-6 ? (0.25 + f * f) / (2 * f) : 0;
    const arcY = (x) => (f > 1e-6 ? f - Rz + Math.sqrt(Math.max(0, Rz * Rz - x * x)) : 0);
    const arcSlope = (x) => (f > 1e-6 ? -x / Math.sqrt(Math.max(1e-9, Rz * Rz - x * x)) : 0);

    // world <-> chord frame: the chord is turned by alpha against the wind.
    const toChord = (x, y) => [x * ca - y * sa, x * sa + y * ca];
    const fromChord = (x, y) => [x * ca + y * sa, -x * sa + y * ca];

    // Velocity (U = 1) at a world point. Returns [u, v] in world axes.
    function velChord(x, y) {
      // ζ = (z ± sqrt(z² - 4a²)) / 2, pick the root outside the circle.
      const wr = x * x - y * y - 4 * a * a, wi = 2 * x * y;
      const m = Math.hypot(wr, wi);
      let sr = Math.sqrt(Math.max(0, (m + wr) / 2));
      let si = Math.sqrt(Math.max(0, (m - wr) / 2));
      if (wi < 0) si = -si;
      let zr = (x + sr) / 2, zi = (y + si) / 2;
      const z2r = (x - sr) / 2, z2i = (y - si) / 2;
      if ((z2r * z2r + (z2i - h) * (z2i - h)) > (zr * zr + (zi - h) * (zi - h))) { zr = z2r; zi = z2i; }
      // ζ' = ζ - ζc
      const pr = zr, pi = zi - h;
      const p2r = pr * pr - pi * pi, p2i = 2 * pr * pi;
      const p2m = p2r * p2r + p2i * p2i || 1e-12;
      const er = R2 * (ca * p2r + sa * p2i) / p2m;
      const ei = R2 * (sa * p2r - ca * p2i) / p2m;
      const pm = pr * pr + pi * pi || 1e-12;
      // iΓ/(2π ζ') = Γ/(2π) * i * conj(ζ')/|ζ'|²
      const gr = gamma / (2 * Math.PI) * pi / pm, gi = gamma / (2 * Math.PI) * pr / pm;
      const Wr = ca - er + gr, Wi = -sa - ei + gi;
      // J' = 1 - a²/ζ²
      const s2r = zr * zr - zi * zi, s2i = 2 * zr * zi;
      const s2m = s2r * s2r + s2i * s2i || 1e-12;
      const Jr = 1 - a * a * s2r / s2m, Ji = a * a * s2i / s2m;
      const Jm = Jr * Jr + Ji * Ji || 1e-12;
      // dF/dz = W / J'
      const dr = (Wr * Jr + Wi * Ji) / Jm, di = (Wi * Jr - Wr * Ji) / Jm;
      let u = dr, v = -di;
      const sp = Math.hypot(u, v);
      if (sp > 4) { u *= 4 / sp; v *= 4 / sp; }
      return [u, v];
    }

    function vel(x, y) {
      const [cx, cy] = toChord(x, y);
      const [u, v] = velChord(cx, cy);
      return fromChord(u, v);
    }

    const cp = (x, y) => { const [u, v] = vel(x, y); return 1 - (u * u + v * v); };

    // Point on the sail at chord fraction s (0 luff, 1 leech), world, plus the normal to the
    // bolling side (lee side for positive lift).
    function surface(s) {
      const xc = s - 0.5, yc = arcY(xc);
      const k = arcSlope(xc);
      const nl = Math.hypot(k, 1);
      return { p: fromChord(xc, yc), n: fromChord(-k / nl, 1 / nl), t: fromChord(1 / nl, k / nl) };
    }

    // Which side of the sail a world point is on: d > 0 = bolling (lee) side.
    function side(x, y) {
      const [cx, cy] = toChord(x, y);
      return { xc: cx, d: cy - arcY(cx), span: Math.abs(cx) < 0.5 };
    }

    // Keeps a moving point from passing through the sail: returns the corrected new point.
    function guard(oldP, newP) {
      const o = side(oldP[0], oldP[1]), n = side(newP[0], newP[1]);
      if (n.span && (o.span || Math.abs(o.xc) < 0.52) && Math.sign(o.d) !== Math.sign(n.d) && o.d !== 0) {
        const yc = arcY(n.xc) + Math.sign(o.d) * 0.006;
        return fromChord(n.xc, yc);
      }
      return newP;
    }

    // One RK2 step of length dt (world time, U = 1), split so no sub-step is too long.
    function step(p, dt, velFn = vel) {
      let q = p, left = dt;
      for (let i = 0; i < 8 && left > 1e-6; i++) {
        const v1 = velFn(q[0], q[1]);
        const sp = Math.hypot(v1[0], v1[1]) || 1e-6;
        const h1 = Math.min(left, 0.02 / sp);
        const mid = [q[0] + v1[0] * h1 / 2, q[1] + v1[1] * h1 / 2];
        const v2 = velFn(mid[0], mid[1]);
        const nq = guard(q, [q[0] + v2[0] * h1, q[1] + v2[1] * h1]);
        q = nq;
        left -= h1;
      }
      return q;
    }

    // Streamline from a start point, as a list of world points (fixed path length steps).
    function streamline(p0, { box, maxSteps = 700, ds = 0.012, velFn = vel, stopIf = null } = {}) {
      const out = [p0];
      let p = p0;
      for (let i = 0; i < maxSteps; i++) {
        const v1 = velFn(p[0], p[1]);
        const s1 = Math.hypot(v1[0], v1[1]);
        if (s1 < 1e-4) break;
        const mid = [p[0] + v1[0] / s1 * ds / 2, p[1] + v1[1] / s1 * ds / 2];
        const v2 = velFn(mid[0], mid[1]);
        const s2 = Math.hypot(v2[0], v2[1]) || 1e-6;
        p = guard(p, [p[0] + v2[0] / s2 * ds, p[1] + v2[1] / s2 * ds]);
        out.push(p);
        if (stopIf && stopIf(p)) break;
        if (p[0] < box[0] || p[0] > box[2] || p[1] < box[1] || p[1] > box[3]) break;
      }
      return out;
    }

    return { vel, cp, surface, side, guard, step, streamline, toChord, fromChord, arcY, gamma, gammaK, alpha, camber: f };
  }

  /* ---------- Pressure colors: low = blue, high = red, ambient = near white ---------- */

  const BASE = [244, 249, 252], LOW = [70, 132, 226], HIGH = [228, 86, 62];
  function cpColor(cp) {
    if (cp < 0) {
      const t = 0.85 * (1 - Math.exp(cp / 1.1));
      return BASE.map((b, i) => Math.round(b + (LOW[i] - b) * t));
    }
    const t = 0.8 * Math.pow(Math.min(1, cp), 1.15);
    return BASE.map((b, i) => Math.round(b + (HIGH[i] - b) * t));
  }
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

  // Paints fn(x, y) -> cp over a world rectangle [x0, y0(top), x1, y1(bottom)] into an <image>.
  let canvas = null;
  function paintField(imageEl, rect, fn, w = 150, hgt = 90) {
    canvas = canvas || document.createElement('canvas');
    canvas.width = w; canvas.height = hgt;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, hgt);
    for (let j = 0; j < hgt; j++) {
      const y = rect[1] + (rect[3] - rect[1]) * (j + 0.5) / hgt;
      for (let i = 0; i < w; i++) {
        const x = rect[0] + (rect[2] - rect[0]) * (i + 0.5) / w;
        const c = cpColor(fn(x, y));
        const k = 4 * (j * w + i);
        img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    imageEl.setAttribute('href', canvas.toDataURL());
  }

  return { arcFlow, cpColor, rgb, paintField, BASE, LOW, HIGH };
})();

/* 3.1 Stroomlijnen: a venturi tube, a flat plate and a curved plate. */
AH.viz('v3-1', ({ root, stage, controls }) => {
  const { C } = AH;
  const W = 640, H = 330;
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Stroomlijnen: lucht stroomt door een buis of langs een plaat' });
  AH.el('rect', { width: W, height: H, fill: AH3.rgb(AH3.BASE) }, s);

  const shape = AH.choice(controls, {
    label: 'Vorm',
    value: 'venturi',
    options: [{ value: 'venturi', label: 'Venturibuis' }, { value: 'plaat', label: 'Plaat' }, { value: 'gebogen', label: 'Gebogen plaat' }],
  });
  const squeeze = AH.slider(controls, { label: 'Vernauwing', min: 0, max: 70, step: 1, value: 45, fmt: (v) => `${v}%` });
  const angle = AH.slider(controls, { label: 'Hoek met de wind', min: 0, max: 20, step: 1, value: 10, fmt: (v) => `${v}°` });
  const out = AH.readouts(controls);
  const rSpeed = out.add('Snelheid');
  const rPress = out.add('Druk');
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[AH3.rgb(AH3.LOW), 'lage druk'], [AH3.rgb(AH3.HIGH), 'hoge druk'], [C.fg, 'luchtdeeltjes']]);

  /* ---------- Venturi tube ---------- */
  const vG = AH.el('g', {}, s);
  const CY = 200, HT = 76, X0 = 60, X1 = 620, XM = 340;
  const defs = AH.el('defs', {}, s);
  const grad = AH.el('linearGradient', { id: 'v31-grad', x1: X0, x2: X1, y1: 0, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);
  const stops = [];
  for (let i = 0; i <= 30; i++) stops.push(AH.el('stop', { offset: i / 30 }, grad));
  const tubeFill = AH.el('path', { fill: 'url(#v31-grad)' }, vG);
  const vLines = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-opacity': 0.18, 'stroke-width': 1.2 }, vG);
  const vParts = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-opacity': 0.7, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, vG);
  const wallTop = AH.el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 5, 'stroke-linejoin': 'round' }, vG);
  const wallBot = AH.el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 5, 'stroke-linejoin': 'round' }, vG);
  // Standing tubes (manometers): the liquid rises less where the pressure is lower.
  const gauges = [130, XM, 550].map((x) => {
    const g = AH.el('g', {}, vG);
    const tube = AH.el('rect', { x: x - 9, width: 18, fill: '#fff', stroke: C.hullLine, 'stroke-width': 2 }, g);
    const liquid = AH.el('rect', { x: x - 7, width: 14, fill: C.drijf, opacity: 0.75 }, g);
    const lbl = AH.text(g, x, 0, '', { cls: 'lbl' });
    const sp = AH.text(g, x, 0, '', { cls: 'lbl', fill: C.muted });
    return { x, tube, liquid, lbl, sp };
  });
  const levelLine = AH.el('line', { x1: 60, x2: 580, stroke: C.muted, 'stroke-dasharray': '4 4', 'stroke-opacity': 0.6 }, vG);
  AH.arrow(vG, { color: C.schijn, width: 4 }).set([8, CY], [52, CY]);
  AH.text(vG, 28, CY - 20, 'wind', { cls: 'lbl', fill: C.schijn });

  const bump = (x) => (Math.abs(x - XM) < 150 ? 0.5 * (1 + Math.cos(Math.PI * (x - XM) / 150)) : 0);
  const halfH = (x) => HT * (1 - (squeeze.value / 100) * bump(x));
  const ratio = (x) => HT / halfH(x);               // speed / inlet speed (v·A constant)
  const vCp = (r) => 0.3 - (r * r - 1) / 2.2;       // color scale: inlet pressure shown as 'high'
  const U0 = 70;                                    // px/s at the inlet

  function drawVenturi() {
    const top = [], bot = [];
    for (let x = X0; x <= X1; x += 5) { top.push([x, CY - halfH(x)]); bot.push([x, CY + halfH(x)]); }
    AH.attr(wallTop, { d: AH.pathD(top) });
    AH.attr(wallBot, { d: AH.pathD(bot) });
    AH.attr(tubeFill, { d: AH.pathD(top.concat(bot.slice().reverse()), true) });
    stops.forEach((st, i) => AH.attr(st, { 'stop-color': AH3.rgb(AH3.cpColor(vCp(ratio(X0 + (X1 - X0) * i / 30)))) }));
    let d = '';
    for (const psi of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) {
      const l = [];
      for (let x = X0; x <= X1; x += 5) l.push([x, CY + psi * halfH(x)]);
      d += AH.pathD(l);
    }
    AH.attr(vLines, { d });
    const top0 = 52;
    for (const g of gauges) {
      const wallY = CY - halfH(g.x);
      const r = ratio(g.x);
      const level = top0 + 7 * (r * r - 1);       // Bernoulli: p + ½ρv² is the same everywhere
      AH.attr(g.tube, { y: 34, height: wallY - 34 + 2 });
      AH.attr(g.liquid, { y: level, height: Math.max(0, wallY - level + 2) });
      const squeezed = ratio(XM) > 1.1, mid = g.x === XM;
      g.lbl.textContent = !squeezed ? 'druk' : mid ? 'lage druk' : 'hoge druk';
      AH.attr(g.lbl, { y: 22, fill: !squeezed ? C.fg : mid ? '#2a5fb0' : '#b33a22' });
      g.sp.textContent = !squeezed ? '' : mid ? 'snel' : 'langzaam';
      AH.attr(g.sp, { y: CY + halfH(g.x) + 24 });
    }
    AH.attr(levelLine, { y1: top0, y2: top0 });
    const r = ratio(XM);
    rSpeed.set(`midden ${AH.fmt(r, 1)} × zo snel`);
    rPress.set(r > 1.05 ? 'midden lager' : 'overal gelijk');
    verdict.set(r > 1.05 ? `Smaller: de lucht gaat ${AH.fmt(r, 1)} × zo snel. De druk wordt lager.` : 'Overal even breed: overal even snel, overal dezelfde druk.', r > 1.05 ? 'good' : '');
  }

  const vp = [];
  for (let i = 0; i < 150; i++) vp.push({ x: X0 + Math.random() * (X1 - X0), psi: (Math.random() * 2 - 1) * 0.93 });
  function stepVenturi(dt) {
    let d = '';
    for (const p of vp) {
      const u = U0 * ratio(p.x);
      p.x += u * dt;
      if (p.x > X1) { p.x = X0 + (p.x - X1); p.psi = (Math.random() * 2 - 1) * 0.93; }
      const tail = Math.max(X0, p.x - u * 0.13);
      d += `M${tail.toFixed(1)} ${(CY + p.psi * halfH(tail)).toFixed(1)}L${p.x.toFixed(1)} ${(CY + p.psi * halfH(p.x)).toFixed(1)}`;
    }
    AH.attr(vParts, { d });
  }

  /* ---------- Flat or curved plate (potential flow) ---------- */
  const pG = AH.el('g', {}, s);
  const S = 240, OX = 320, OY = 170;                 // pixels per chord, centre of the plate
  const toS = (p) => [OX + p[0] * S, OY - p[1] * S];
  const box = [-OX / S - 0.05, -(H - OY) / S - 0.05, (W - OX) / S + 0.05, OY / S + 0.05];
  const field = AH.el('image', { x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, pG);
  const pLines = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-opacity': 0.2, 'stroke-width': 1.2 }, pG);
  const pParts = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-opacity': 0.7, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, pG);
  const plate = AH.el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 6, 'stroke-linecap': 'round' }, pG);
  const lowLbl = AH.text(pG, 0, 0, 'lage druk', { cls: 'lbl', fill: '#2a5fb0' });
  const highLbl = AH.text(pG, 0, 0, 'hoge druk', { cls: 'lbl', fill: '#b33a22' });
  const bendArrow = AH.arrow(pG, { color: C.schijn, width: 3.5, label: 'afgebogen', side: 1, labelAt: 0.8, labelGap: 16 });
  AH.arrow(pG, { color: C.schijn, width: 4 }).set([14, 44], [64, 44]);
  AH.text(pG, 39, 24, 'wind', { cls: 'lbl', fill: C.schijn });

  let flow = null;
  function drawPlate() {
    const camber = shape.value === 'gebogen' ? 0.1 : 0;
    flow = AH3.arcFlow({ alpha: angle.value, camber });
    AH3.paintField(field, [-OX / S, OY / S, (W - OX) / S, -(H - OY) / S], (x, y) => flow.cp(x, y), 160, 95);
    const sail = [];
    for (let i = 0; i <= 30; i++) sail.push(toS(flow.surface(i / 30).p));
    AH.attr(plate, { d: AH.pathD(sail) });
    let d = '';
    for (let y = -0.72; y <= 0.73; y += 0.09) d += AH.pathD(flow.streamline([box[0] + 0.02, y], { box }).map(toS));
    AH.attr(pLines, { d });
    const mid = flow.surface(0.45);
    const lift = Math.abs(flow.gamma) > 0.05;
    lowLbl.style.display = highLbl.style.display = lift ? '' : 'none';
    const pl = toS([mid.p[0] + mid.n[0] * 0.17, mid.p[1] + mid.n[1] * 0.17]);
    const ph = toS([mid.p[0] - mid.n[0] * 0.17, mid.p[1] - mid.n[1] * 0.17]);
    AH.attr(lowLbl, { x: pl[0], y: pl[1] });
    AH.attr(highLbl, { x: ph[0], y: ph[1] });
    // Arrow along the flow just behind the leech: the air leaves bent downwards.
    const te = flow.surface(1).p;
    const q = [te[0] + 0.1, te[1] - 0.02];
    const v = flow.vel(q[0], q[1]);
    const u = AH.V.norm([v[0], -v[1]]);
    const a0 = toS(q);
    bendArrow.set(a0, AH.V.add(a0, AH.V.mul(u, 70)));
    bendArrow.show(lift);
    // In the plate's middle: speed above and pressure difference.
    const top = flow.vel(mid.p[0] + mid.n[0] * 0.03, mid.p[1] + mid.n[1] * 0.03);
    rSpeed.set(lift ? `boven ${AH.fmt(Math.hypot(top[0], top[1]), 1)} × zo snel` : 'overal gelijk');
    rPress.set(lift ? 'boven laag, onder hoog' : 'overal gelijk');
    if (!lift) verdict.set('Recht in de wind: de lucht gaat er gewoon langs. Geen drukverschil.');
    else if (camber > 0) verdict.set('De bolling buigt de lucht extra af. Boven lage druk, onder hoge druk.', 'good');
    else verdict.set('De plaat buigt de lucht af. Boven lage druk, onder hoge druk.', 'good');
  }

  const pp = [];
  const spawn = (p, anywhere) => {
    p.x = anywhere ? box[0] + Math.random() * (box[2] - box[0]) : box[0] + Math.random() * 0.03;
    p.y = box[1] + Math.random() * (box[3] - box[1]);
    p.age = 0;
  };
  for (let i = 0; i < 230; i++) { const p = {}; spawn(p, true); pp.push(p); }
  const SPEED = 0.36;                                 // chord per second
  function stepPlate(dt) {
    let d = '';
    for (const p of pp) {
      const q = flow.step([p.x, p.y], dt * SPEED);
      p.x = q[0]; p.y = q[1]; p.age += dt;
      if (p.x > box[2] || p.y < box[1] || p.y > box[3] || p.age > 14) spawn(p, false);
      const v = flow.vel(p.x, p.y);
      const a = toS([p.x, p.y]);
      let tx = v[0] * S * SPEED * 0.13, ty = -v[1] * S * SPEED * 0.13;
      const l = Math.hypot(tx, ty);
      if (l > 30) { tx *= 30 / l; ty *= 30 / l; }
      d += `M${(a[0] - tx).toFixed(1)} ${(a[1] - ty).toFixed(1)}L${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
    }
    AH.attr(pParts, { d });
  }

  function update() {
    const venturi = shape.value === 'venturi';
    vG.style.display = venturi ? '' : 'none';
    pG.style.display = venturi ? 'none' : '';
    squeeze.el.style.display = venturi ? '' : 'none';
    angle.el.style.display = venturi ? 'none' : '';
    if (venturi) drawVenturi(); else drawPlate();
    if (AH.reduceMotion) { if (venturi) stepVenturi(0); else stepPlate(0); }
  }
  shape.on(update);
  squeeze.on(update);
  angle.on(update);
  update();
  drawPlate();
  update();

  if (!AH.reduceMotion) AH.loop(root, (dt) => { if (shape.value === 'venturi') stepVenturi(dt); else stepPlate(dt); });
});
