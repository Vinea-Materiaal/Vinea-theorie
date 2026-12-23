/*
 * 7.2 Sturen met helling en gewicht. Rear view and top view of the same boat, wind from the left.
 * Heel moves the zeilpunt out over the water (lijhelling) or in over the boat (loefhelling). The
 * voortstuwing at Zp and the weerstand of the water at the hull then form a koppel. Crew forward or
 * aft moves the lateraalpunt, which changes the koppel of dwarskracht and lateraalkracht.
 * Catamaran: the hull that carries the weight drags most, and the boat turns towards that hull.
 */
AH.viz('v7-2', ({ root, stage, controls }) => {
  const { C, V, RAD } = AH;
  const P = AHM.P;
  // The boat of the site: the switch Catamaran starts on with the Topaz; the crew moves Lp less
  // on the heavy Polyvalk.
  const BT = AHM.BOATS[AH.boatKey];

  // Close-hauled, the same sailing condition as 7.1. Forces in the boat frame.
  const aw = AHM.apparent(12 * AHM.KN, 42, 4.5 * AHM.KN);
  const f0 = AHM.sailForce(aw.aws, aw.awa, 14, { area: P.mainArea + P.jibArea });
  const DRIVE = f0.drive, SIDE = f0.side;

  const ZP_OUT = 0.25;          // sail centre lies a bit to leeward of the centreline when upright (m)
  const LP_Y = -0.3;            // lateraalpunt, top view (m, bow = -y)
  // How far the crew moves Lp forward or aft (m): the cat is the Topaz, the other boat the
  // chosen one (the Vago when the Topaz is chosen).
  const CREW_SHIFT = (BT.cat ? AHM.BOATS.vago : BT).crewLp, CREW_SHIFT_CAT = AHM.BOATS.topaz.crewLp;
  // Zp a little in front of Lp, so the upright boat with the crew in the middle is in balance.
  const ZP_Y = LP_Y - ZP_OUT * DRIVE / SIDE;
  const CAT_X = 1.15;           // catamaran hulls left and right of the centreline (m)
  const CAT_ZP_OUT = 0.15;
  const ZP_Y_CAT = LP_Y - CAT_ZP_OUT * DRIVE / SIDE;

  const pair = AH.htmlEl('div', { class: 'v7-pair' }, stage);
  const figR = AH.htmlEl('figure', {}, pair);
  const figT = AH.htmlEl('figure', {}, pair);
  AH.htmlEl('figcaption', { text: 'achteraanzicht' }, figR);
  AH.htmlEl('figcaption', { text: 'bovenaanzicht' }, figT);
  AH.panels(stage, [[figR, 'Achteraanzicht'], [figT, 'Bovenaanzicht']]);

  /* ---------- Rear view ---------- */
  const SR = 48;
  const r = AH.svg(figR, { viewBox: [-200, -320, 400, 400], label: 'Achteraanzicht van de hellende boot met zeilpunt en lateraalpunt' });
  AH.el('rect', { x: -200, y: -320, width: 400, height: 320, fill: C.sky }, r);
  AH.el('rect', { x: -200, y: 0, width: 400, height: 80, fill: C.water }, r);
  AH.arrow(r, { color: C.werkelijk, width: 6, label: 'wind', side: -1 }).set([-190, -250], [-120, -250]);
  // The Polyvalk from behind: a little wider, with a fixed kiel instead of a zwaard.
  const VALK_REAR = { sections: [AH.hullSection().map(([x, y]) => [x * 1.11, y * 1.1])], keel: [[-0.08, 0.18], [0.08, 0.18], [0.05, 0.8], [-0.05, 0.8]], deck: -AH.BOAT.freeboard * 1.1 };
  const monoR = AH.boatRear(r, { s: SR, ...(BT.key === 'polyvalk' ? VALK_REAR : {}) });
  // De bemanning zit op de rand: been, lijf en hoofd, met de benen naar het midden van de boot.
  const crewR = AH.el('g', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, r);
  const been = AH.el('path', { stroke: C.hullLine, 'stroke-width': 0.17 * SR }, crewR);
  AH.el('path', { d: `M0 0L0 ${-0.5 * SR}`, stroke: '#e8702a', 'stroke-width': 0.27 * SR }, crewR);
  AH.el('circle', { cy: -0.83 * SR, r: 0.17 * SR, fill: '#f2c29b', stroke: C.hullLine, 'stroke-width': 1.5 }, crewR);
  const catR = catRear(r, SR);
  AH.el('line', { x1: -200, y1: 0, x2: 200, y2: 0, stroke: C.waterDeep, 'stroke-width': 2 }, r);
  const dropZp = AH.el('line', { stroke: C.zp, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, r);
  const dropLp = AH.el('line', { stroke: C.lp, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, r);
  const armR = AH.el('line', { stroke: C.moment, 'stroke-width': 5, 'stroke-linecap': 'round' }, r);
  const armRTxt = AH.text(r, 0, 0, 'arm', { fill: C.moment });
  const rZp = AH.point(r, { label: 'Zp', color: C.zp, r: 7 });
  const rLp = AH.point(r, { label: 'Lp', color: C.lp, r: 7 });
  const heelTxt = AH.text(r, 190, -300, '', { anchor: 'end', fill: C.muted });

  /* ---------- Top view ---------- */
  const ST = 50;
  const K = 0.25;               // pixels per newton
  const t = AH.svg(figT, { viewBox: [-220, -220, 440, 420], label: 'Bovenaanzicht met voortstuwing, weerstand, dwarskracht en lateraalkracht' });
  AH.el('rect', { x: -220, y: -220, width: 440, height: 420, fill: C.water }, t);
  AH.arrow(t, { color: C.werkelijk, width: 6, label: 'wind', side: -1 }).set([-210, -120], [-150, -120]);
  const monoT = AH.boatTop(t, { s: ST, crew: 2, type: BT.key === 'polyvalk' ? 'polyvalk' : 'vago' });
  monoT.pose([0, 0], 0);
  const catT = catTop(t, ST);
  const tg = AH.el('g', {}, t);
  const wl1 = AH.el('line', { stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '6 6', opacity: 0.7 }, tg);
  const wl2 = AH.el('line', { stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '6 6', opacity: 0.7 }, tg);
  const armT = AH.el('line', { stroke: C.moment, 'stroke-width': 5, 'stroke-linecap': 'round' }, tg);
  const armT2 = AH.el('line', { stroke: C.moment, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.6 }, tg);
  const aSide = AH.arrow(tg, { color: C.krachtLicht, width: 4, label: 'dwarskracht' });
  const aLat = AH.arrow(tg, { color: C.krachtLicht, width: 4, label: 'lateraalkracht' });
  const aDrive = AH.arrow(tg, { color: C.kracht, width: 6, label: 'voortstuwing' });
  const aRes = AH.arrow(tg, { color: C.kracht, width: 6, label: 'weerstand' });
  const turn = AH.arc(tg, { color: C.moment, width: 4 });
  const turnTxt = AH.text(tg, 0, 0, '', { fill: C.moment, cls: 'lbl big' });
  const tZp = AH.point(tg, { label: 'Zp', color: C.zp, r: 7 });
  const tLp = AH.point(tg, { label: 'Lp', color: C.lp, r: 7 });

  /* ---------- Controls ---------- */
  const heel = AH.slider(controls, { label: 'Helling', min: -20, max: 20, step: 1, value: BT.cat ? 6 : 12, fmt: (v) => (v === 0 ? 'rechtop' : `${Math.abs(v)}° naar ${v > 0 ? 'lij' : 'loef'}`) });
  const crew = AH.slider(controls, { label: 'Bemanning', min: -1, max: 1, step: 0.1, value: 0, fmt: (v) => (Math.abs(v) < 0.05 ? 'midden' : v > 0 ? 'naar voren' : 'naar achteren') });
  const cat = AH.toggle(controls, { label: 'Catamaran', value: BT.cat });   // on when the Topaz is chosen
  // Vinea thema's: with a bootknop (js/bootknop.js) the boat is chosen there, so no switch here.
  // data-voorachter="nee": only heel; "vinkje": a tick box that adds the crew slider.
  if (root.closest('[data-boten]')) cat.el.hidden = true;
  const VA = root.dataset.voorachter;
  if (VA) {
    const va = VA === 'vinkje' ? AH.toggle(controls, { label: 'Ook gewicht naar voren of achteren', value: true }) : null;
    controls.insertBefore(crew.el, null);
    if (va) controls.insertBefore(va.el, crew.el);
    const zet = () => { const aan = !!(va && va.value); crew.el.hidden = !aan; if (!aan) crew.value = 0; };
    if (va) va.on(() => { zet(); update(); });
    zet();
  }
  const out = AH.readouts(controls);
  const rArm = out.add('Arm voortstuwing', C.moment);
  const rM = out.add('Moment', C.moment);
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[C.kracht, 'voortstuwing en weerstand'], [C.krachtLicht, 'dwarskracht en lateraalkracht'], [C.moment, 'arm en moment']]);

  function update() {
    const isCat = cat.value;
    const lim = isCat ? 10 : 20;
    heel.input.min = -lim; heel.input.max = lim;
    if (Math.abs(heel.value) > lim) heel.value = Math.sign(heel.value) * lim;
    const h = heel.value;
    const c = crew.value;
    const cos = Math.cos(h * RAD), sin = Math.sin(h * RAD);
    const F = [SIDE * cos, -DRIVE * cos];       // sail force, top view (x to leeward, y aft)

    // Where the water pushes back (W), top view, metres.
    let W, zpX, lee = 0.5;
    if (!isCat) {
      zpX = ZP_OUT * cos + P.zpHeight * sin;    // Zp swings out to leeward with lijhelling
      W = [-P.lpDepth * sin, LP_Y - CREW_SHIFT * c];
    } else {
      zpX = CAT_ZP_OUT * cos + P.zpHeight * sin;
      lee = AH.clamp(0.5 + h / 10, 0, 1);       // share of the weight on the leeward hull
      W = [CAT_X * (2 * lee - 1), LP_Y - CREW_SHIFT_CAT * c];
    }
    const Zp = [zpX, isCat ? ZP_Y_CAT : ZP_Y];
    const d = V.sub(Zp, W);
    const M = d[0] * F[1] - d[1] * F[0];         // + = bow to leeward (afvallen)

    // Rear view.
    monoR.el.style.display = isCat ? 'none' : '';
    catR.el.style.display = isCat ? '' : 'none';
    crewR.style.display = isCat ? 'none' : '';
    let zpR, lpR;
    const sailOut = isCat ? 0.35 : 0.6;
    if (!isCat) {
      monoR.set({ heel: h, sailOut });
      zpR = monoR.toParent([ZP_OUT, -P.zpHeight]);
      lpR = monoR.toParent([0, P.lpDepth]);
      const kant = AH.clamp(h / 12, -1, 1), cr = monoR.toParent([0.72 * kant, -0.55]);
      AH.attr(crewR, { transform: `translate(${cr[0].toFixed(1)} ${cr[1].toFixed(1)})` });
      AH.attr(been, { d: `M0 0L${(-0.4 * kant * SR).toFixed(1)} ${(0.04 * SR).toFixed(1)}L${(-0.44 * kant * SR).toFixed(1)} ${(0.36 * SR).toFixed(1)}` });
    } else {
      catR.set(h);
      zpR = catR.toParent([CAT_ZP_OUT, -P.zpHeight]);
      lpR = [W[0] * SR, 0.3 * SR];
    }
    rZp.set(zpR); rLp.set(lpR);
    rZp.labelPos(12, -10, 'start');
    rLp.labelPos(-12, 6, 'end');
    AH.attr(dropZp, { x1: zpR[0], y1: zpR[1], x2: zpR[0], y2: 0 });
    AH.attr(dropLp, { x1: lpR[0], y1: lpR[1], x2: lpR[0], y2: 0 });
    const ax0 = W[0] * SR, ax1 = zpX * SR;
    AH.attr(armR, { x1: ax0, y1: 0, x2: ax1, y2: 0 });
    const showArmR = Math.abs(ax1 - ax0) > 10;
    armR.style.display = armRTxt.style.display = showArmR ? '' : 'none';
    AH.attr(armRTxt, { x: (ax0 + ax1) / 2, y: 40 });
    heelTxt.textContent = h === 0 ? '' : h > 0 ? 'lijhelling' : 'loefhelling';

    // Top view.
    monoT.el.style.display = isCat ? 'none' : '';
    catT.el.style.display = isCat ? '' : 'none';
    if (!isCat) {
      monoT.set({ sail: sailSign() * 14, jib: sailSign() * 14, bulge: 0.25, lee: leeSign() });
      const cx = 0.45 * AH.clamp(h / 12, -1, 1);
      const cy = 1.35 - 0.6 * c;
      monoT.crew([[cx, cy], [cx * 0.9, cy - 0.55]]);
    } else catT.set(lee, c);
    const S = (p) => V.mul(p, ST);
    const zp = S(Zp), w = S(W);
    tZp.set(zp); tLp.set(w);
    // Labels on the outer sides, so Zp and Lp never swap names visually.
    const zr = zp[0] >= w[0] ? 1 : -1;
    tZp.labelPos(12 * zr, 18, zr > 0 ? 'start' : 'end');
    tLp.labelPos(-12 * zr, -14, zr > 0 ? 'end' : 'start');
    aDrive.set(zp, V.add(zp, [0, F[1] * K])).place(0.75, -zr);
    aRes.set(w, V.add(w, [0, -F[1] * K])).place(0.7, -zr);
    aSide.set(zp, V.add(zp, [F[0] * K, 0])).place(0.75, 1);
    aLat.set(w, V.add(w, [-F[0] * K, 0])).place(0.55, 1);
    AH.attr(wl1, { x1: zp[0], y1: -220, x2: zp[0], y2: 200 });
    AH.attr(wl2, { x1: w[0], y1: -220, x2: w[0], y2: 200 });
    const ay = Math.max(zp[1], w[1]) + 70;
    AH.attr(armT, { x1: w[0], y1: ay, x2: zp[0], y2: ay });
    armT.style.display = Math.abs(zp[0] - w[0]) > 6 ? '' : 'none';
    // The fore-aft arm of the dwarskracht/lateraalkracht pair.
    const ax = Math.min(zp[0], w[0]) - 12;
    AH.attr(armT2, { x1: ax, y1: zp[1], x2: ax, y2: w[1] });
    armT2.style.display = Math.abs(zp[1] - w[1]) > 4 ? '' : 'none';

    const span = AH.clamp(Math.abs(M) * 0.5, 0, 120);
    if (span < 10) { turn.show(false); turnTxt.textContent = ''; }
    else {
      const sg = Math.sign(M);
      const ctr = [0, -0.3 * ST];
      turn.show(true).set(ctr, 140, -sg * span / 2, sg * span / 2);
      const lab = V.add(ctr, V.mul(V.dir(0), 140));
      AH.attr(turnTxt, { x: lab[0], y: lab[1] - 24 });
      turnTxt.textContent = M < 0 ? 'oploeven' : 'afvallen';
    }

    rArm.set(`${AH.fmt(Math.abs(zpX - W[0]) * 100)} cm`);
    rM.set(`${Math.round(Math.abs(M))} Nm`);
    const parts = [];
    if (!isCat && Math.abs(h) > 1) parts.push(h > 0 ? 'lijhelling' : 'loefhelling');
    if (isCat && Math.abs(lee - 0.5) > 0.05) parts.push(lee > 0.5 ? 'meeste gewicht op de lijromp' : 'meeste gewicht op de loefromp');
    if (Math.abs(c) > 0.05) parts.push(c > 0 ? 'bemanning voor' : 'bemanning achter');
    let why = parts.length ? parts.join(' en ') : (isCat ? 'beide rompen even diep' : 'rechtop');
    why = why[0].toUpperCase() + why.slice(1);
    if (Math.abs(M) < 12) verdict.set(`${why}: de boot vaart rechtdoor.`, 'good');
    else if (M < 0) verdict.set(`${why}: de boot loeft op.`, '');
    else verdict.set(`${why}: de boot valt af.`, 'bad');
  }

  // core.js may draw positive sail angles to either side; we want the boom to starboard (leeward).
  function sailSign() {
    const g = AH.el('g');
    const b = AH.boatTop(g, { s: 10 });
    b.set({ sail: 30 });
    const l = g.querySelector('line[stroke-dasharray]');
    return l && +l.getAttribute('x2') < 0 ? -1 : 1;
  }
  function leeSign() {
    const g = AH.el('g');
    const b = AH.boatTop(g, { s: 10 });
    b.set({ sail: sailSign() * 20, lee: 1, bulge: 0.5 });
    const paths = g.querySelectorAll('path');
    const n = paths[paths.length - 1].getAttribute('d').replace(/[ML]/g, ' ').trim().split(/[\s,]+/).map(Number);
    return n[12] > (n[0] + n[24]) / 2 ? 1 : -1;
  }

  /* ---------- Catamaran drawings (same style as the one boat) ---------- */

  function catHullTop(s, x) {
    return AH.pathD(AH.hullTop().map(([px, py]) => [(x + px * 0.28) * s, py * 1.08 * s]), true);
  }
  function catTop(parent, s) {
    const g = AH.el('g', {}, parent);
    const beams = AH.el('g', { stroke: C.hullLine, 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    AH.el('rect', { x: -CAT_X * s, y: -1.0 * s, width: 2 * CAT_X * s, height: 1.9 * s, fill: '#f6f1e3', stroke: C.muted, 'stroke-width': 1 }, g);
    AH.el('line', { x1: -CAT_X * s, y1: -1.0 * s, x2: CAT_X * s, y2: -1.0 * s }, beams);
    AH.el('line', { x1: -CAT_X * s, y1: 0.9 * s, x2: CAT_X * s, y2: 0.9 * s }, beams);
    g.appendChild(beams);
    const hl = AH.el('path', { d: catHullTop(s, -CAT_X), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, g);
    const hr = AH.el('path', { d: catHullTop(s, CAT_X), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, g);
    const sail = AH.el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    const m = [0, -1.0 * s];
    // Main sail out to starboard (leeward), bulging to leeward.
    const u = [Math.sin(12 * RAD), Math.cos(12 * RAD)], n = [u[1], -u[0]];
    const end = V.add(m, V.mul(u, 2.2 * s)), ctl = V.add(V.lerp(m, end, 0.5), V.mul(n, 0.45 * s));
    AH.attr(sail, { d: `M${m[0]} ${m[1]}Q${ctl[0]} ${ctl[1]} ${end[0]} ${end[1]}` });
    AH.el('circle', { cx: m[0], cy: m[1], r: 6, fill: C.hullLine }, g);
    const crewG = AH.el('g', {}, g);
    const dots = [0, 1].map(() => AH.el('circle', { r: 0.2 * s, fill: '#f2c29b', stroke: C.hullLine, 'stroke-width': 1.5 }, crewG));
    return {
      el: g,
      set(lee, c) {
        // A hull that carries little weight lifts out: draw it fainter.
        hl.setAttribute('opacity', 0.35 + 0.65 * Math.min(1, 2 * (1 - lee)));
        hr.setAttribute('opacity', 0.35 + 0.65 * Math.min(1, 2 * lee));
        const cx = CAT_X * 0.85 * (2 * lee - 1);
        const cy = 0.9 - 0.55 * c;
        AH.attr(dots[0], { cx: cx * s, cy: cy * s });
        AH.attr(dots[1], { cx: cx * s * 0.9, cy: (cy - 0.5) * s });
      },
    };
  }

  function catRear(parent, s) {
    const g = AH.el('g', {}, parent);
    const inner = AH.el('g', {}, g);
    const sec = (x) => {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * i / 16;
        pts.push([x + 0.28 * Math.cos(a), 0.35 * Math.sin(a)]);
      }
      pts.push([x - 0.24, -0.45], [x + 0.24, -0.45]);
      return AH.pathD(pts.map((p) => V.mul(p, s)), true);
    };
    AH.el('line', { x1: -CAT_X * s, y1: -0.45 * s, x2: CAT_X * s, y2: -0.45 * s, stroke: C.hullLine, 'stroke-width': 4 }, inner);
    AH.el('path', { d: sec(-CAT_X), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, inner);
    AH.el('path', { d: sec(CAT_X), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, inner);
    AH.el('line', { x1: 0, y1: -0.45 * s, x2: 0, y2: -AH.BOAT.mastHeight * s, stroke: C.hullLine, 'stroke-width': 3 }, inner);
    const hy = -AH.BOAT.mastHeight * s, by = -0.9 * s, bx = 0.35 * s;
    AH.el('path', { d: `M0 ${hy}Q${bx * 0.9} ${(hy + by) / 2} ${bx} ${by}`, fill: 'none', stroke: C.hullLine, 'stroke-width': 2.5 }, inner);
    const crewDot = AH.el('g', { 'stroke-linecap': 'round', fill: 'none' }, inner);
    AH.el('path', { d: `M0 0L0 ${-0.5 * s}`, stroke: '#e8702a', 'stroke-width': 0.27 * s }, crewDot);
    AH.el('circle', { cy: -0.83 * s, r: 0.17 * s, fill: '#f2c29b', stroke: C.hullLine, 'stroke-width': 1.5 }, crewDot);
    let heelNow = 0;
    return {
      el: g,
      set(h) {
        heelNow = h;
        // Weight on one hull: that hull goes deeper and the other one lifts (rotate about the loaded hull).
        AH.attr(inner, { transform: `rotate(${h})` });
        const lee = AH.clamp(0.5 + h / 10, 0, 1);
        AH.attr(crewDot, { transform: `translate(${(CAT_X * 0.85 * (2 * lee - 1) * s).toFixed(1)} ${(-0.62 * s).toFixed(1)})` });
      },
      toParent(pm) { return V.rot(V.mul(pm, s), heelNow); },
    };
  }

  [heel, crew, cat].forEach((ctl) => ctl.on(update));
  update();
});
