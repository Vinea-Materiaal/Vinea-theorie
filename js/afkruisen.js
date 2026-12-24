/*
 * Vlaag bij het afkruisen en oploeven in een vlaag (Vinea theorie, aero hydro toepassing thema 3).
 * Kopie van Zeilnerd 2.2 (windvlaag) met een eigen naam.
 * Modus 'afkruisen' (standaard), ruime koers:
 *  1 vlaag komt: werkelijke wind groter, bootsnelheid nog gelijk -> schijnbare wind sterker en ruimer.
 *  2 afvallen: de zeiler valt af naar de koers met de beste VMG voor de wind die hij voelt: lager.
 *  3 vlaag voorbij: werkelijke wind kleiner, boot nog snel -> schijnbare wind scherper en zwakker.
 *  4 oploeven: terug naar de oude koers, zodat de zeilen weer trekken en de boot snelheid houdt.
 * Modus 'oploeven' (data-modus="oploeven"), aan de wind: dezelfde vier fasen, maar de zeiler stuurt
 * op zijn verklikkers (houdt de hoek van de schijnbare wind gelijk): oploeven in de vlaag, afvallen
 * erna. Een spookboot die zijn koers houdt (zeilen getrimd, niet sturen) laat de netto diepte- of
 * hoogtewinst zien.
 *
 * Boot: binnen een bootknop (bootknop.js) de gekozen boot, anders de Topaz 16 (oude pagina C3).
 * Model: bootsnelheid volgt de evenwichtssnelheid (AHM.equilibrium) met een vertraging TAU (de Valk
 * het langst). De zeiler voelt de wind REACT s later, hoogstens TURN graden per seconde.
 * Vereenvoudigd: geen golven, geen gennaker, geen helling of vliegende romp.
 */
