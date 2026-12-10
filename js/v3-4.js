/*
 * 3.4 Twist. One drawing: the mainsail seen from behind and a bit above. At three heights
 * (onder, midden, boven) a horizontal section of the sail with its own wind triangle.
 * The werkelijke wind grows with height (power law), the vaartwind is the same everywhere,
 * so higher up the schijnbare wind comes in more from the side. A wedge at the mast shows the
 * aanvalshoek of each section, colored by AHM.sailCoeffs: goed, overtrokken or klappert.
 * The sheet keeps the bottom section at a good angle; the twist slider opens the upper part.
 * The three winds are those of chapter 9 (zeiltrim): licht, matig and hard. Boat speed per
 * wind comes from the equilibrium model, with the wind at the height of the sail centre.
 */
AH.viz('v3-4', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const P = AHM.P;
  const CAMBER = 0.1;
  const H0 = AH.BOAT.boomHeight, H1 = AH.BOAT.mastHeight;     // foot and head of the mainsail
  // tws10: werkelijke wind at 10 m (knots); exp: wind gradient, strongest in light air.
  const PRESETS = {
    licht: { name: 'Licht', tws10: 6, exp: 0.24, twa: 70, alpha0: 22 },
    matig: { name: 'Matig', tws10: 12, exp: 0.17, twa: 70, alpha0: 21 },
    hard: { name: 'Hard', tws10: 17, exp: 0.13, twa: 70, alpha0: 20 },
  };
  for (const pr of Object.values(PRESETS)) {
    pr.bs = AHM.equilibrium({ tws: pr.tws10 * Math.pow(0.4, pr.exp) * AHM.KN, twa: pr.twa }).bs / AHM.KN;
  }
  const LEVELS = [
    { name: 'boven', h: 5.5 },
    { name: 'midden', h: 3.5 },
    { name: 'onder', h: 1.5 },
  ];
  const STATE = {
    goed: { color: C.vaart, word: 'goed' },
    overtrokken: { color: C.kracht, word: 'overtrokken' },
    klappert: { color: '#7d8799', word: 'klappert' },
  };
  // Chord in metres: a triangular mainsail (Laser Vago), from the boom to a point at the head.
  const chordAt = (h) => Math.max(0.05, AH.BOAT.boom * (1 - (h - H0) / (H1 - H0)));

  /* ---------- Physics ---------- */
  const twsAt = (pr, h) => pr.tws10 * Math.pow(h / 10, pr.exp);
  function windAt(pr, h) {
    const tws = twsAt(pr, h);
    const a = AHM.apparent(tws, pr.twa, pr.bs);
    // Air velocities in the boat frame (x forward, y to leeward), knots.
    const w = [-tws * Math.cos(pr.twa * AH.RAD), tws * Math.sin(pr.twa * AH.RAD)];
    const v = [-pr.bs, 0];
    return { tws, w, v, app: V.add(w, v), aws: a.aws, awa: a.awa };
  }
  // The sheet holds the bottom section at alpha0; twist adds angle linearly up to the head.
  const boomFor = (pr) => windAt(pr, LEVELS[2].h).awa - pr.alpha0;
  const angleAt = (pr, twist, h) => boomFor(pr) + twist * (h - H0) / (H1 - H0);

  // Hellend koppel from strips over the whole sail (arm from Lp to the strip height).
  const STRIPS = 20;
  function heelMoment(pr, twist) {
    const dh = (H1 - H0) / STRIPS;
    let area = 0;
    for (let i = 0; i < STRIPS; i++) area += chordAt(H0 + (i + 0.5) * dh) * dh;
    let mom = 0;
    for (let i = 0; i < STRIPS; i++) {
      const h = H0 + (i + 0.5) * dh;
      const wa = windAt(pr, h);
      const f = AHM.sailForce(wa.aws * AHM.KN, wa.awa, angleAt(pr, twist, h), { camber: CAMBER, area: chordAt(h) * dh * P.mainArea / area });
      mom += f.side * (h + P.lpDepth);
    }
    return mom;
  }

  /* ---------- Drawing: oblique view from behind and above ---------- */
  const W = 540, H = 585;
  const MX = 240, BASE = 450;                 // mast foot on screen (waterline)
  const SX = 64, SZ = 64, KF = 0.8;           // px per metre across / up; depth is foreshortened
  const PHI = 22 * AH.RAD;                    // we look from behind, a bit from the lee side
  // Horizontal boat vector (x forward, y to leeward) to screen offset, in units of `k` px.
  const hS = (x, y, k = SX) => [(y * Math.cos(PHI) - x * Math.sin(PHI)) * k, -(x * Math.cos(PHI) + y * Math.sin(PHI)) * k * KF];
  const pr3 = (x, y, z) => V.add([MX, BASE - z * SZ], hS(x, y));
  const dirS = (d) => V.norm(hS(d[0], d[1]));                          // horizontal direction on screen

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Het zeil van achteren gezien, met op drie hoogtes de wind en de aanvalshoek' });
  const defs = AH.el('defs', {}, s);
  const pat = AH.el('pattern', { id: 'v34-hatch', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  AH.el('rect', { width: 7, height: 7, fill: STATE.klappert.color, opacity: 0.25 }, pat);
  AH.el('line', { x1: 0, y1: 0, x2: 0, y2: 7, stroke: STATE.klappert.color, 'stroke-width': 3 }, pat);
  AH.el('rect', { width: W, height: H, fill: C.sky }, s);
  AH.el('rect', { y: BASE - 40, width: W, height: H - BASE + 40, fill: C.water }, s);

  // Hull outline (flattened top view at deck height), mast at the origin of the boat frame.
  const deck = AH.BOAT.freeboard;
  const hullPts = AH.hullTop().map(([xs, yf]) => pr3(-(yf - AH.BOAT.mastY), xs, deck));
  AH.el('path', { d: AH.pathD(hullPts, true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, s);

  const sailFill = AH.el('path', { fill: C.sail, 'fill-opacity': 0.85, stroke: C.hullLine, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, s);
  const boomLine = AH.el('line', { stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
  const mastTop = pr3(0, 0, H1), mastFoot = pr3(0, 0, deck);
  AH.el('line', { x1: mastFoot[0], y1: mastFoot[1], x2: mastTop[0], y2: mastTop[1], stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);

  const rows = LEVELS.map((L) => {
    const g = AH.el('g', {}, s);
    const m = pr3(0, 0, L.h);
    const wedge = AH.el('path', { 'fill-opacity': 0.45, 'stroke-width': 1.5 }, g);
    const ext = AH.el('line', { stroke: C.schijn, 'stroke-width': 2, 'stroke-dasharray': '4 4' }, g);
    const sec = AH.el('path', { fill: 'none', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    const thread = AH.el('path', { fill: 'none', stroke: '#e8178a', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
    const aT = AH.arrow(g, { color: C.werkelijk, width: 3.5, head: 11 });
    const aB = AH.arrow(g, { color: C.vaart, width: 3.5, head: 11 });
    const aA = AH.arrow(g, { color: C.schijn, width: 4.5, head: 13 });
    AH.el('circle', { cx: m[0], cy: m[1], r: 4.5, fill: C.hullLine }, g);
    const twsLbl = AH.text(g, 0, 0, '', { cls: 'lbl small', fill: C.werkelijk });
    const deg = AH.text(g, 0, 0, '', { cls: 'lbl' });
    const name = AH.text(g, 14, m[1] - 12, L.name, { cls: 'lbl big', anchor: 'start' });
    const state = AH.text(g, 14, m[1] + 16, '', { cls: 'lbl', anchor: 'start' });
    return { ...L, m, wedge, ext, sec, thread, aT, aB, aA, twsLbl, deg, name, state, phase: Math.random() * 6 };
  });

  /* ---------- Controls ---------- */
  const windC = AH.choice(controls, { label: 'Wind', value: 'licht', options: Object.entries(PRESETS).map(([k, w]) => ({ value: k, label: `${w.name} ${w.tws10} kn` })) });
  const twistS = AH.slider(controls, { label: 'Twist (bovenin open)', min: 0, max: 30, step: 1, value: 0, fmt: (v) => (v === 0 ? 'geen' : `${v}°`) });

  // Hellend koppel meter, in matige and harde wind.
  const meterWrap = AH.htmlEl('div', {}, controls);
  const ms = AH.svg(meterWrap, { viewBox: [0, 0, 300, 62], label: 'Hellend koppel tegen het maximum dat de bemanning kan houden' });
  ms.style.cssText = 'display:block;width:100%;height:auto;';
  const MW = 280, MMAX = P.rmMax * 1.7;
  AH.text(ms, 10, 12, 'Hellend koppel', { cls: 'lbl', fill: C.moment, anchor: 'start' });
  const mVal = AH.text(ms, 290, 12, '', { cls: 'lbl', fill: C.moment, anchor: 'end' });
  AH.el('rect', { x: 10, y: 24, width: MW, height: 16, rx: 8, fill: '#e6e9f0' }, ms);
  const mBar = AH.el('rect', { x: 10, y: 24, height: 16, rx: 8, fill: C.moment }, ms);
  const mx = 10 + MW * P.rmMax / MMAX;
  AH.el('line', { x1: mx, x2: mx, y1: 19, y2: 45, stroke: C.fg, 'stroke-width': 2.5 }, ms);
  AH.text(ms, mx, 54, 'max bemanning', { cls: 'lbl small', fill: C.fg });

  const verdict = AH.verdict(controls);
  AH.legend(controls, [[C.werkelijk, 'werkelijke wind'], [C.vaart, 'vaartwind'], [C.schijn, 'schijnbare wind']]);
  const key = AH.legend(controls, [[STATE.goed.color, 'aanvalshoek goed'], [STATE.overtrokken.color, 'overtrokken'], [STATE.klappert.color, 'klappert'], ['#e8178a', 'tell-tale']]);
  key.querySelectorAll('i').forEach((i) => { i.style.height = '12px'; i.style.width = '16px'; i.style.opacity = '0.7'; });

  /* ---------- Update ---------- */
  const PXKN = { licht: 15, matig: 8, hard: 6 };   // arrow scale per wind setting (px per knot)
  let cur = null;

  function sectionPts(r, ang, flutter, t) {
    const c = [-Math.cos(ang * AH.RAD), Math.sin(ang * AH.RAD)];
    const n = [Math.sin(ang * AH.RAD), Math.cos(ang * AH.RAD)];       // to leeward
    const len = chordAt(r.h);
    const out = [];
    for (let j = 0; j <= 16; j++) {
      const u = j / 16;
      let b = (flutter ? 0.03 : CAMBER) * len * 4 * u * (1 - u);
      if (flutter) b += 0.09 * len * Math.sin(Math.PI * u) * Math.sin(2 * Math.PI * (1.5 * u - 2.5 * t) + r.phase);
      out.push(pr3(c[0] * len * u + n[0] * b, c[1] * len * u + n[1] * b, r.h));
    }
    return out;
  }

  function update() {
    const pr = PRESETS[windC.value];
    const heavy = windC.value !== 'licht';
    const twist = twistS.value;
    const px = PXKN[windC.value];

    // Sail surface: luff on the mast, leech through the twisted chord ends.
    const leech = [];
    for (let i = 0; i <= 24; i++) {
      const h = H1 - (H1 - H0) * i / 24;
      const a = angleAt(pr, twist, h) * AH.RAD;
      leech.push(pr3(-Math.cos(a) * chordAt(h), Math.sin(a) * chordAt(h), h));
    }
    AH.attr(sailFill, { d: AH.pathD([pr3(0, 0, H0), mastTop, ...leech], true) });
    AH.attr(boomLine, { x1: pr3(0, 0, H0)[0], y1: pr3(0, 0, H0)[1], x2: leech[24][0], y2: leech[24][1] });

    cur = { pr, twist, rows: [] };
    rows.forEach((r) => {
      const wa = windAt(pr, r.h);
      const ang = angleAt(pr, twist, r.h);
      const alpha = wa.awa - ang;
      const st = AHM.sailCoeffs(alpha, CAMBER).state;
      const col = STATE[st].color;
      cur.rows.push({ r, ang, alpha, st });

      // Wind triangle ending at the mast: werkelijke wind + vaartwind = schijnbare wind.
      const toS = (d) => hS(d[0], d[1], px);
      const start = V.sub(r.m, toS(wa.app));
      const mid = V.add(start, toS(wa.w));
      r.aT.set(start, mid);
      r.aB.set(mid, r.m);
      r.aA.set(start, r.m);
      const tl = V.lerp(start, mid, 0.45);
      AH.attr(r.twsLbl, { x: tl[0], y: tl[1] - 14, text: `${AH.fmt(wa.tws, 1)} kn` });

      // Aanvalshoek wedge between the schijnbare wind (continued past the mast) and the chord.
      const dA = dirS([-Math.cos(wa.awa * AH.RAD), Math.sin(wa.awa * AH.RAD)]);
      const dC = dirS([-Math.cos(ang * AH.RAD), Math.sin(ang * AH.RAD)]);
      const R = 64;
      const p1 = V.add(r.m, V.mul(dA, R)), p2 = V.add(r.m, V.mul(dC, R));
      const sweep = V.cross(dA, dC) > 0 ? 1 : 0;
      AH.attr(r.wedge, {
        d: `M${r.m[0]} ${r.m[1]}L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}A${R} ${R} 0 0 ${sweep} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}Z`,
        fill: st === 'klappert' ? 'url(#v34-hatch)' : col, stroke: col,
      });
      const e = V.add(r.m, V.mul(dA, R + 14));
      AH.attr(r.ext, { x1: r.m[0], y1: r.m[1], x2: e[0], y2: e[1] });
      // Angle label just beyond the schijnbare wind line, on the side away from the sail.
      const lp = V.add(r.m, V.add(V.mul(dA, R + 4), V.mul(V.perp(dA), sweep ? -14 : 14)));
      AH.attr(r.deg, { x: lp[0], y: lp[1], fill: col, text: `${Math.max(0, Math.round(alpha))}°` });
      AH.attr(r.state, { fill: col, text: STATE[st].word });
    });

    // Strong wind: hellend koppel meter.
    meterWrap.style.display = heavy ? '' : 'none';
    let heel = 0;
    if (heavy) {
      heel = heelMoment(pr, twist);
      AH.attr(mBar, { width: Math.max(16, Math.min(MW, MW * heel / MMAX)), fill: heel > P.rmMax ? C.kracht : C.moment });
      mVal.textContent = `${Math.round(heel / 10) * 10} Nm`;
    }

    // Verdict.
    const [top, midR, bot] = cur.rows;
    if (heavy && heel > P.rmMax) {
      verdict.set('Te veel helling. Geef meer twist: zo loos je druk bovenin.', 'bad');
    } else if (windC.value === 'hard') {
      verdict.set('Druk gelost: bovenin minder kracht, de boot blijft rechtop.', 'good');
    } else if (top.st === 'overtrokken' || midR.st === 'overtrokken') {
      verdict.set(`${top.st === 'overtrokken' ? 'Bovenin' : 'In het midden'} overtrokken: geef meer twist.`, 'bad');
    } else if (top.st === 'klappert' || midR.st === 'klappert') {
      verdict.set('Bovenin klappert het zeil: minder twist.', 'bad');
    } else if (bot.alpha - top.alpha > 7) {
      verdict.set('Overal goed, maar bovenin staat het zeil ver open. Iets minder twist geeft meer kracht.', '');
    } else {
      verdict.set('Overal de goede aanvalshoek.', 'good');
    }
    draw(0);
  }

  // Animated parts: luffing sections flutter, the leech tell-tale curls when stalled.
  let time = 0;
  function draw(dt) {
    if (!cur) return;
    time += dt;
    const t = time;
    cur.rows.forEach(({ r, ang, st }) => {
      const pts = sectionPts(r, ang, st === 'klappert', t);
      AH.attr(r.sec, { d: AH.pathD(pts), stroke: STATE[st].color });
      // Tell-tale on the leech: streams aft when the flow is attached, curls when stalled.
      const base = pts[16];
      const along = V.norm(V.sub(pts[16], pts[14]));
      let p = base;
      const tp = [p];
      let a = Math.atan2(along[1], along[0]);
      for (let i = 1; i <= 6; i++) {
        const k = i / 6;
        let da;
        if (st === 'overtrokken') da = 1.6 * k * Math.sin(t * 10 + i * 1.1 + r.phase) + 0.5 * k;   // twirls
        else if (st === 'klappert') da = 0.5 * k * Math.sin(t * 6 + i + r.phase);
        else da = 0.08 * Math.sin(t * 7 + i * 1.3 + r.phase);                               // streams
        const d = [Math.cos(a + da), Math.sin(a + da)];
        p = V.add(p, V.mul(d, 6));
        tp.push(p);
      }
      AH.attr(r.thread, { d: AH.pathD(tp) });
    });
  }

  windC.on(() => { twistS.value = 0; update(); });
  twistS.on(update);
  update();
  if (!AH.reduceMotion) AH.loop(root, (dt) => draw(dt));
});
