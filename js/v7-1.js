/*
 * 7.1 Zeilbalans: fok, grootzeil and zwaard decide where the zeilkracht acts (Zp) and where the
 * water pushes back (Lp). The sail force's werklijn passing behind or in front of Lp gives a
 * moment that turns the boat into the wind (loefgierig) or away from it (lijgierig).
 */
AH.viz('v7-1', ({ root, stage, controls }) => {
  const { C, V, RAD } = AH;
  // The boat of the site, with its own sail areas. Only the Vago has a zwaard that you can
  // pull up; on the Polyvalk (fixed kiel) you move the lateraalpunt with the weight of the
  // crew instead. The Topaz (no zwaard) shows the Vago.
  const P = AHM.BOATS[AH.boatFor(['vago', 'polyvalk'])];   // the lesson needs a zwaard or kiel
  AH.boatNote(root, P.key, 'de zeilbalans gaat hier over het zwaard en het lateraalpunt. Een catamaran stuur je met gewicht, zie 7.2 en 7.3.');
  const ZWAARD = P.foil.movable;
  const S = 90 * Math.min(1, 4.9 / P.length);   // pixels per metre; the long Polyvalk smaller
  const K = 0.17;            // pixels per newton for force arrows
  const H0 = 42;             // heading on screen; the wind comes from the top
  const O0 = [-15, 10];      // boat centre on screen

  // Close-hauled on port tack (wind over the port side, sails to starboard).
  const TWS = 12 * AHM.KN, TWA = 42, BS = 4.5 * AHM.KN;
  const aw = AHM.apparent(TWS, TWA, BS);

  // Boat geometry for the balance (boat frame: metres, bow up = -y, starboard = +x).
  const MAST = [0, AH.BOAT.mastY];
  const TACK = [0, AH.BOAT.jibTackY];
  const JIB_LEN = AH.BOAT.jibClewY - AH.BOAT.jibTackY;
  const CE = 0.42;                          // centre of effort along the chord of a sail
  const PIVOT_Y = -0.55;                    // zwaard pivot: front of the zwaard case
  const ZW_R = 0.6, ZW_A0 = 5;          // blade centre seen from the pivot (m, deg from vertical)
  const HULL_LP = [0, -0.1];                // centre of the hull's own lateral area

  // core.js draws a positive sail angle to one side; find out which, so the boom goes to leeward.
  const SB = (() => {
    const g = AH.el('g');
    const b = AH.boatTop(g, { s: 10 });
    b.set({ sail: 30 });
    const l = g.querySelector('line[stroke-dasharray]');
    return l && +l.getAttribute('x2') < 0 ? -1 : 1;
  })();
  // ...and which `lee` value makes the sail bulge to starboard.
  const LEE = (() => {
    const g = AH.el('g');
    const b = AH.boatTop(g, { s: 10 });
    b.set({ sail: SB * 20, lee: 1, bulge: 0.5 });
    const d = g.querySelectorAll('path')[g.querySelectorAll('path').length - 1].getAttribute('d');
    const nums = d.replace(/[ML]/g, ' ').trim().split(/[\s,]+/).map(Number);
    const mid = nums[12], end = nums[24], start = nums[0];
    return mid > (start + end) / 2 ? 1 : -1;
  })();

  const s = AH.svg(stage, { viewBox: [-280, -270, 560, 540], label: 'Bovenaanzicht van een boot aan de wind met zeilpunt, lateraalpunt en het draaiend moment' });
  AH.el('rect', { x: -280, y: -270, width: 560, height: 540, fill: C.water }, s);
  const streaks = AH.windStreaks(s, { box: [-280, -270, 560, 540], n: 0, color: C.werkelijk });
  const windArrow = AH.arrow(s, { color: C.werkelijk, width: 6, label: 'wind', side: 1 });
  windArrow.set([-235, -258], [-235, -192]);

  const ghost = AH.el('g', { opacity: 0 }, s);
  AH.boatTop(ghost, { s: S, type: P.key, jib: false }).set({ sail: 0 }).inner.querySelectorAll('path, line, rect').forEach((e) => {
    AH.attr(e, { fill: 'none', 'stroke-dasharray': '5 5', 'stroke-width': 1.5 });
  });
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: S, type: P.key, crew: ZWAARD ? 0 : 2 });
  const centre = AH.el('line', { stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '2 6', opacity: 0.8 }, s);

  const over = AH.el('g', {}, s);
  const werkSail = AH.el('line', { stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '7 6', opacity: 0.8 }, over);
  const armLine = AH.el('line', { stroke: C.moment, 'stroke-width': 4, 'stroke-linecap': 'round' }, over);
  const armTxt = AH.text(over, 0, 0, 'arm', { fill: C.moment });
  const aMain = AH.arrow(over, { color: C.krachtLicht, width: 3 });
  const aJib = AH.arrow(over, { color: C.krachtLicht, width: 3 });
  const aSail = AH.arrow(over, { color: C.kracht, width: 6, label: 'zeilkracht' });
  const aLat = AH.arrow(over, { color: C.kracht, width: 6, label: 'lateraalkracht' });
  const turn = AH.arc(over, { color: C.moment, width: 4 });
  const turnTxt = AH.text(over, 0, 0, '', { fill: C.moment, cls: 'lbl big' });
  const ptLp = AH.point(over, { label: 'Lp', color: C.lp, r: 8, dx: -14, dy: 14 });
  const ptZp = AH.point(over, { label: 'Zp', color: C.zp, r: 8, dx: 12, dy: 16 });

  const jibSl = AH.slider(controls, { label: 'Fok', min: 0, max: 100, step: 1, value: 0, fmt: (v) => sheetName(v, jibBoom(v), P.jibArea) });
  const noJib = AH.toggle(controls, { label: 'Zonder fok' });
  const mainSl = AH.slider(controls, { label: 'Grootzeil', min: 0, max: 100, step: 1, value: 0, fmt: (v) => sheetName(v, mainBoom(v), P.mainArea) });
  const zwSl = ZWAARD
    ? AH.slider(controls, { label: 'Zwaard', min: 0, max: 50, step: 1, value: 0, fmt: (v) => (v < 3 ? 'helemaal neer' : v < 35 ? 'iets op' : 'half op') })
    : AH.slider(controls, { label: 'Bemanning', min: -100, max: 100, step: 1, value: 0, fmt: (v) => (v < -60 ? 'helemaal achter' : v < -15 ? 'iets naar achteren' : v <= 15 ? 'midden' : v <= 60 ? 'iets naar voren' : 'helemaal voor') });
  const out = AH.readouts(controls);
  const rF = out.add('Zeilkracht', C.kracht);
  const rArm = out.add('Arm', C.moment);
  const rM = out.add('Moment', C.moment);
  const verdict = AH.verdict(controls);
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  const letGo = AH.button(btns, { label: 'Roer loslaten', onClick: release });
  AH.legend(controls, [[C.kracht, 'kracht'], [C.krachtLicht, 'kracht per zeil'], [C.moment, 'arm en moment'], [C.zp, 'Zp zeilpunt'], [C.lp, 'Lp lateraalpunt']]);

  function mainBoom(v) { return 11 + 0.16 * v; }
  function jibBoom(v) { return 11 + 0.16 * v; }
  function sheetName(v, boom, area) {
    if (AHM.sailForce(aw.aws, aw.awa, boom, { area }).state === 'klappert') return 'gevierd: klappert';
    return v < 10 ? 'aangetrokken' : v < 60 ? 'iets gevierd' : 'gevierd';
  }

  // Lateraalpunt: zwaard + hull, weighted by lateral area. Raising the zwaard swings it aft and up.
  // Without a zwaard: the crew forward pushes the bow deeper, so Lp moves forward (and back).
  function lateraalpunt(up) {
    if (!ZWAARD) return V.add(zwaardLp(0), [0, -P.crewLp * up / 100]);
    return zwaardLp(up);
  }
  function zwaardLp(up) {
    const a = (ZW_A0 + up) * RAD;
    const yz = PIVOT_Y + ZW_R * Math.sin(a);
    const az = AHM.P.zwaardArea * Math.cos(up * RAD);
    return [0, (az * yz + AHM.P.hullLatArea * HULL_LP[1]) / (az + AHM.P.hullLatArea)];
  }

  // Unit vector along a sail chord: angle off the centreline, out to starboard, pointing aft.
  const chordDir = (deg) => [Math.sin(deg * RAD), Math.cos(deg * RAD)];
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];

  function compute() {
    const sails = [];
    const mb = mainBoom(mainSl.value);
    const fm = AHM.sailForce(aw.aws, aw.awa, mb, { area: P.mainArea });
    sails.push({ boom: mb, f: fm, F: [fm.side, -fm.drive], c: V.add(MAST, V.mul(chordDir(mb), AH.BOAT.boom * CE)) });
    let jb = null;
    if (!noJib.value) {
      jb = jibBoom(jibSl.value);
      const fj = AHM.sailForce(aw.aws, aw.awa, jb, { area: P.jibArea });
      sails.push({ boom: jb, f: fj, F: [fj.side, -fj.drive], c: V.add(TACK, V.mul(chordDir(jb), JIB_LEN * CE)) });
    }
    const F = sails.reduce((a, q) => V.add(a, q.F), [0, 0]);
    const Mo = sails.reduce((a, q) => a + cross(q.c, q.F), 0);   // moment about the boat centre
    const Lp = lateraalpunt(zwSl.value);
    const M = Mo - cross(Lp, F);                                  // moment about Lp, + = bow to starboard
    // Zp: the point on the werklijn closest to the force-weighted centre of the sails.
    const FL = V.len(F) || 1;
    const u = V.mul(F, 1 / FL);
    const P0 = V.mul([F[1], -F[0]], Mo / (FL * FL));
    const wsum = sails.reduce((a, q) => a + V.len(q.F), 0) || 1;
    const cAvg = V.mul(sails.reduce((a, q) => V.add(a, V.mul(q.c, V.len(q.F))), [0, 0]), 1 / wsum);
    const Zp = V.add(P0, V.mul(u, V.dot(V.sub(cAvg, P0), u)));
    const foot = V.add(P0, V.mul(u, V.dot(V.sub(Lp, P0), u)));    // foot of the arm on the werklijn
    return { sails, F, M, Lp, Zp, foot, u, mb, jb, arm: M / FL };
  }

  let H = H0, O = O0;                  // current pose (changes while the boat is let go)
  const toScr = (p) => V.add(O, V.rot(V.mul(p, S), H));
  const vecScr = (f) => V.rot(V.mul(f, K), H);
  let state = null;

  function draw() {
    const st = state;
    const lee = 1;
    boat.pose(O, H).set({
      sail: SB * st.mb, jib: st.jb === null ? null : SB * st.jb, lee: LEE * lee,
      bulge: st.sails[0].f.state === 'klappert' ? 0.04 : 0.28, zwaard: true,
    });
    if (!ZWAARD) {
      // The crew on the windward side (port).
      const y = 0.5 - 1.1 * zwSl.value / 100, x = -0.55;
      boat.crew([[x, y], [x * 0.85, y + 0.5]]);
    }
    const cl = [toScr([0, -5]), toScr([0, 5])];
    AH.attr(centre, { x1: cl[0][0], y1: cl[0][1], x2: cl[1][0], y2: cl[1][1] });

    const zp = toScr(st.Zp), lp = toScr(st.Lp), ft = toScr(st.foot);
    ptZp.set(zp); ptLp.set(lp);
    ptLp.labelPos(-14, 14, 'end');
    const F = vecScr(st.F);
    aSail.set(zp, V.add(zp, F)).place(0.65, 1);
    const lat = vecScr([-st.F[0], 0]);
    aLat.set(lp, V.add(lp, lat)).place(0.7, 1);
    // Light arrows: the force of each sail at its own centre.
    const [m, j] = st.sails;
    aMain.set(toScr(m.c), V.add(toScr(m.c), vecScr(m.F)));
    if (j) aJib.show(true).set(toScr(j.c), V.add(toScr(j.c), vecScr(j.F))); else aJib.show(false);

    const w = V.mul(V.norm(F), 900);
    AH.attr(werkSail, { x1: zp[0] - w[0], y1: zp[1] - w[1], x2: zp[0] + w[0], y2: zp[1] + w[1] });

    const armPx = V.len(V.sub(ft, lp));
    AH.attr(armLine, { x1: lp[0], y1: lp[1], x2: ft[0], y2: ft[1] });
    armLine.style.display = armTxt.style.display = armPx < 16 ? 'none' : '';
    // Labels: Zp behind its force, Lp to the side, "arm" on the side away from the Lp label.
    const fu = V.norm(F);
    const zl = V.add(V.mul(fu, -22), V.mul(V.perp(fu), 12));
    ptZp.labelPos(zl[0], zl[1], zl[0] < 0 ? 'end' : 'start');
    const lu = V.norm(lat);
    const ll = V.add(V.mul(lu, -20), V.mul(V.perp(lu), -12));
    ptLp.labelPos(ll[0], ll[1], ll[0] < 0 ? 'end' : 'start');
    const mid = V.lerp(lp, ft, 0.5);
    const n = V.norm(V.perp(V.sub(ft, lp)));
    const c1 = V.add(mid, V.mul(n, 18)), c2 = V.sub(mid, V.mul(n, 18));
    const lpLab = V.add(lp, ll);
    const ap = V.len(V.sub(c1, lpLab)) > V.len(V.sub(c2, lpLab)) ? c1 : c2;
    AH.attr(armTxt, { x: ap[0], y: ap[1] });

    // Moment arc behind Lp. M < 0: bow turns to port = into the wind (oploeven).
    const span = AH.clamp(Math.abs(st.M) * 0.45, 0, 110);
    const sg = Math.sign(st.M);
    const a0 = H + 180 - sg * span / 2;
    if (span < 12) { turn.show(false); turnTxt.textContent = ''; }
    else {
      turn.show(true).set(lp, 78, a0, a0 + sg * span);
      const lab = V.add(lp, V.mul(V.dir(H + 180), 112));
      AH.attr(turnTxt, { x: lab[0], y: lab[1] });
      turnTxt.textContent = st.M < 0 ? 'oploeven' : 'afvallen';
    }
  }

  function update() {
    state = compute();
    jibSl.disable(noJib.value);
    draw();
    const M = state.M;
    rF.set(`${Math.round(V.len(state.F))} N`);
    rArm.set(`${AH.fmt(Math.abs(state.arm) * 100)} cm`);
    rM.set(`${Math.round(Math.abs(M))} Nm`);
    if (Math.abs(M) < 15) verdict.set('In balans: de boot vaart rechtdoor.', 'good');
    else if (M < 0) verdict.set('Loefgierig: de boot loeft op.', '');
    else verdict.set('Lijgierig: de boot valt af.', 'bad');
  }

  [jibSl, mainSl, zwSl, noJib].forEach((c) => c.on(() => { if (!anim) update(); }));
  update();

  // Let go of the tiller: the moment turns the boat about Lp for a moment, then it comes back.
  let anim = null;
  function release() {
    if (anim) return;
    const target = AH.clamp(state.M * 0.12, -40, 40);
    anim = { t: 0, target, lp: toScr(state.Lp) };
    letGo.disabled = true;
    AH.attr(ghost, { transform: `translate(${O0[0]} ${O0[1]}) rotate(${H0})`, opacity: 0.6 });
    over.style.opacity = 0.35;
    if (AH.reduceMotion) { setTurn(target); setTimeout(endRelease, 1800); }
  }
  function setTurn(d) {
    H = H0 + d;
    // Rotate about Lp: keep Lp in place on screen.
    const lpLocal = V.mul(state.Lp, S);
    O = V.sub(anim.lp, V.rot(lpLocal, H));
    draw();
  }
  function endRelease() {
    H = H0; O = O0; anim = null;
    letGo.disabled = false;
    AH.attr(ghost, { opacity: 0 });
    over.style.opacity = 1;
    update();
  }

  const wind = [0, 55];
  if (!AH.reduceMotion) {
    AH.loop(root, (dt) => {
      streaks.update(dt, wind);
      if (!anim) return;
      anim.t += dt;
      const t = anim.t;
      const k = t < 2 ? 1 - Math.pow(1 - t / 2, 2) : t < 2.8 ? 1 : Math.max(0, 1 - (t - 2.8) / 0.6);
      setTurn(anim.target * k);
      if (t > 3.4) endRelease();
    });
  } else streaks.update(0, wind);
});
