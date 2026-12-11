/*
 * Zeilbalans (Vinea theorie, vervangt Zeilnerd 7.1 op deze site).
 * Bovenaanzicht, wind van boven. Grootzeil, fok en zwaard (of bemanning) bepalen waar de
 * dwarskracht van de zeilen aangrijpt (Zp) en waar het water tegenhoudt (Lp). Het verschil geeft
 * een moment. Met het roer vast zie je hoeveel roer je nodig hebt om rechtdoor te varen; laat je
 * het roer los, dan draait de boot echt: de wind in tot de zeilen klapperen, of af tot voor de wind.
 *
 * Model (bewust eenvoudig, alleen het dwarse deel van de zeilkracht):
 *   dwarskracht per zeil = oppervlakte × trim × L(koers)
 *   L = 0 in de wind (< 28°), groeit tot 1 aan de wind (45°), neemt af tot 0 voor de wind (180°).
 *   moment = Σ dwarskracht × (positie zeil − positie Lp), langs de boot gemeten.
 *   Met data-mast op de sectie (catamaran, masttrim) komt er een schuif Mast bij: mast naar
 *   achteren schuift het zeilpunt van het grootzeil flink en dat van de fok een beetje naar achteren.
 *   De draaisnelheid is evenredig met het moment; de weerstand van de boot remt het draaien niet
 *   apart af. Getallen zijn verhoudingen, geen metingen.
 */