AH.viz('afkruisen', ({ root, stage, controls, body }) => {
  const { C, V } = AH;
  const KN = AHM.KN;
  // Modus: 'afkruisen' (ruim, standaard) of 'oploeven' (aan de wind), via data-modus op de sectie.
  const UP = root.dataset.modus === 'oploeven';
  // Boot: met een bootknop de gekozen boot (AH.boatKey), op de oude catamaranpagina de Topaz.
  const BOOT = root.closest('[data-boten]') ? (AHM.BOATS[AH.boatKey] ? AH.boatKey : 'vago') : 'topaz';
  const BASE = 6;            // werkelijke wind buiten de vlaag, kn
  let TWA0 = UP ? 45 : 140;  // koers voor de vlaag: beste VMG in BASE kn (wordt berekend)
  // Topaz op ruime koers: boven 10 kn ligt de koers met de beste VMG in het model juist hoger, en dan
  // loeft hij op in de vlaag. Dat past niet bij de les (afvallen), dus de vlaag is daar hoogstens 10 kn.
  const MAX_VLAAG = BOOT === 'topaz' && !UP ? 10 : 12;
  const T = UP ? 34 : 40;    // length of the story, s
  const DT = 0.05;           // simulation step, s
  const TAU = { vago: 3, polyvalk: 6, topaz: 4 }[BOOT]; // s: lag of the boat speed (de Valk is zwaar)
  const REACT = 0.8;         // s: the sailor reacts to the schijnbare wind this late
  const TURN = UP ? 3 : 5;   // deg/s: how fast the sailor steers
  const MIN_TWA = UP ? 30 : 115, MAX_TWA = UP ? 75 : 165; // aan de wind / ruim, niet plat voor de wind
  const TW0 = UP ? 28 : 100, TW1 = UP ? 90 : 178;          // range of the speed table
  // Oude builds bij een klik op de bootknop opruimen.
  if (root._afkStop) root._afkStop();
  const GUST_S = 16;         // s: about how long the boat stays in the gust
  const EDGE = 6;            // m: width of the gust edge (wind ramps over it)
  const SPEED = 2.4;         // playback: story seconds per real second (slower around the turns)
  const SC = 17;             // pixels per metre on the water
  const PX = 11;             // pixels per knot for the wind arrows

  body.classList.add('wide');
  root.classList.add('afk');
  const UID = root.id;
  controls.classList.add('row');

  if (!document.getElementById('afkruisen-style')) {
    const st = document.createElement('style');
    st.id = 'afkruisen-style';
    st.textContent = `.afk .stage.narrow .lbl { font-size: 17px; }
.afk .stage.narrow .lbl.small { font-size: 15px; }
.afk .stage.narrow .lbl.big { font-size: 20px; }
.afk .stage .chart-svg { margin-top: 10px; }
.afk .playrow, .afk .controls .legend { grid-column: 1 / -1; }
.afk .playrow { display: flex; gap: 14px; align-items: end; }
.afk .playrow .ctl { flex: 1; }
.afk .playrow .btn { min-width: 104px; }`;
    document.head.appendChild(st);
  }

  const PHASES = UP ? [
    { nr: 0, title: 'Aan de wind', sub: '' },
    { nr: 1, title: 'Vlaag komt', sub: 'schijnbare wind ruimer, sterker' },
    { nr: 2, title: 'Oploeven', sub: 'hoger varen, zeilen blijven goed' },
    { nr: 3, title: 'Vlaag voorbij', sub: 'schijnbare wind scherper, zwakker' },
    { nr: 4, title: 'Afvallen', sub: 'terug naar je oude koers' },
  ] : [
    { nr: 0, title: 'Afkruisen', sub: '' },
    { nr: 1, title: 'Vlaag komt', sub: 'schijnbare wind ruimer, sterker' },
    { nr: 2, title: 'Afvallen', sub: 'lager varen, zeilen blijven trekken' },
    { nr: 3, title: 'Vlaag voorbij', sub: 'schijnbare wind scherper, zwakker' },
    { nr: 4, title: 'Oploeven', sub: 'terug naar je oude koers' },
  ];

  /* ---------- Physics ---------- */

  // Equilibrium boat speed (m/s) per course, one row per werkelijke wind (kn); cached.
  const rows = new Map();
  function veqRow(kn) {
    if (!rows.has(kn)) {
      const r = [];
      for (let twa = TW0; twa <= TW1; twa += 2) r.push(AHM.equilibrium({ tws: kn * KN, twa, boat: BOOT }).bs);
      rows.set(kn, r);
    }
    return rows.get(kn);
  }
  const rowAt = (row, twa) => {
    const x = AH.clamp((twa - TW0) / 2, 0, row.length - 1.001);
    const i = Math.floor(x);
    return AH.lerp(row[i], row[i + 1], x - i);
  };
  // Between BASE and the gust: interpolate the two rows.
  function veq(twsKn, twa, gustKn) {
    const a = rowAt(veqRow(BASE), twa), b = rowAt(veqRow(gustKn), twa);
    return AH.lerp(a, b, AH.clamp((twsKn - BASE) / (gustKn - BASE || 1), 0, 1));
  }

  // Koers (twa) met de beste VMG naar benedenwinds voor een werkelijke wind (kn), uit het model.
  const best = new Map();
  function bestTwa(kn) {
    const k = Math.round(kn * 2) / 2;
    if (!best.has(k)) {
      const lo = Math.floor(k), hi = Math.ceil(k), f = k - lo;
      const a = veqRow(lo), b = veqRow(hi);
      let top = MIN_TWA, vmg = -1;
      for (let twa = MIN_TWA; twa <= MAX_TWA; twa += 1) {
        const v = AH.lerp(rowAt(a, twa), rowAt(b, twa), f) * (UP ? 1 : -1) * Math.cos(twa * AH.RAD);
        if (v > vmg) { vmg = v; top = twa; }
      }
      best.set(k, top);
    }
    return best.get(k);
  }

  // Aan de wind: de koers waarbij de schijnbare wind onder hoek `awa` binnenkomt, bij werkelijke wind
  // kn en bootsnelheid bs (m/s). Bisectie: de hoek groeit met de koers.
  function twaFor(kn, bs, awa) {
    let lo = MIN_TWA, hi = MAX_TWA;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (AHM.apparent(kn * KN, mid, bs).awa < awa) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // The gust: a wide ellipse of stronger wind drifting downwind (down the screen). 0..1 inside.
  function gustAt(g, p, t) {
    const c = [g.c0[0], g.c0[1] + g.v * t];
    const q = Math.hypot((p[0] - c[0]) / g.rx, (p[1] - c[1]) / g.ry);
    return AH.clamp((1 - q) * g.ry / EDGE, 0, 1);
  }

  /*
   * Simulates the story for both boats. Per time step:
   * { p: [x, y] m (y down = downwind), twa, bs (m/s), tws (kn), awa, aws (m/s), turn (deg/s) }.
   */
  function simulate(gustKn) {
    TWA0 = bestTwa(BASE);
    const bs0 = veq(BASE, TWA0, gustKn);
    const awa0 = AHM.apparent(BASE * KN, TWA0, bs0).awa;
    const down = -bs0 * Math.cos(TWA0 * AH.RAD);     // m/s: hoe snel de boot naar benedenwinds gaat
    const g = { rx: 260, v: gustKn * KN * 0.8 };
    g.ry = Math.max(20, (g.v - down * (UP ? 1 : 1.15)) * GUST_S / 2);
    const tA = 3;                                     // de voorkant van de vlaag haalt de boot na ± 3 s in
    g.c0 = [-45, down * tA - g.v * tA - g.ry + EDGE * 0.5];
    const lag = Math.round(REACT / DT);
    const boats = [true, false].map((steer) => ({ steer, p: [0, 0], twa: TWA0, bs: bs0, out: [] }));
    const n = Math.round(T / DT);
    for (let i = 0; i <= n; i++) {
      for (const b of boats) {
        const t = i * DT;
        const tws = BASE + (gustKn - BASE) * gustAt(g, b.p, t);
        const aw = AHM.apparent(tws * KN, b.twa, b.bs);
        const rec = { p: b.p.slice(), twa: b.twa, bs: b.bs, tws, awa: aw.awa, aws: aw.aws, turn: 0 };
        b.out.push(rec);
        if (b.steer) {
          // De zeiler voelt de wind van REACT s geleden en stuurt naar de beste koers voor die wind.
          const seen = b.out[Math.max(0, i - lag)];
          // Aan de wind: stuur op je verklikkers, houd de hoek van de schijnbare wind gelijk.
          // Ruim: stuur naar de koers met de beste VMG voor de wind die je voelt.
          const want = AH.clamp(UP ? twaFor(seen.tws, b.bs, awa0) : bestTwa(seen.tws), MIN_TWA, MAX_TWA);
          const d = AH.clamp(want - b.twa, -TURN * DT, TURN * DT);
          b.twa += d;
          rec.turn = d / DT;
        }
        b.bs += (veq(tws, b.twa, gustKn) - b.bs) / TAU * DT;
        // Wind from bearing 0: the bow points along bearing twa (up and to the right).
        b.p = V.add(b.p, V.mul(V.dir(b.twa), b.bs * DT));
      }
    }
    const [main, ghost] = boats.map((b) => b.out);
    // Phase starts from what happened.
    const idx = (from, test) => { for (let i = from; i < main.length; i++) if (test(main[i], i)) return i; return main.length - 1; };
    const i1 = idx(0, (s) => s.tws > BASE + 0.3);
    const sg = UP ? -1 : 1;                           // afvallen = +, oploeven = -
    const i2 = idx(i1, (s) => sg * (s.twa - TWA0) > 0.3);
    const iFull = idx(i2, (s) => s.tws > gustKn - 0.05);
    const i3 = idx(iFull, (s) => s.tws < gustKn - 0.3);
    const i4 = idx(i3, (s) => -sg * s.turn > 0.2);
    const phases = [[0, 0], [i1, 1], [i2, 2], [i3, 3], [i4, 4]].map(([i, nr]) => [i * DT, nr]);
    let maxTwa = TWA0, minTwa = TWA0;
    for (const s of main) { maxTwa = Math.max(maxTwa, s.twa); minTwa = Math.min(minTwa, s.twa); }
    return { main, ghost, g, awa0, bs0, phases, gustKn, minTwa, maxTwa };
  }

  /* ---------- Drawing ---------- */

  let W = 760, H = 470;
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: `${AHM.BOATS[BOOT].name} ${UP ? 'aan de wind' : 'op een ruime koers'} vaart door een windvlaag. Met de werkelijke wind, de vaartwind en de schijnbare wind, en het gevaren spoor.` });
  const defs = AH.el('defs', {}, s);
  const clip = AH.el('clipPath', { id: `${UID}-in` }, defs);
  const clipE = AH.el('ellipse', {}, clip);
  const mask = AH.el('mask', { id: `${UID}-out`, maskUnits: 'userSpaceOnUse' }, defs);
  const maskR = AH.el('rect', { x: 0, y: 0, fill: '#fff' }, mask);
  const maskE = AH.el('ellipse', { fill: '#000' }, mask);

  const bg = AH.el('rect', { x: 0, y: 0, width: W, height: H, fill: C.water }, s);
  const gustG = AH.el('g', {}, s);
  const gustEls = [0, 2, 4].map((d) => ({ d, e: AH.el('ellipse', { fill: '#2f6f9f', 'fill-opacity': 0.1 }, gustG) }));
  const gustLbl = AH.text(gustG, 0, 0, 'vlaag', { cls: 'lbl big', fill: '#1d4f78' });
  const flowG = AH.el('g', {}, s);          // water marks and air arrows, rebuilt on resize
  let water = null, airIn = null, airOut = null;

  const trackG = AH.el('g', {}, s);
  const ghostTrack = AH.el('path', { fill: 'none', stroke: C.muted, 'stroke-width': 2.5, 'stroke-dasharray': '7 6', 'stroke-opacity': 0.8 }, trackG);
  const mainTrack = AH.el('path', { fill: 'none', stroke: C.fg, 'stroke-width': 3, 'stroke-linejoin': 'round' }, trackG);
  const hoogG = AH.el('g', {}, s);
  const hl1 = AH.el('line', { stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, hoogG);
  const hl2 = AH.el('line', { stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, hoogG);
  const hBar = AH.el('path', { fill: 'none', stroke: C.kracht, 'stroke-width': 3, 'stroke-linecap': 'round' }, hoogG);
  const hTxt = AH.text(hoogG, 0, 0, '', { fill: C.kracht, anchor: 'start' });
  const marks = AH.el('g', {}, s);

  const ghostG = AH.el('g', { opacity: 0.45 }, s);
  const ghostBoat = AH.boatTop(ghostG, { s: SC, type: BOOT });
  const ghostLbl = AH.text(s, 0, 0, 'zonder sturen', { cls: 'lbl small', fill: C.muted });
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: SC, type: BOOT });
  const steerArc = AH.arc(s, { color: C.accent, width: 3 });

  const triG = AH.el('g', {}, s);
  const refLine = AH.el('line', { stroke: C.schijn, 'stroke-width': 2, 'stroke-dasharray': '5 5', 'stroke-opacity': 0.8 }, triG);
  const aTrue = AH.arrow(triG, { color: C.werkelijk, width: 5, label: 'werkelijke wind' });
  const aBoat = AH.arrow(triG, { color: C.vaart, width: 5, label: 'vaartwind' });
  const aApp = AH.arrow(triG, { color: C.schijn, width: 5, label: 'schijnbare wind' });

  // Fixed overlays: wind direction, the current phase, the flow key.
  const windG = AH.el('g', {}, s);
  const windTxt = AH.text(windG, 0, 22, 'wind', { cls: 'lbl big', fill: C.werkelijk });
  const windArrow = AH.arrow(windG, { color: C.werkelijk, width: 4 });
  const phaseG = AH.el('g', {}, s);
  const phaseBox = AH.el('rect', { x: 10, y: 10, rx: 12, fill: '#fff', 'fill-opacity': 0.93, stroke: C.accent, 'stroke-width': 1.5 }, phaseG);
  const phaseNr = AH.el('circle', { cx: 34, cy: 33, r: 15, fill: C.accent }, phaseG);
  const phaseNrT = AH.text(phaseG, 34, 34, '1', { cls: 'lbl', fill: '#fff' });
  phaseNrT.style.stroke = 'none';
  const phaseT = AH.text(phaseG, 58, 33, '', { cls: 'lbl big', fill: C.accent, anchor: 'start' });
  const phaseS = AH.text(phaseG, 22, 60, '', { cls: 'lbl small', fill: C.fg, anchor: 'start' });
  let keyG = null;

  // Dial: the angle between the bow and the schijnbare wind, as the sailor sees it (bow up).
  const DR = 54;
  const dialG = AH.el('g', {}, s);
  AH.el('circle', { r: DR + 8, fill: '#fff', 'fill-opacity': 0.92, stroke: '#b9d9ea', 'stroke-width': 1.5 }, dialG);
  AH.el('path', { d: AH.pathD(AH.hullTop().map((p) => V.mul(p, 9)), true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 1.5 }, dialG);
  AH.el('line', { x1: 0, y1: -24, x2: 0, y2: -DR, stroke: C.fg, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, dialG);
  const dialRef = AH.el('line', { stroke: C.schijn, 'stroke-width': 2, 'stroke-dasharray': '4 4', 'stroke-opacity': 0.7 }, dialG);
  const dialArc = AH.el('path', { fill: 'none', stroke: C.schijn, 'stroke-width': 2.5 }, dialG);
  const dialArrow = AH.arrow(dialG, { color: C.schijn, width: 4, head: 11 });
  const dialTxt = AH.text(dialG, 0, 0, '', { cls: 'lbl big', fill: C.schijn });
  const dialCap = AH.text(dialG, 0, DR + 24, '', { cls: 'lbl', fill: C.schijn });
  const dialSteerArc = AH.arc(dialG, { color: C.accent, width: 3 });
  const dialSteer = AH.text(dialG, 0, DR + 46, '', { cls: 'lbl', fill: C.accent });
  function drawDial(m) {
    AH.attr(dialG, { transform: `translate(${W - DR - 18} ${DR + 18})` });
    const b = -m.awa, b0 = -sim.awa0;                   // wind over the port side: left of the bow
    const P = (deg, r) => V.mul(V.dir(deg), r);
    dialArrow.set(P(b, DR + 4), P(b, 14));
    const r0 = P(b0, DR);
    AH.attr(dialRef, { x1: 0, y1: 0, x2: r0[0], y2: r0[1] });
    const d = m.awa - sim.awa0;
    dialRef.style.display = Math.abs(d) > 0.6 ? '' : 'none';
    const A = P(0, 36), B = P(b, 36);
    AH.attr(dialArc, { d: `M${A[0].toFixed(1)} ${A[1].toFixed(1)}A36 36 0 0 0 ${B[0].toFixed(1)} ${B[1].toFixed(1)}` });
    AH.attr(dialTxt, { x: 22, y: 34 });
    dialTxt.textContent = `${Math.round(m.awa)}°`;
    // Ruimer / scherper than the target angle.
    dialCap.textContent = d > 1.5 ? `${Math.round(d)}° ruimer` : d < -1.5 ? `${Math.round(-d)}° scherper` : 'hoek goed';
    AH.attr(dialCap, { fill: Math.abs(d) > 1.5 ? C.kracht : C.vaart });
    // What the sailor does now.
    const turning = Math.abs(m.turn) > 0.2, sgn = Math.sign(m.turn);
    dialSteerArc.show(turning);
    if (turning) dialSteerArc.set([0, 0], 31, -sgn * 2, sgn * 34);
    dialSteer.textContent = turning ? (sgn < 0 ? '↺ oploeven' : '↻ afvallen') : '';
  }

  // Charts under the map: angles and speeds over time.
  const cs = AH.el('svg', { class: 'chart-svg', role: 'img', 'aria-label': 'Grafiek van de koers, de hoek van de schijnbare wind en de snelheden in de tijd, met de fasen 1 tot 4' }, stage);
  AH.panels(stage, [[s, 'Boot'], [cs, 'Grafieken']]);
  let chartA, chartB, cursorA, cursorB;

  /* ---------- Controls ---------- */

  // Eerst zelf stap voor stap; de hele film afspelen kan ook.
  const stapRow = AH.htmlEl('div', { class: 'staprow' }, controls);
  const st = AH.stappen(stapRow, { fasen: () => sim.phases, T, tijd: () => t, seek: (v) => seek(v), speel: () => setPlaying(true) });
  const playRow = AH.htmlEl('div', { class: 'playrow' }, controls);
  const playBtn = AH.button(playRow, { label: '▶ Speel af', onClick: () => toggle() });
  const time = AH.slider(playRow, { label: 'Tijd', min: 0, max: T, step: 0.05, value: 0, fmt: (v) => `${AH.fmt(v, 1)} s` });
  const gust = AH.slider(controls, { label: `Wind in de vlaag (buiten de vlaag ${BASE} kn)`, min: 8, max: MAX_VLAAG, step: 1, value: Math.min(10, MAX_VLAAG - 1), fmt: (v) => `${v} kn` });
  const out = AH.readouts(controls);
  const rTws = out.add('Werkelijke wind', C.werkelijk);
  const rBs = out.add('Bootsnelheid', C.vaart);
  const rAwa = out.add('Hoek schijnbare wind', C.schijn);
  const rTwa = out.add('Koers t.o.v. werkelijke wind', C.fg);
  const rH = out.add(UP ? 'Hoogtewinst' : 'Dieptewinst', C.kracht);
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[C.werkelijk, 'werkelijke wind'], [C.vaart, 'vaartwind'], [C.schijn, 'schijnbare wind'], [C.fg, 'jouw spoor'], [C.muted, 'zonder sturen']]);

  /* ---------- State ---------- */

  let sim = null, t = 0, playing = false, lastT = 0, lastCam = null;

  const KEYS = ['twa', 'bs', 'tws', 'awa', 'aws', 'turn'];
  const sample = (arr, tt) => {
    const x = AH.clamp(tt / DT, 0, arr.length - 1.0001);
    const i = Math.floor(x), f = x - i;
    const a = arr[i], b = arr[i + 1];
    const o = { p: V.lerp(a.p, b.p, f) };
    for (const k of KEYS) o[k] = AH.lerp(a[k], b[k], f);
    return o;
  };

  function phaseAt(tt) {
    let cur = sim.phases[0];
    for (const ph of sim.phases) if (tt >= ph[0] - 1e-6) cur = ph;
    return PHASES[cur[1]];
  }

  function rebuild() {
    sim = simulate(gust.value);
    lastCam = null;
    buildCharts();
    draw();
  }

  /* ---------- Charts ---------- */

  function buildCharts() {
    cs.textContent = '';
    const narrow = W < 600;
    const cw = W, ch = narrow ? 362 : 180;
    AH.attr(cs, { viewBox: `0 0 ${cw} ${ch}` });
    const pad = 46;
    const w1 = narrow ? cw - pad - 16 : (cw - pad * 2 - 30) / 2;
    const h1 = narrow ? 100 : 112;
    const top = 46;
    const xt = UP ? [0, 10, 20, 30] : [0, 10, 20, 30, 40];
    chartA = AH.chart(cs, { x: pad, y: top, w: w1, h: h1, xr: [0, T], yr: UP ? [10, 90] : [60, 180], yticks: UP ? [20, 40, 60, 80] : [80, 100, 120, 140, 160], xticks: xt });
    const bx = narrow ? pad : pad * 2 + w1 + 30 - 16, by = narrow ? top + h1 + 74 : top;
    chartB = AH.chart(cs, { x: bx, y: by, w: w1, h: h1, xr: [0, T], yr: [0, 14], yticks: [0, 4, 8, 12], xticks: xt });
    AH.text(chartA.el, -40, -32, 'hoek (°)', { cls: 'lbl small', fill: C.muted, anchor: 'start' });
    AH.text(chartB.el, -40, -32, 'snelheid (kn)', { cls: 'lbl small', fill: C.muted, anchor: 'start' });
    const pts = (arr, key, k = 1) => arr.filter((_, i) => i % 4 === 0).map((q, i) => [i * 4 * DT, q[key] * k]);
    // Phases: alternating light bands with their number on top.
    const ph = sim.phases.slice(1);
    let lastX = -99;
    for (const c of [chartA, chartB]) {
      ph.forEach(([tp, nr], j) => {
        const te = j + 1 < ph.length ? ph[j + 1][0] : T;
        if (nr % 2) AH.el('rect', { x: c.X(tp), y: 0, width: Math.max(0, c.X(te) - c.X(tp)), height: h1, fill: C.accent, 'fill-opacity': 0.07 }, c.el);
        AH.el('line', { x1: c.X(tp), x2: c.X(tp), y1: 0, y2: h1, stroke: C.accent, 'stroke-opacity': 0.4, 'stroke-dasharray': '3 3' }, c.el);
        const mid = (c.X(tp) + c.X(Math.min(te, tp + 6))) / 2;
        if (c === chartA || narrow) {
          // Number of the phase above the chart; short phases push the next number to the right.
          if (j === 0) lastX = -99;
          const x = Math.max(AH.clamp(mid, c.X(tp) + 6, c.X(te) - 6), lastX + 15);
          lastX = x;
          const tt = AH.text(c.el, x, -11, String(nr), { cls: 'lbl small', fill: C.accent });
          tt.style.fontWeight = 800;
        }
      });
    }
    chartA.line(C.fg, { width: 2, dash: '5 4' }).set(pts(sim.ghost, 'twa'));
    chartA.line(C.schijn, { width: 2, dash: '5 4' }).set(pts(sim.ghost, 'awa'));
    chartA.line(C.fg, { width: 3 }).set(pts(sim.main, 'twa'));
    chartA.line(C.schijn, { width: 3 }).set(pts(sim.main, 'awa'));
    chartB.line(C.werkelijk, { width: 3 }).set(pts(sim.main, 'tws'));
    chartB.line(C.vaart, { width: 2, dash: '5 4' }).set(pts(sim.ghost, 'bs', 1 / KN));
    chartB.line(C.vaart, { width: 3 }).set(pts(sim.main, 'bs', 1 / KN));
    // Line names at the right end.
    const endLbl = (c, v, str, col, dy) => AH.text(c.el, c.X(T) - 4, c.Y(v) + dy, str, { cls: 'lbl small', fill: col, anchor: 'end' });
    const mE = sim.main[sim.main.length - 1];
    endLbl(chartA, mE.twa, 'koers', C.fg, -12);
    endLbl(chartA, mE.awa, 'schijnbare wind', C.schijn, 12);
    endLbl(chartB, mE.tws, 'werkelijke wind', C.werkelijk, -12);
    endLbl(chartB, mE.bs / KN, 'boot', C.vaart, 14);
    AH.text(chartA.el, w1, h1 + 28, 'tijd (s)', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    AH.text(chartB.el, w1, h1 + 28, 'tijd (s)', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    cursorA = AH.el('line', { y1: 0, y2: h1, stroke: C.accent, 'stroke-width': 2 }, chartA.el);
    cursorB = AH.el('line', { y1: 0, y2: h1, stroke: C.accent, 'stroke-width': 2 }, chartB.el);
    // Tap or drag on a chart to jump in time.
    for (const c of [chartA, chartB]) {
      const hit = AH.el('rect', { x: 0, y: 0, width: w1, height: h1, fill: 'transparent' }, c.el);
      const go = (p) => seek(AH.clamp(p[0] / w1 * T, 0, T));
      AH.drag(hit, cs, go, { space: c.el, onStart: go });
      hit.style.cursor = 'ew-resize';
    }
  }

  /* ---------- One frame ---------- */

  function draw() {
    const m = sample(sim.main, t), g = sample(sim.ghost, t);
    const narrow = W < 600;
    const anchor = narrow ? [W * 0.4, UP ? H * 0.56 : H * 0.42] : [W * 0.42, H * 0.45];
    const cam = m.p;
    const X = (p) => V.add(V.mul(V.sub(p, cam), SC), anchor);

    // Gust patch, with a soft edge.
    const gc = X([sim.g.c0[0], sim.g.c0[1] + sim.g.v * t]);
    for (const { d, e } of gustEls) AH.attr(e, { cx: gc[0], cy: gc[1], rx: (sim.g.rx - d) * SC, ry: (sim.g.ry - d) * SC });
    for (const e of [clipE, maskE]) AH.attr(e, { cx: gc[0], cy: gc[1], rx: sim.g.rx * SC, ry: sim.g.ry * SC });
    const front = gc[1] + sim.g.ry * SC, back = gc[1] - sim.g.ry * SC;
    let ly = front - 26 > 110 && front < H - 20 ? front - 26 : back + 30 > 110 && back + 30 < H - 20 ? back + 30 : -1;
    // Smal scherm: tussen de windpijl en het rondje, waar geen andere tekst staat.
    if (narrow && ly > 0 && ly < anchor[1]) ly = Math.min(ly, 196);
    // Niet over de boot of de winddriehoek heen (die wijst bij opkruisen omhoog, bij afkruisen omlaag).
    if (narrow && ly > anchor[1] - (UP ? 110 : 60) && ly < anchor[1] + (UP ? 60 : 100)) ly = -1;
    AH.attr(gustLbl, { x: narrow ? W * 0.5 : anchor[0] + 150, y: ly });
    gustLbl.style.display = ly > 0 ? '' : 'none';

    // Moving marks, in the frame of the boat: water streams back, air moves with the schijnbare wind.
    const dts = t - lastT;
    if (lastCam && water) {
      // A jump on the timeline can move the marks further than their box: wrap it first.
      const wrap = (d) => [d[0] % (W + 40), d[1] % (H + 40)];
      const dcam = V.mul(V.sub(cam, lastCam), -SC);   // water fixed to the earth
      const vb = V.mul(V.dir(m.twa), -m.bs * SC);     // px/s: how the water streams past now
      const air = (kn) => V.add(V.mul(V.dir(180), kn * KN * SC), vb);
      water.update(1, wrap(dcam));
      airIn.update(1, wrap(V.add(V.mul(V.dir(180), sim.gustKn * KN * SC * dts), dcam)));
      airOut.update(1, wrap(V.add(V.mul(V.dir(180), BASE * KN * SC * dts), dcam)));
      // Point the marks along the flow of this moment (a jump may have pointed them elsewhere).
      water.update(0, vb);
      airIn.update(0, air(sim.gustKn));
      airOut.update(0, air(BASE));
    }
    lastCam = cam.slice();
    lastT = t;

    // Tracks so far.
    const n = Math.max(1, Math.floor(t / DT));
    const pathOf = (arr) => {
      const list = [];
      for (let i = 0; i <= n; i += 3) list.push(X(arr[i].p));
      list.push(X(sample(arr, t).p));
      return AH.pathD(list);
    };
    AH.attr(mainTrack, { d: pathOf(sim.main) });
    AH.attr(ghostTrack, { d: pathOf(sim.ghost) });

    // Phase markers on the track.
    marks.textContent = '';
    for (const [tp, nr] of sim.phases) {
      if (nr === 0 || tp > t) continue;
      const q = X(sample(sim.main, tp).p);
      const pq = V.add(q, [-20, 8]);
      AH.el('circle', { cx: pq[0], cy: pq[1], r: 11, fill: '#fff', stroke: C.accent, 'stroke-width': 2 }, marks);
      const tt = AH.text(marks, pq[0], pq[1] + 1, String(nr), { cls: 'lbl small', fill: C.accent });
      tt.style.stroke = 'none';
    }

    // Boats, with the sails trimmed to their own schijnbare wind (boom to starboard = positive).
    const trim = (b, q) => {
      const boom = AH.clamp(AHM.bestBoom(q.awa), 0, 80);
      const luffs = AHM.sailCoeffs(q.awa - boom).state === 'klappert';
      b.pose(X(q.p), q.twa).set({ sail: boom, jib: Math.min(boom * 0.8, 60), bulge: luffs ? 0.06 : 0.25, lee: 1 });
    };
    trim(boat, m);
    trim(ghostBoat, g);
    const gp = X(g.p), mp = X(m.p);
    AH.attr(ghostLbl, { x: gp[0] + 34, y: gp[1] + 46 });
    ghostLbl.style.display = V.len(V.sub(g.p, m.p)) > 3 ? '' : 'none';

    // Steering: curved arrow at the bow while the sailor turns.
    const turning = Math.abs(m.turn) > 0.2;
    steerArc.show(turning);
    if (turning) {
      const sgn = Math.sign(m.turn);                  // - = oploeven (towards the wind), + = afvallen
      steerArc.set(mp, 56, m.twa - sgn * 2, m.twa + sgn * 26);
    }

    // Dieptewinst: hoeveel verder benedenwinds (lager op het scherm) je bent dan de spookboot.
    // Hoogtewinst (aan de wind): hoeveel verder bovenwinds (hoger op het scherm).
    const gain = UP ? g.p[1] - m.p[1] : m.p[1] - g.p[1];
    const showGain = Math.abs(gain) > (narrow && !UP ? 1.5 : 0.3);
    hoogG.style.display = showGain ? '' : 'none';
    if (showGain) {
      const lw = narrow ? 125 : 150;
      const bx = Math.min(W - lw - 24, Math.max(mp[0], gp[0]) + 70);
      AH.attr(hl1, { x1: mp[0] + 8, x2: bx + 8, y1: mp[1], y2: mp[1] });
      AH.attr(hl2, { x1: gp[0] + 8, x2: bx + 8, y1: gp[1], y2: gp[1] });
      AH.attr(hBar, { d: `M${bx - 6} ${mp[1]}H${bx + 6}M${bx} ${mp[1]}V${gp[1]}M${bx - 6} ${gp[1]}H${bx + 6}` });
      AH.attr(hTxt, { x: bx + 12, y: narrow ? Math.max(205, (mp[1] + gp[1]) / 2) : (mp[1] + gp[1]) / 2 });
      const wd = UP ? 'hoogte' : 'diepte';
      hTxt.textContent = narrow ? `${wd} ${gain > 0 ? '+' : '−'}${AH.fmt(Math.abs(gain), 1)} m` : `${wd}${gain > 0 ? 'winst' : 'verlies'} ${AH.fmt(Math.abs(gain), 1)} m`;
    }

    // Wind triangle at the mast (as in 2.1): werkelijke wind + vaartwind = schijnbare wind.
    const w = V.mul(V.dir(180), m.tws);                 // knots
    const v = V.mul(V.dir(m.twa), m.bs / KN);
    const app = V.sub(w, v);
    const mast = V.add(mp, V.rot([0, AH.BOAT.mastY * SC], m.twa));
    const start = V.sub(mast, V.mul(app, PX));
    const mid = V.add(start, V.mul(w, PX));
    aTrue.set(start, mid).label(`werkelijke wind ${AH.fmt(m.tws, 0)} kn`);
    aBoat.set(mid, mast).label(`vaartwind ${AH.fmt(m.bs / KN, 1)} kn`);
    aApp.set(start, mast).label(`schijnbare wind ${AH.fmt(V.len(app), 1)} kn`);
    const k = V.cross(V.sub(mid, start), V.sub(mast, start)) > 0 ? 1 : -1;
    aTrue.place(0.4, k);
    aBoat.place(0.5, k, 12);
    aApp.place(0.35, -k);
    // Where the schijnbare wind should come from (the angle the sailor keeps), dashed.
    const refDir = V.dir(m.twa - sim.awa0);
    const r0 = V.add(mast, V.mul(refDir, V.len(app) * PX * 1.05));
    AH.attr(refLine, { x1: mast[0], y1: mast[1], x2: r0[0], y2: r0[1] });
    refLine.style.display = Math.abs(m.awa - sim.awa0) > 0.6 ? '' : 'none';
    drawDial(m);

    // Fixed overlays.
    const wx = narrow ? 40 : W / 2 + 40, wy = narrow ? 112 : 22;
    AH.attr(windTxt, { x: wx, y: wy });
    windArrow.set([wx + 34, wy - 14], [wx + 34, wy + 16]);
    const ph = phaseAt(t);
    phaseNr.style.display = phaseNrT.style.display = ph.nr ? '' : 'none';
    phaseNrT.textContent = String(ph.nr);
    AH.attr(phaseT, { x: ph.nr ? 58 : 24 });
    phaseT.textContent = ph.title;
    phaseS.textContent = ph.sub;
    const subW = ph.sub.length * (narrow ? 7.6 : 6.6);
    AH.attr(phaseBox, { width: Math.max((ph.nr ? 70 : 34) + ph.title.length * 10.5, subW + 28), height: ph.sub ? 66 : 46 });

    // Charts and controls.
    for (const c of [[cursorA, chartA], [cursorB, chartB]]) AH.attr(c[0], { x1: c[1].X(t), x2: c[1].X(t) });
    time.value = t;
    rTws.set(`${AH.fmt(m.tws, 1)} kn`);
    rBs.set(`${AH.fmt(m.bs / KN, 1)} kn`);
    rAwa.set(`${Math.round(m.awa)}°`);
    rTwa.set(`${Math.round(m.twa)}°`);
    rH.set(`${AH.fmt(gain, 1)} m`);
    const end = t > T - 0.1;
    verdict.set(story(ph, m, gain, end), end && gain > 0 ? 'good' : '');
  }

  function story(ph, m, gain, end) {
    const d = Math.round(m.awa - sim.awa0);
    if (UP) {
      if (end) return gain >= 0.3
        ? `Hele vlaag samen: je kwam ${AH.fmt(gain, 1)} m hoger dan de boot die zijn koers hield.`
        : 'Hele vlaag samen: in een zwakke vlaag win je bijna geen hoogte.';
      switch (ph.nr) {
        case 0: return `Je vaart aan de wind in ${BASE} kn, op de koers met de beste VMG naar bovenwinds. Het donkere water is een vlaag.`;
        case 1: return `Meer werkelijke wind, nog dezelfde vaartwind: de schijnbare wind wordt sterker en komt ${d > 0 ? d + '° ' : ''}ruimer in. Je zeilen staan nu te strak.`;
        case 2: return `Je loeft op tot de schijnbare wind weer onder dezelfde hoek binnenkomt. De zeilen staan weer goed, je vaart hoger${BOOT === 'polyvalk' ? '; de zware Valk versnelt traag, dus de ruimere wind blijft lang' : ''}.`;
        case 3: return 'De vlaag is weg, maar je vaart nog hard. De schijnbare wind komt scherper in en wordt zwakker: je fok gaat klapperen als je zo hoog blijft.';
        default: return 'Je valt af naar je oude koers. De zeilen trekken weer en de boot houdt snelheid.';
      }
    }
    if (end) return gain >= 0.3
      ? `Hele vlaag samen: je kwam ${AH.fmt(gain, 1)} m dieper dan de boot die zijn koers hield.`
      : 'Hele vlaag samen: in een zwakke vlaag win je bijna geen diepte.';
    switch (ph.nr) {
      case 0: return `Je kruist af in ${BASE} kn, op de koers met de beste VMG naar benedenwinds. Het donkere water is een vlaag.`;
      case 1: return `Meer werkelijke wind, nog dezelfde vaartwind: de schijnbare wind wordt sterker en komt ${d > 0 ? d + '° ' : ''}ruimer in.`;
      case 2: return 'Je valt af. De schijnbare wind komt ruimer in, dus de zeilen blijven trekken, en de boot versnelt toch. Je vaart lager en even snel of sneller.';
      case 3: return 'De vlaag is weg, maar je vaart nog hard. De schijnbare wind komt veel scherper in en wordt zwakker: zo laag blijven kost snelheid.';
      default: return 'Je loeft op naar je oude koers. De zeilen krijgen weer druk en de boot houdt snelheid.';
    }
  }

  /* ---------- Time ---------- */

  function seek(tt) {
    st.los();
    t = tt;
    if (playing) setPlaying(false);
    draw();
  }
  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? '❚❚ Pauze' : '▶ Speel af';
    if (on) anim.start();
  }
  function toggle() {
    st.los();
    if (!playing && t >= T - 0.01) t = 0;
    setPlaying(!playing);
  }
  time.on((v) => seek(v));
  gust.on(() => rebuild());

  const anim = AH.loop(root, (dt) => {
    if (!playing) { anim.stop(); return; }
    // Slow motion while the wind changes and the sailor steers (phases 1-2 and 4).
    const ph = sim.phases;
    const slow = (t > ph[1][0] - 0.6 && t < ph[2][0] + 3) || (t > ph[3][0] - 0.6 && t < ph[4][0] + 3);
    t = Math.min(T, t + dt * (slow ? 0.9 : SPEED));
    if (st.klaar(t)) { t = st.eind; st.los(); setPlaying(false); }
    if (t >= T) setPlaying(false);
    draw();
  });
  anim.stop();

  /* ---------- Size ---------- */

  function buildFlow() {
    flowG.textContent = '';
    const box = [-20, -20, W + 40, H + 40];
    water = AH.waterMarks(flowG, { box, n: Math.round(W * H / 9000) });
    const inG = AH.el('g', { 'clip-path': `url(#${UID}-in)` }, flowG);
    const outG = AH.el('g', { mask: `url(#${UID}-out)` }, flowG);
    airIn = AH.windStreaks(inG, { box, n: Math.round(W * H / 7000), color: C.schijn });
    airOut = AH.windStreaks(outG, { box, n: Math.round(W * H / 11000), color: C.schijn });
    // Draw the arrows once in place (also for reduced motion).
    airIn.update(0, [0, 1]);
    airOut.update(0, [0, 1]);
    AH.attr(maskR, { width: W, height: H });
    if (keyG) keyG.remove();
    keyG = AH.flowKey(s, 18, H - 38, { air: C.schijn, airLabel: 'lucht' });
  }

  function resize() {
    const narrow = stage.clientWidth > 0 && stage.clientWidth < 600;
    const nw = narrow ? 440 : 760, nh = narrow ? 540 : 470;
    if (nw === W && sim) return;
    W = nw; H = nh;
    stage.classList.toggle('narrow', narrow);
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.attr(bg, { width: W, height: H });
    buildFlow();
    rebuild();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();
  let io = null;
  root._afkStop = () => { ro.disconnect(); if (io) io.disconnect(); playing = false; anim.stop(); };

  // De film start niet vanzelf: de cursist zet zelf de stappen.
});
