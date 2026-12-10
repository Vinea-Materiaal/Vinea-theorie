/* 1.2 Momentenbank: werklijn, arm and moment on the boat, and what a koppel does. */
AH.viz('v1-2', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const WIDE = [-280, -250, 560, 500], NARROW = [-195, -250, 390, 500];
  const BOX = WIDE.slice();         // on a phone the drawing shows less water around the boat
  const S = 62;                 // pixels per metre
  const KF = 0.55;              // pixels per newton
  const ZW = [0, 0.1];          // zwaartepunt in boat metres (bow up)
  const MASS = AHM.P.mass;      // kg, boat and crew
  const INERTIA = 420;          // kg·m², turning about Zw (a 4.6 × 1.8 m boat with crew)
  const DAMP_V = 160;           // N per m/s: water resists sliding (simple linear model)
  const DAMP_W = 520;           // Nm per rad/s: water resists turning
  const PUSH = 1.3, PLAY = 5;   // seconds the forces push, and the length of the film

  // Bigger labels inside the drawing when the stage is narrow (phones).
  let FS = 1;
  if (!document.getElementById('narrow-v1-2')) {
    const st = document.createElement('style');
    st.id = 'narrow-v1-2';
    st.textContent = `#v1-2 .stage.narrow .lbl { font-size: 17px; }
#v1-2 .stage.narrow .lbl.small { font-size: 15px; }
#v1-2 .stage.narrow .pt-label { font-size: 16px; }`;
    document.head.appendChild(st);
  }

  const s = AH.svg(stage, { viewBox: BOX, label: 'Bovenaanzicht van de boot met een kracht, de werklijn, de arm en het moment om het zwaartepunt' });
  AH.el('rect', { x: WIDE[0], y: WIDE[1], width: WIDE[2], height: WIDE[3], fill: C.water }, s);

  // Ripples fixed to the water, so you can see the boat move.
  const ripples = AH.el('g', { stroke: '#fff', 'stroke-opacity': 0.55, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, s);
  for (let i = 0; i < 46; i++) {
    const x = BOX[0] + ((i * 97) % 560) + ((i * 37) % 23), y = BOX[1] + ((i * 61) % 500) + ((i * 13) % 17);
    AH.el('path', { d: `M${x} ${y}q7 -5 14 0q7 5 14 0` }, ripples);
  }

  const startG = AH.el('g', { opacity: 0.35 }, s);     // where the boat started (after playing)
  AH.el('path', { d: AH.pathD(AH.hullTop().map((p) => V.mul(p, S)), true), fill: 'none', stroke: C.hullLine, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, startG);
  const trail = AH.el('path', { fill: 'none', stroke: C.zw, 'stroke-width': 2.5, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }, s);

  // Everything that belongs to the boat moves with this group.
  const body = AH.el('g', {}, s);
  const boat = AH.boatTop(body, { s: S });
  boat.set({ sail: 0, jib: null });
  // Hide the sail and boom: here the boat is just a body that forces push on.
  // (boatTop has no option for this; children are rudder, hull, slot, crew, jib, sail, boom, mast.)
  [...boat.inner.children].slice(4, 7).forEach((e) => { e.style.display = 'none'; });
  const lines = AH.el('g', {}, body);      // werklijnen, arms and the moment arc
  const forces = AH.el('g', {}, body);
  const top = AH.el('g', {}, s);           // stays upright while the boat turns
  const zw = AH.point(top, { kind: 'zw', label: 'Zw', color: C.zw, r: 9, dx: -14, dy: 18 });
  zw.labelPos(-14, 20, 'end');
  const ZWpx = V.mul(ZW, S);
  zw.set(ZWpx);

  // One force with its werklijn and arm.
  function makeForce(name) {
    const wl = AH.el('line', { stroke: C.kracht, 'stroke-width': 1.6, 'stroke-dasharray': '8 6', 'stroke-opacity': 0.8 }, lines);
    const wlTxt = AH.text(lines, 0, 0, 'werklijn', { cls: 'lbl small', fill: C.kracht });
    const arm = AH.el('line', { stroke: C.moment, 'stroke-width': 4, 'stroke-linecap': 'round' }, lines);
    const sq = AH.el('path', { fill: 'none', stroke: C.moment, 'stroke-width': 1.6 }, lines);
    const armTxt = AH.text(lines, 0, 0, '', { fill: C.moment });
    const ghost = AH.arrow(forces, { color: C.krachtLicht, width: 4, dash: '7 6' });
    const ar = AH.arrow(forces, { color: C.kracht, width: 6 });
    const txt = AH.text(forces, 0, 0, '', { fill: C.kracht });
    const dot = AH.el('g', {}, forces);
    AH.el('circle', { r: 22, fill: 'transparent' }, dot);
    AH.el('circle', { r: 7, fill: C.kracht, stroke: '#fff', 'stroke-width': 2.5 }, dot);
    const tip = AH.el('g', {}, forces);
    AH.el('circle', { r: 22, fill: 'transparent' }, tip);
    AH.el('circle', { r: 8, fill: '#fff', stroke: C.kracht, 'stroke-width': 3 }, tip);
    return { name, wl, wlTxt, arm, sq, armTxt, ghost, ar, txt, dot, tip, a: [0, 0], f: [0, 0], ghostAt: null };
  }
  const F1 = makeForce('F1');
  const F2 = makeForce('F2');
  const mArc = AH.arc(lines, { color: C.moment, width: 4 });
  const mTxt = AH.text(lines, 0, 0, '', { fill: C.moment });

  /* ---------- Controls ---------- */

  const slide = AH.toggle(controls, { label: 'Schuif langs de werklijn', value: false });
  const koppel = AH.toggle(controls, { label: 'Tweede kracht (koppel)', value: false });
  const out = AH.readouts(controls);
  const rF = out.add('Kracht', C.kracht);
  const rArm = out.add('Arm', C.moment);
  const rM = out.add('Moment', C.moment);
  const rRes = out.add('Resulterende kracht', C.kracht);
  const verdict = AH.verdict(controls);
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  const playBtn = AH.button(btns, { label: '▶ Speel af', onClick: () => play() });
  AH.button(btns, { label: 'Reset', secondary: true, onClick: () => { resetForces(); stopPlay(); update(); } });
  AH.legend(controls, [[C.kracht, 'kracht en werklijn'], [C.moment, 'arm en moment']]);
  const hint = AH.htmlEl('p', { class: 'legend', text: 'Sleep de rode stip (aangrijpingspunt) en het rondje (de punt van de kracht).' }, controls);
  hint.style.margin = '0';

  /* ---------- Geometry ---------- */

  const hull = AH.hullTop().map((p) => V.mul(p, S));
  function inside(p) {
    let c = false;
    for (let i = 0, j = hull.length - 1; i < hull.length; j = i++) {
      const [xi, yi] = hull[i], [xj, yj] = hull[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  // Nearest point on (or just inside) the hull outline.
  function onHull(p) {
    if (inside(p)) return p;
    let best = null, bd = Infinity;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i], b = hull[(i + 1) % hull.length];
      const ab = V.sub(b, a);
      const t = AH.clamp(V.dot(V.sub(p, a), ab) / (V.dot(ab, ab) || 1), 0, 1);
      const q = V.add(a, V.mul(ab, t));
      const d = V.len(V.sub(p, q));
      if (d < bd) { bd = d; best = q; }
    }
    return V.add(best, V.mul(V.norm(V.sub([0, 0], best)), 4));   // a little inside the hull
  }
  const inBox = (p, m = 16) => p[0] > BOX[0] + m && p[0] < BOX[0] + BOX[2] - m && p[1] > BOX[1] + m && p[1] < BOX[1] + BOX[3] - m;
  const snap10 = (f) => {
    const L = Math.round(V.len(f) / 10) * 10;
    return L < 10 ? f : V.mul(V.norm(f), L);
  };

  function resetForces() {
    F1.a = V.mul([-0.25, -1.4], S);
    F1.f = [200, 0];
    F2.a = V.mul([0.25, 1.6], S);
    F1.ghostAt = F2.ghostAt = null;
  }
  resetForces();

  // Moment about Zw in Nm (+ = clockwise seen from above) and the arm in metres.
  function moment(F) {
    const r = V.mul(V.sub(F.a, ZWpx), 1 / S);
    const M = V.cross(r, F.f);
    const L = V.len(F.f);
    return { M, arm: L > 0 ? Math.abs(M) / L : 0 };
  }

  /* ---------- Dragging ---------- */

  let pose = null;        // during and after playing: { p: [x, y] px, th: deg }
  const beforeDrag = () => { if (pose) { stopPlay(); update(); } };

  function dragPoint(F) {
    AH.drag(F.dot, s, (p) => {
      if (playing) return;
      if (slide.value) {
        // Only along the werklijn: the force itself stays the same.
        const u = V.norm(F.f);
        const t = V.dot(V.sub(p, F.a), u);
        const q = V.add(F.a, V.mul(u, t));
        if (inBox(q, 24) && inBox(V.add(q, V.mul(F === F2 ? V.mul(F1.f, -1) : F.f, KF)), 60)) F.a = q;
      } else {
        const q = onHull(p);
        F.a = q;
      }
      update();
    }, { space: body, onStart: () => { beforeDrag(); if (slide.value && !F.ghostAt) F.ghostAt = F.a.slice(); } });
  }
  dragPoint(F1);
  dragPoint(F2);
  AH.drag(F1.tip, s, (p) => {
    if (playing) return;
    let f = V.mul(V.sub(p, F1.a), 1 / KF);
    if (V.len(f) > 300) f = V.mul(V.norm(f), 300);
    f = snap10(f);
    if (V.len(f) < 30) f = V.mul(V.norm(f), 30);
    F1.f = f;
    F1.ghostAt = F2.ghostAt = null;
    update();
  }, { space: body, onStart: beforeDrag });

  /* ---------- Drawing ---------- */

  function drawForce(F, show) {
    const els = [F.wl, F.wlTxt, F.arm, F.sq, F.armTxt, F.txt, F.dot, F.tip];
    els.forEach((e) => { e.style.display = show ? '' : 'none'; });
    F.ar.show(show);
    F.ghost.show(show && !!F.ghostAt && V.len(V.sub(F.ghostAt, F.a)) > 4);
    if (!show) return;
    const u = V.norm(F.f);
    const end = V.add(F.a, V.mul(F.f, KF));
    F.ar.set(F.a, end);
    if (F.ghostAt) F.ghost.set(F.ghostAt, V.add(F.ghostAt, V.mul(F.f, KF)));
    AH.attr(F.dot, { transform: `translate(${F.a[0]} ${F.a[1]})` });
    AH.attr(F.tip, { transform: `translate(${end[0]} ${end[1]})` });
    F.tip.style.display = F === F1 ? '' : 'none';
    // Werklijn: through the force, across the whole drawing.
    const w0 = V.sub(F.a, V.mul(u, 900)), w1 = V.add(F.a, V.mul(u, 900));
    AH.attr(F.wl, { x1: w0[0], y1: w0[1], x2: w1[0], y2: w1[1] });
    // "werklijn" written along the line, ahead of the force, upright.
    let ang = Math.atan2(u[1], u[0]) / AH.RAD;
    if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    let wp = V.add(end, V.mul(u, 70 * FS));
    if (!inBox(wp, 30)) wp = V.sub(F.a, V.mul(u, 60 * FS));
    const n = V.perp(u);
    const wq = V.add(wp, V.mul(n[1] < 0 ? n : V.mul(n, -1), 11 * FS));
    AH.attr(F.wlTxt, { x: wq[0], y: wq[1], transform: `rotate(${ang.toFixed(1)} ${wq[0]} ${wq[1]})` });
    // Arm: from Zw at right angles to the werklijn.
    const foot = V.add(F.a, V.mul(u, V.dot(V.sub(ZWpx, F.a), u)));
    const { arm } = moment(F);
    AH.attr(F.arm, { x1: ZWpx[0], y1: ZWpx[1], x2: foot[0], y2: foot[1] });
    const show2 = arm > 0.04;
    F.arm.style.display = F.sq.style.display = show2 ? '' : 'none';
    F.armTxt.style.display = arm > 0.4 ? '' : 'none';   // too short to label next to Zw
    if (show2) {
      const ua = V.norm(V.sub(ZWpx, foot));
      const k = 10;
      const p1 = V.add(foot, V.mul(ua, k)), p2 = V.add(p1, V.mul(u, k)), p3 = V.add(foot, V.mul(u, k));
      AH.attr(F.sq, { d: AH.pathD([p1, p2, p3]) });
      const mid = V.lerp(ZWpx, foot, 0.5);
      // Arm label on the side away from the force arrow.
      const away = V.dot(V.sub(F.a, foot), u) > 0 ? V.mul(u, -1) : u;
      const lp = V.add(mid, V.mul(away, 14 * FS));
      AH.attr(F.armTxt, { x: lp[0], y: lp[1], 'text-anchor': Math.abs(away[0]) > 0.5 ? (away[0] > 0 ? 'start' : 'end') : 'middle' });
      F.armTxt.textContent = `arm ${AH.fmt(arm, 2)} m`;
    }
    // Force label beyond its tip.
    const lp = V.add(end, V.mul(u, 18 * FS));
    AH.attr(F.txt, { x: lp[0], y: lp[1] + (Math.abs(u[0]) < 0.4 ? (u[1] > 0 ? 8 : -8) * FS : 0), 'text-anchor': u[0] > 0.4 ? 'start' : u[0] < -0.4 ? 'end' : 'middle' });
    F.txt.textContent = `${Math.round(V.len(F.f))} N`;
  }

  const turnTxt = (M) => (M > 0 ? 'met de klok mee' : 'tegen de klok in');

  function update() {
    F2.f = V.mul(F1.f, -1);
    const two = koppel.value;
    const live = !pose;
    lines.style.display = live ? '' : 'none';
    drawForce(F1, true);
    drawForce(F2, two);
    const m1 = moment(F1), m2 = two ? moment(F2) : { M: 0, arm: 0 };
    const M = m1.M + m2.M;
    const res = two ? 0 : V.len(F1.f);

    // Moment arc around Zw, on the side away from the arm of F1.
    if (Math.abs(M) > 1) {
      const foot = V.add(F1.a, V.mul(V.norm(F1.f), V.dot(V.sub(ZWpx, F1.a), V.norm(F1.f))));
      const armB = m1.arm > 0.05 ? V.bearing(V.sub(foot, ZWpx)) : 0;
      const c = armB + 180 + (two ? 90 : 0);
      const r = 42;
      mArc.show(true).set(ZWpx, r, M > 0 ? c - 65 : c + 65, M > 0 ? c + 65 : c - 65);
      const lp = V.add(ZWpx, V.mul(V.dir(c), r + 24 * FS));
      const dx = V.dir(c)[0];
      AH.attr(mTxt, { x: lp[0], y: lp[1], 'text-anchor': dx > 0.4 ? 'start' : dx < -0.4 ? 'end' : 'middle' });
      mTxt.textContent = `${two ? 'koppel' : 'moment'} ${Math.round(Math.abs(M))} Nm`;
      mTxt.style.display = '';
    } else { mArc.show(false); mTxt.style.display = 'none'; }

    rF.set(`${Math.round(V.len(F1.f))} N${two ? ' (2×)' : ''}`);
    rArm.set(two ? `${AH.fmt(m1.arm, 2)} m en ${AH.fmt(m2.arm, 2)} m` : `${AH.fmt(m1.arm, 2)} m`);
    rM.set(Math.abs(M) < 1 ? '0 Nm' : `${Math.round(Math.abs(M))} Nm`);
    rRes.set(`${Math.round(res)} N`);

    if (pose) return;
    if (two && Math.abs(M) < 1) verdict.set('Beide werklijnen vallen samen: de krachten heffen elkaar op. Er gebeurt niets.');
    else if (two) verdict.set(`Een koppel: resulterende kracht 0 N, wel een moment. De boot draait ${turnTxt(M)} en schuift niet.`, 'good');
    else if (Math.abs(M) < 1) verdict.set('De werklijn gaat door Zw: geen arm, geen moment. De boot schuift alleen.');
    else if (slide.value && F1.ghostAt) verdict.set(`Zelfde werklijn, zelfde arm: het moment blijft ${Math.round(Math.abs(M))} Nm.`, 'good');
    else verdict.set(`Moment = kracht × arm = ${Math.round(V.len(F1.f))} N × ${AH.fmt(m1.arm, 2)} m. De boot draait ${turnTxt(M)} én schuift.`);
  }

  /* ---------- Playing: simple rigid-body motion on the water ---------- */

  let playing = false, tPlay = 0;
  const st = { p: [0, 0], v: [0, 0], th: 0, w: 0 };   // Zw position (m), velocity (m/s), heading (deg), turn rate (rad/s)
  let path = [];

  function step(dt) {
    const pushing = tPlay < PUSH;
    let F = [0, 0], M = 0;
    if (pushing) {
      const list = koppel.value ? [F1, F2] : [F1];
      for (const f of list) {
        F = V.add(F, V.rot(f.f, st.th));       // forces turn with the boat
        M += moment(f).M;
      }
    }
    const a = V.mul(V.sub(F, V.mul(st.v, DAMP_V)), 1 / MASS);
    st.v = V.add(st.v, V.mul(a, dt));
    st.p = V.add(st.p, V.mul(st.v, dt));
    st.w += ((M - DAMP_W * st.w) / INERTIA) * dt;
    st.th += (st.w * dt) / AH.RAD;
    tPlay += dt;
  }

  function applyPose() {
    // Rotate about Zw, then move Zw.
    const zwW = V.add(ZWpx, V.mul(st.p, S));
    pose = { p: zwW, th: st.th };
    zw.set(zwW);
    AH.attr(body, { transform: `translate(${zwW[0].toFixed(2)} ${zwW[1].toFixed(2)}) rotate(${st.th.toFixed(2)}) translate(${-ZWpx[0]} ${-ZWpx[1]})` });
    path.push(zwW);
    AH.attr(trail, { d: AH.pathD(path) });
    // The forces only show while they push.
    forces.style.display = tPlay < PUSH ? '' : 'none';
    [F1, F2].forEach((f) => { f.txt.style.display = 'none'; f.ghost.show(false); });
  }

  function play() {
    stopPlay();
    Object.assign(st, { p: [0, 0], v: [0, 0], th: 0, w: 0 });
    tPlay = 0;
    path = [ZWpx];
    startG.style.display = '';
    playing = true;
    playBtn.disabled = true;
    pose = { p: ZWpx, th: 0 };
    update();
    verdict.set(koppel.value ? 'Kijk naar Zw: die blijft op zijn plek. De boot draait alleen.' : 'Kijk naar Zw: de boot schuift én draait.');
    if (AH.reduceMotion) {
      while (tPlay < PLAY) step(1 / 60);
      path = [ZWpx, V.add(ZWpx, V.mul(st.p, S))];
      applyPose();
      forces.style.display = '';
      playing = false;
      playBtn.disabled = false;
      return;
    }
    anim.start();
  }

  function stopPlay() {
    playing = false;
    pose = null;
    playBtn.disabled = false;
    AH.attr(body, { transform: null });
    zw.set(ZWpx);
    AH.attr(trail, { d: '' });
    forces.style.display = '';
    startG.style.display = 'none';
  }
  startG.style.display = 'none';

  const anim = AH.loop(root, (dt) => {
    if (!playing) { anim.stop(); return; }
    const n = 4;
    for (let i = 0; i < n; i++) step(dt / n);
    applyPose();
    if (tPlay >= PLAY) {
      playing = false;
      playBtn.disabled = false;
      anim.stop();
    }
  });
  anim.stop();

  slide.on((on) => { F1.ghostAt = F2.ghostAt = null; stopPlay(); update(); });
  koppel.on(() => { stopPlay(); update(); });

  new ResizeObserver(() => {
    const k = stage.clientWidth > 0 && stage.clientWidth < 520 ? 1.2 : 1;
    if (k === FS) return;
    FS = k;
    stage.classList.toggle('narrow', k > 1);
    BOX.splice(0, 4, ...(k > 1 ? NARROW : WIDE));
    s.setAttribute('viewBox', BOX.join(' '));
    if (!pose) update();
  }).observe(stage);
  update();
});