AH.viz('zeilbalans', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const B = AHM.BOATS[AH.boatKey];
  const ZWAARD = B.kind === 'zwaardboot';

  // Posities langs de boot als deel van de lengte (vooruit = negatief, zoals op het scherm).
  let Y_MAIN = 0.05, Y_JIB = -0.33;
  const Y_MAIN0 = Y_MAIN, Y_JIB0 = Y_JIB, Y_MAST = -0.12, Y_TACK = -0.47;
  const MAST = 'mast' in root.dataset;
  const W = 600, H = 540, CX = 300, CY = 300, S = 230;      // S: pixels per bootlengte
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Bovenaanzicht van een boot met zeilpunt en lateraalpunt', bg: C.water });

  // Wind
  const windG = AH.el('g', {}, s);
  for (const x of [120, 300, 480]) AH.arrow(windG, { color: C.werkelijk, width: 4 }).set([x, 14], [x, 62]);
  AH.text(windG, 334, 40, 'wind', { fill: C.werkelijk, anchor: 'start' });

  // Koersboog (waar ben je t.o.v. de wind)
  const koersT = AH.text(s, W - 16, H - 18, '', { anchor: 'end', cls: 'lbl big' });

  const boat = AH.el('g', {}, s);              // gedraaid met de koers
  const hullPts = [];
  for (let i = 0; i <= 20; i++) {             // eenvoudige rompvorm: spits voor, breed achter
    const t = i / 20, y = -0.5 + t;           // -0.5 boeg … 0.5 spiegel
    const w = 0.19 * Math.sin(Math.min(1, (t + 0.08) / 0.62) * Math.PI / 2) * (t > 0.85 ? 1 - (t - 0.85) * 0.6 : 1);
    hullPts.push([w, y]);
  }
  const hull = [...hullPts, ...hullPts.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * S, y * S]);
  AH.el('polygon', { points: AH.pts(hull), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, boat);
  AH.el('line', { x1: 0, y1: -0.5 * S, x2: 0, y2: 0.5 * S, stroke: '#c9d6e3', 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }, boat);

  const zwaardEl = ZWAARD ? AH.el('rect', { x: -4, width: 8, rx: 3, fill: '#8a99b3' }, boat) : null;
  const rudder = AH.el('line', { stroke: C.hullLine, 'stroke-width': 6, 'stroke-linecap': 'round' }, boat);
  const boom = AH.el('line', { stroke: C.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, boat);
  const jib = AH.el('line', { stroke: '#7d8aa6', 'stroke-width': 4, 'stroke-linecap': 'round' }, boat);
  AH.el('circle', { cx: 0, cy: Y_MAST * S, r: 6, fill: C.fg }, boat);

  const wlMain = AH.el('line', { stroke: C.kracht, 'stroke-width': 2, 'stroke-dasharray': '7 6', opacity: 0.6 }, boat);
  const wlJib = AH.el('line', { stroke: C.krachtLicht, 'stroke-width': 2, 'stroke-dasharray': '7 6', opacity: 0.8 }, boat);
  const armMain = AH.el('line', { stroke: C.moment, 'stroke-width': 4, 'stroke-linecap': 'round' }, boat);
  const armJib = AH.el('line', { stroke: C.moment, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.55 }, boat);
  const fMain = AH.arrow(boat, { color: C.kracht, width: 5 });
  const fJib = AH.arrow(boat, { color: C.krachtLicht, width: 5 });
  const fLat = AH.arrow(boat, { color: C.lp, width: 5 });

  // Labels en draaiboog in schermcoördinaten (niet meedraaien, blijft leesbaar)
  const top = AH.el('g', {}, s);
  const draai = AH.arc(top, { color: C.moment, width: 5 });
  const draaiT = AH.text(top, 0, 0, '', { fill: C.moment, cls: 'lbl big' });
  const mainT = AH.text(top, 0, 0, 'grootzeil', { fill: C.kracht, anchor: 'start' });
  const jibT = AH.text(top, 0, 0, 'fok', { fill: '#c45656', anchor: 'start' });
  const latT = AH.text(top, 0, 0, 'lateraalkracht', { fill: C.lp, anchor: 'end' });
  const pLp = AH.point(top, { label: 'Lp', color: C.lp, dx: -34, dy: 16 });

  // Bediening
  const pct = (v) => (v >= 95 ? 'helemaal aan' : v <= 5 ? 'helemaal los' : v + '%');
  const sGroot = AH.slider(controls, { label: 'Grootzeil aantrekken', min: 0, max: 100, value: 90, fmt: pct });
  const sFok = AH.slider(controls, { label: 'Fok aantrekken', min: 0, max: 100, value: 50, fmt: pct });
  const sLp = ZWAARD
    ? AH.slider(controls, { label: 'Zwaard', min: 0, max: 100, value: 0, fmt: (v) => (v < 5 ? 'helemaal neer' : v > 95 ? 'helemaal op' : v + '% op') })
    : AH.slider(controls, { label: 'Bemanning', min: -100, max: 100, value: 0, fmt: (v) => (Math.abs(v) < 8 ? 'midden' : v < 0 ? 'naar voren' : 'naar achteren') });
  const sMast = MAST ? AH.slider(controls, { label: 'Mast', min: 0, max: 100, value: 0, fmt: (v) => (v < 5 ? 'rechtop' : v > 95 ? 'ver naar achteren' : 'iets naar achteren') }) : null;
  const roer = AH.choice(controls, { label: 'Roer', value: 'vast', options: [{ value: 'vast', label: 'Vasthouden' }, { value: 'los', label: 'Loslaten' }] });
  const sKoers = AH.slider(controls, { label: 'Koers t.o.v. de wind', min: 35, max: 170, value: 50, fmt: (v) => Math.round(v) + '°' });
  const ro = AH.readouts(controls);
  const rGier = ro.add('Boot is');
  const rArm = ro.add('Arm (Zp – Lp)');
  const rRoer = ro.add('Roer nodig om rechtdoor te varen');
  const verdict = AH.verdict(controls);
  AH.button(controls, { label: 'Opnieuw', secondary: true, onClick: () => { roer.value = 'vast'; h = sKoers.value; update(); } });

  let h = sKoers.value;     // koers: hoek tussen boeg en wind, graden

  const L = (k) => (k < 28 ? 0 : k < 45 ? (k - 28) / 17 : Math.cos(((k - 45) / 135) * Math.PI / 2));
  const naam = (k) => (k < 30 ? 'in de wind' : k < 60 ? 'aan de wind' : k < 105 ? 'halve wind' : k < 150 ? 'ruime wind' : 'voor de wind');

  function lp() {
    if (ZWAARD) {
      const u = sLp.value / 100, az = 0.35 * (1 - 0.75 * u), yz = -0.1 + 0.2 * u;
      return { y: (az * yz) / (az + 0.25), yz, len: 0.17 * (1 - 0.6 * u) };
    }
    return { y: (B.kind === 'kielboot' ? -0.03 : -0.05) + (sLp.value / 100) * 0.07 };
  }

  function mast() {
    if (!sMast) return;
    const u = sMast.value / 100;
    Y_MAIN = Y_MAIN0 + 0.07 * u;     // top van het grootzeil gaat mee naar achteren
    Y_JIB = Y_JIB0 + 0.025 * u;      // fok: hals blijft staan, alleen de top schuift mee
  }

  function state(k) {
    const fm = B.mainArea * (sGroot.value / 100) * L(k);
    const fj = B.jibArea * (sFok.value / 100) * L(k);
    const f = fm + fj;  // (fm en fj ook teruggeven voor de tekening)
    const yZp = f > 1e-6 ? (fm * Y_MAIN + fj * Y_JIB) / f : (B.mainArea * Y_MAIN + B.jibArea * Y_JIB) / (B.mainArea + B.jibArea);
    const P = lp();
    const M = (f * (yZp - P.y)) / (B.mainArea + B.jibArea);   // > 0: oploeven
    return { f, fm, fj, yZp, P, M };
  }

  function draw() {
    const st = state(h);
    AH.attr(boat, { transform: `translate(${CX} ${CY}) rotate(${h.toFixed(2)})` });
    const toScr = (p) => V.add([CX, CY], V.rot([p[0] * S, p[1] * S], h));

    // Zeilen: hoe losser, hoe verder uit (max. tot ongeveer loodrecht op de wind)
    const maxUit = Math.min(85, h * 0.55);
    const gb = 8 + (1 - sGroot.value / 100) * (maxUit - 8);
    const gf = 10 + (1 - sFok.value / 100) * (maxUit - 10);
    const bl = 0.36 * S, jl = 0.3 * S;
    AH.attr(boom, { x1: 0, y1: Y_MAST * S, x2: Math.sin(gb * Math.PI / 180) * bl, y2: Y_MAST * S + Math.cos(gb * Math.PI / 180) * bl });
    AH.attr(jib, { x1: 0, y1: Y_TACK * S, x2: Math.sin(gf * Math.PI / 180) * jl, y2: Y_TACK * S + Math.cos(gf * Math.PI / 180) * jl });
    if (zwaardEl) AH.attr(zwaardEl, { y: (st.P.yz - st.P.len / 2) * S, height: st.P.len * S });

    // Roer: tegen het moment in als je het vasthoudt
    const delta = roer.value === 'vast' ? AH.clamp(st.M * 700, -35, 35) : 0;
    const rp = [0, 0.5 * S], rd = V.rot([0, 0.13 * S], -delta);
    AH.attr(rudder, { x1: rp[0], y1: rp[1], x2: rp[0] + rd[0], y2: rp[1] + rd[1] });

    // Krachten (alleen dwars op de boot, naar lij = stuurboord = +x), elk zeil in zijn eigen zeilpunt
    const K = 13, lm = Math.min(150, st.fm * K), lj = Math.min(150, st.fj * K), ll = Math.min(170, st.f * K);
    const ym = Y_MAIN * S, yj = Y_JIB * S, yl = st.P.y * S;
    fMain.set([0, ym], [lm, ym]);
    fJib.set([0, yj], [lj, yj]);
    fLat.set([0, yl], [-ll, yl]);
    pLp.set(toScr([0, st.P.y]));
    AH.attr(wlMain, { x1: -0.3 * S, y1: ym, x2: 0.8 * S, y2: ym });
    AH.attr(wlJib, { x1: -0.3 * S, y1: yj, x2: 0.8 * S, y2: yj });
    AH.attr(armMain, { x1: -0.05 * S, y1: ym, x2: -0.05 * S, y2: yl });
    AH.attr(armJib, { x1: -0.05 * S, y1: yj, x2: -0.05 * S, y2: yl });
    wlMain.style.display = armMain.style.display = lm > 3 ? '' : 'none';
    wlJib.style.display = armJib.style.display = lj > 3 ? '' : 'none';

    // Labels op het scherm
    const at = (p, dy) => { const q = toScr(p); return { x: q[0], y: q[1] + dy }; };
    AH.attr(mainT, at([lm / S + 0.04, Y_MAIN], 4)); mainT.style.display = lm > 8 ? '' : 'none';
    AH.attr(jibT, at([lj / S + 0.04, Y_JIB], 4)); jibT.style.display = lj > 8 ? '' : 'none';
    AH.attr(latT, at([-ll / S - 0.03, st.P.y], 4)); latT.style.display = ll > 8 ? '' : 'none';

    const m = st.M;
    const sterk = Math.abs(m) > 0.0025;
    if (sterk && st.f > 0.05) {
      const span = AH.clamp(Math.abs(m) * 9000, 25, 70);
      const a0 = h + 170, a1 = m > 0 ? a0 - span : a0 + span;     // oploeven = tegen de klok in
      draai.set([CX, CY], 0.62 * S, a0, a1);
      AH.attr(draaiT, { x: 18, y: H - 18, 'text-anchor': 'start' });
      draaiT.textContent = m > 0 ? '↺ boot wil oploeven' : '↻ boot wil afvallen';
      draaiT.style.display = '';
    } else { draai.set([CX, CY], 1, 0, 0); draaiT.style.display = 'none'; }

    koersT.textContent = `${Math.round(h)}° · ${naam(h)}`;
    sKoers.value = Math.round(h);

    rGier.set(st.f < 0.05 ? 'zeilen geven geen dwarskracht' : !sterk ? 'in balans' : m > 0 ? 'loefgierig' : 'lijgierig');
    rArm.set(Math.round(Math.abs(st.yZp - st.P.y) * B.length * 100) + ' cm');
    rRoer.set(roer.value === 'vast' ? (Math.abs(delta) < 1 ? 'bijna niets' : Math.round(Math.abs(delta)) + '°') : 'roer los');

    if (roer.value === 'los') {
      if (h <= 29 && m >= 0) verdict.set('De boot is de wind in gedraaid. De zeilen klapperen en geven geen kracht meer.', 'bad');
      else if (h >= 179 && m <= 0) verdict.set('De boot is afgevallen tot voor de wind.', 'bad');
      else if (!sterk) verdict.set('In balans: de boot vaart vanzelf rechtdoor.', 'good');
      else verdict.set(m > 0 ? 'Loefgierig: zonder roer draait de boot de wind in.' : 'Lijgierig: zonder roer valt de boot af.');
    } else {
      verdict.set(!sterk ? 'In balans: je hebt bijna geen roer nodig.' : m > 0
        ? 'Loefgierig: je houdt de boot op koers met roer, en elk roer remt.'
        : 'Lijgierig: je moet roer geven om niet af te vallen.', !sterk ? 'good' : '');
    }
  }

  const anim = AH.loop(root, (dt) => {
    if (roer.value !== 'los') return;
    const st = state(h);
    h = AH.clamp(h - st.M * 900 * dt * 1.4, 25, 180);
    draw();
  });

  function update() {
    mast();
    sKoers.disable(roer.value === 'los');
    draw();
  }
  [sGroot, sFok, sLp, sMast].filter(Boolean).forEach((c) => c.on(update));
  sKoers.on((v) => { h = v; update(); });
  roer.on(update);
  update();
  anim.start();
});
