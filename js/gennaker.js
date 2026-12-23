/*
 * Gennaker (of spinnaker) hijsen: wat doet de schijnbare wind? (Vinea theorie, toepassing thema 3)
 *
 * Ruime wind, de werkelijke wind blijft gelijk (geen vlagen). Je hijst het extra voorzeil, de boot
 * versnelt, de vaartwind groeit en de schijnbare wind draait naar voren en wordt sterker (meer druk).
 * Twee keuzes: de schoten aantrekken (koers houden) of afvallen (de hoek van de schijnbare wind
 * gelijk houden). Bootknop: Vago en Topaz met gennaker, Polyvalk met spinnaker aan een boom.
 *
 * Model: de snelheid zonder extra zeil komt uit AHM.equilibrium per koers. Het extra zeil maakt
 * de boot een vaste factor sneller (schatting per boot: lichte boten winnen veel, de zware Valk
 * weinig); de bootsnelheid volgt die doelsnelheid met een vertraging TAU. Geen golven, geen
 * planeerdrempel, geen helling.
 */
AH.viz('hijsen', ({ root, stage, controls, body }) => {
  const { C, V } = AH;
  const KN = AHM.KN, RAD = AH.RAD;
  const BOOT = AHM.BOATS[AH.boatKey] ? AH.boatKey : 'vago';
  const SPI = BOOT === 'polyvalk';
  const NAAM = SPI ? 'spinnaker' : 'gennaker';
  const INFO = {
    vago: { F: 1.35, tau: 2.5, len: 4.6, sprit: 0.9 },
    polyvalk: { F: 1.12, tau: 4.5, len: 6.65, sprit: 0 },
    topaz: { F: 1.25, tau: 3, len: 4.72, sprit: 0.8 },
  }[BOOT];
  const TWS = 10;            // kn, werkelijke wind, blijft gelijk
  const TWA0 = 110;          // koers voor het hijsen: ruime wind (dieper verandert de druk nauwelijks)
  const T = 18, DT = 0.05;   // s
  const T_HIJS = 2, T_VOL = 4.5; // het zeil gaat omhoog tussen deze tijden
  const TURN = 6;            // deg/s: zo snel stuurt de zeiler bij het afvallen
  const PX = 14;             // px per knoop voor de windpijlen
  const SPEED = 1.6;         // verhaalseconden per echte seconde

  if (root._genStop) root._genStop();
  body.classList.add('wide');
  root.classList.add('afk');

  /* ---------- Model ---------- */

  const veqRow = [];
  for (let twa = 90; twa <= 178; twa += 2) veqRow.push(AHM.equilibrium({ tws: TWS * KN, twa, boat: BOOT }).bs);
  const veq = (twa) => {
    const x = AH.clamp((twa - 90) / 2, 0, veqRow.length - 1.001), i = Math.floor(x);
    return AH.lerp(veqRow[i], veqRow[i + 1], x - i);
  };
  const smooth = (x) => { const k = AH.clamp(x, 0, 1); return k * k * (3 - 2 * k); };
  const hoist = (t) => smooth((t - T_HIJS) / (T_VOL - T_HIJS));
  const awaOf = (twa, bs) => AHM.apparent(TWS * KN, twa, bs);
  function twaFor(bs, awa) {
    let lo = 95, hi = 175;
    for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (awaOf(mid, bs).awa < awa) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  function simulate(mode) {
    const bs0 = veq(TWA0);
    const a0 = awaOf(TWA0, bs0);
    let bs = bs0, twa = TWA0;
    const out = [];
    for (let i = 0; i <= Math.round(T / DT); i++) {
      const t = i * DT;
      const aw = awaOf(twa, bs);
      const rec = { t, twa, bs, awa: aw.awa, aws: aw.aws, h: hoist(t), turn: 0 };
      out.push(rec);
      const target = veq(twa) * (1 + (INFO.F - 1) * hoist(t));
      bs += (target - bs) / INFO.tau * DT;
      if (mode === 'afvallen' && t > T_HIJS) {
        const want = twaFor(bs, a0.awa);
        const d = AH.clamp(want - twa, -TURN * DT, TURN * DT);
        twa += d;
        rec.turn = d / DT;
      }
    }
    const end = out[out.length - 1];
    const iRust = out.findIndex((r) => r.t > T_VOL && Math.abs(r.bs - end.bs) < 0.04 * end.bs);
    const phases = [[0, 0], [T_HIJS, 1], [T_VOL, 2], [out[Math.max(0, iRust)].t, 3]];
    return { out, bs0, awa0: a0.awa, aws0: a0.aws, phases };
  }

  const PHASES = {
    aantrekken: [
      { nr: 0, title: 'Ruime wind', sub: 'zonder ' + NAAM },
      { nr: 1, title: 'Hijsen', sub: 'meer zeil, de boot gaat versnellen' },
      { nr: 2, title: 'Boot versnelt', sub: 'schijnbare wind naar voren, meer druk' },
      { nr: 3, title: 'Nieuw evenwicht', sub: 'schoten verder aan dan eerst' },
    ],
    afvallen: [
      { nr: 0, title: 'Ruime wind', sub: 'zonder ' + NAAM },
      { nr: 1, title: 'Hijsen', sub: 'meer zeil, de boot gaat versnellen' },
      { nr: 2, title: 'Afvallen', sub: 'schijnbare wind blijft onder dezelfde hoek' },
      { nr: 3, title: 'Nieuw evenwicht', sub: 'lagere koers, schoten zoals eerst' },
    ],
  };

  /* ---------- Drawing ---------- */

  let W = 760, H = 470;
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: `${AHM.BOATS[BOOT].name} op ruime wind hijst de ${NAAM}. Met de werkelijke wind, de vaartwind en de schijnbare wind.` });
  const bg = AH.el('rect', { x: 0, y: 0, width: W, height: H, fill: C.water }, s);
  const flowG = AH.el('g', {}, s);
  let water = null;
  const SC = 210 / INFO.len;
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: SC, type: BOOT });
  // Het extra voorzeil, in het assenstelsel van de boot (meedraaiend).
  const genG = AH.el('g', {}, boat.inner);
  const pole = AH.el('line', { stroke: '#8a6a3a', 'stroke-width': 3, 'stroke-linecap': 'round' }, genG);
  const gen = AH.el('path', { fill: '#e8178a', 'fill-opacity': 0.18, stroke: '#b0126a', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, genG);
  const sheet = AH.el('line', { stroke: '#b0126a', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, genG);
  const steerArc = AH.arc(s, { color: C.accent, width: 3 });

  const triG = AH.el('g', {}, s);
  const refLine = AH.el('line', { stroke: C.schijn, 'stroke-width': 2, 'stroke-dasharray': '5 5', 'stroke-opacity': 0.8 }, triG);
  const refTxt = AH.text(triG, 0, 0, 'voor het hijsen', { cls: 'lbl small', fill: C.schijn });
  const aTrue = AH.arrow(triG, { color: C.werkelijk, width: 5, label: 'werkelijke wind' });
  const aBoat = AH.arrow(triG, { color: C.vaart, width: 5, label: 'vaartwind' });
  const aApp = AH.arrow(triG, { color: C.schijn, width: 5, label: 'schijnbare wind' });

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

  // Druk in de zeilen: schijnbare wind in het kwadraat, t.o.v. voor het hijsen.
  const drukG = AH.el('g', {}, s);
  AH.el('rect', { x: -10, y: -26, width: 210, height: 62, rx: 10, fill: '#fff', 'fill-opacity': 0.92 }, drukG);
  AH.text(drukG, 0, -12, 'druk van de schijnbare wind', { cls: 'lbl small', fill: C.schijn, anchor: 'start' });
  AH.el('rect', { x: 0, y: 2, width: 190, height: 14, rx: 7, fill: '#e6e9f0' }, drukG);
  const drukBar = AH.el('rect', { x: 0, y: 2, height: 14, rx: 7, fill: C.schijn }, drukG);
  AH.el('line', { x1: 95, x2: 95, y1: -2, y2: 20, stroke: C.fg, 'stroke-width': 1.5 }, drukG);
  const drukTxt = AH.text(drukG, 190, 28, '', { cls: 'lbl small', fill: C.fg, anchor: 'end' });

  /* ---------- Controls ---------- */

  // Eerst zelf stap voor stap; de hele film afspelen kan ook.
  const stapRow = AH.htmlEl('div', { class: 'staprow' }, controls);
  const st = AH.stappen(stapRow, { fasen: () => sim.phases, T, tijd: () => t, seek: (v) => seek(v), speel: () => setPlaying(true) });
  const playRow = AH.htmlEl('div', { class: 'playrow' }, controls);
  const playBtn = AH.button(playRow, { label: '▶ Speel af', onClick: () => toggle() });
  const time = AH.slider(playRow, { label: 'Tijd', min: 0, max: T, step: 0.05, value: 0, fmt: (v) => `${AH.fmt(v, 1)} s` });
  const keuze = AH.choice(controls, {
    label: 'Na het hijsen',
    value: 'aantrekken',
    options: [{ value: 'aantrekken', label: 'Schoten aantrekken' }, { value: 'afvallen', label: 'Afvallen' }],
  });
  const outR = AH.readouts(controls);
  const rBs = outR.add('Bootsnelheid', C.vaart);
  const rAws = outR.add('Schijnbare wind', C.schijn);
  const rAwa = outR.add('Hoek schijnbare wind', C.schijn);
  const rTwa = outR.add('Koers t.o.v. werkelijke wind', C.fg);
  const rBoom = outR.add('Giek uit', C.fg);
  const verdict = AH.verdict(controls);
  AH.legend(controls, [[C.werkelijk, 'werkelijke wind'], [C.vaart, 'vaartwind'], [C.schijn, 'schijnbare wind'], ['#e8178a', NAAM]]);

  let sim = null, t = 0, playing = false;
  const sample = (tt) => {
    const x = AH.clamp(tt / DT, 0, sim.out.length - 1.0001), i = Math.floor(x), f = x - i;
    const a = sim.out[i], b = sim.out[i + 1], o = {};
    for (const k of ['twa', 'bs', 'awa', 'aws', 'h', 'turn']) o[k] = AH.lerp(a[k], b[k], f);
    return o;
  };
  const phaseAt = (tt) => {
    let cur = 0;
    for (const [tp, nr] of sim.phases) if (tt >= tp - 1e-6) cur = nr;
    return PHASES[keuze.value][cur];
  };

  // Een zeil als gebogen lijn van a naar b, met de buik `bulge` (m) naar de kant `side`.
  function curve(a, b, bulge, side) {
    const d = V.sub(b, a), n = V.mul(V.norm(V.perp(d)), side), list = [];
    for (let i = 0; i <= 16; i++) { const k = i / 16; list.push(V.add(V.add(a, V.mul(d, k)), V.mul(n, 4 * k * (1 - k) * bulge))); }
    return list;
  }

  function draw() {
    const m = sample(t);
    const narrow = W < 600;
    const pos = narrow ? [W * 0.3, H * 0.6] : [W * 0.34, H * 0.6];

    // Zeilen: grootzeil en fok getrimd op de schijnbare wind van nu, of (afvallen) zoals eerst.
    const boom = AH.clamp(AHM.bestBoom(m.awa), 0, 80);
    const hBoat = (m.h > 0.01);
    boat.pose(pos, m.twa).set({ sail: boom, jib: Math.min(boom * 0.8, 60), bulge: 0.25, lee: 1 });

    // Het extra voorzeil (boot-assen in meters, y naar achteren, x naar stuurboord = lij).
    genG.style.display = hBoat ? '' : 'none';
    if (hBoat) {
      const S = (p) => V.mul(p, SC);
      const mast = [0, AH.BOAT.mastY];
      const bow = boat.bow;
      const gAng = AH.clamp(boom * 0.55 + 4, 8, 45) * RAD;   // schoothoek t.o.v. de middenlijn
      let tack, clew;
      if (SPI) {
        // Spinnakerboom aan de loefkant (bakboord), ongeveer haaks op de schijnbare wind.
        const b = AH.clamp(90 - m.awa, -85, -5);
        tack = V.add(mast, V.mul(V.dir(b), 2.3));
        clew = V.add(mast, [2.3 * Math.sin(gAng + 0.3), -0.4]);
        AH.attr(pole, { x1: S(mast)[0], y1: S(mast)[1], x2: S(tack)[0], y2: S(tack)[1] });
      } else {
        tack = [0, bow - INFO.sprit];
        const L = (mast[1] + 1.2 - tack[1]);
        clew = V.add(tack, [L * Math.sin(gAng), L * Math.cos(gAng)]);
        AH.attr(pole, { x1: 0, y1: S([0, bow])[1], x2: 0, y2: S(tack)[1] });
      }
      // Hijsen: het zeil komt uit de zak naar zijn volle vorm.
      const c2 = V.lerp(tack, clew, 0.35 + 0.65 * m.h);
      const pts = curve(tack, c2, (SPI ? 1.4 : 1.1) * m.h, SPI ? -1 : -1).map(S);
      AH.attr(gen, { d: AH.pathD(pts) + 'Z' });
      const sh = S(c2), aft = S([1.0, AH.BOAT.mastY + 1.6]);
      AH.attr(sheet, { x1: sh[0], y1: sh[1], x2: aft[0], y2: aft[1] });
    }

    // Sturen bij het afvallen.
    const turning = Math.abs(m.turn) > 0.2;
    steerArc.show(turning);
    if (turning) steerArc.set(pos, 70 + INFO.len * 4, m.twa - 2, m.twa + 28);

    // Windendriehoek bij de mast.
    const w = V.mul(V.dir(180), TWS);
    const v = V.mul(V.dir(m.twa), m.bs / KN);
    const app = V.sub(w, v);
    const mastP = V.add(pos, V.rot([0, AH.BOAT.mastY * SC], m.twa));
    const start = V.sub(mastP, V.mul(app, PX));
    const mid = V.add(start, V.mul(w, PX));
    const wd = narrow ? '' : ' wind';
    aTrue.set(start, mid).label(`werkelijke${wd} ${TWS} kn`);
    aBoat.set(mid, mastP).label(`vaartwind ${AH.fmt(m.bs / KN, 1)} kn`);
    aApp.set(start, mastP).label(`schijnbare${wd} ${AH.fmt(V.len(app), 1)} kn`);
    const k = V.cross(V.sub(mid, start), V.sub(mastP, start)) > 0 ? 1 : -1;
    aTrue.place(0.4, k);
    aBoat.place(0.5, k, 12);
    aApp.place(0.35, -k);
    // Waar de schijnbare wind vandaan kwam voor het hijsen (zelfde hoek met de boot), gestippeld.
    const showRef = Math.abs(m.awa - sim.awa0) > 1;
    refLine.style.display = refTxt.style.display = showRef ? '' : 'none';
    const r0 = V.add(mastP, V.mul(V.dir(m.twa - sim.awa0), sim.aws0 / KN * PX));
    AH.attr(refLine, { x1: mastP[0], y1: mastP[1], x2: r0[0], y2: r0[1] });
    const rt = V.add(mastP, V.mul(V.dir(m.twa - sim.awa0), sim.aws0 / KN * PX + 18));
    AH.attr(refTxt, { x: rt[0], y: rt[1] });

    // Vaste onderdelen.
    const wx = narrow ? W - 70 : W / 2 + 60, wy = narrow ? 112 : 22;
    AH.attr(windTxt, { x: wx, y: wy });
    windArrow.set([wx + 34, wy - 14], [wx + 34, wy + 16]);
    const ph = phaseAt(t);
    phaseNr.style.display = phaseNrT.style.display = ph.nr ? '' : 'none';
    phaseNrT.textContent = String(ph.nr);
    AH.attr(phaseT, { x: ph.nr ? 58 : 24 });
    phaseT.textContent = ph.title;
    phaseS.textContent = ph.sub;
    AH.attr(phaseBox, { width: Math.max((ph.nr ? 70 : 34) + ph.title.length * 10.5, ph.sub.length * (narrow ? 7.6 : 6.6) + 28), height: 66 });
    const druk = Math.pow(m.aws / sim.aws0, 2);
    AH.attr(drukG, { transform: `translate(${narrow ? 22 : W - 232} ${H - 46})` });
    AH.attr(drukBar, { width: AH.clamp(95 * druk, 0, 190) });
    drukTxt.textContent = Math.abs(druk - 1) < 0.01 ? 'zoals voor het hijsen' : `${druk > 1 ? '+' : '−'}${Math.round(Math.abs(druk - 1) * 100)}% t.o.v. voor het hijsen`;

    time.value = t;
    rBs.set(`${AH.fmt(m.bs / KN, 1)} kn`);
    rAws.set(`${AH.fmt(m.aws / KN, 1)} kn`);
    rAwa.set(`${Math.round(m.awa)}°`);
    rTwa.set(`${Math.round(m.twa)}°`);
    rBoom.set(`${Math.round(boom)}°`);
    verdict.set(story(ph, m), t > T - 0.1 ? 'good' : '');
  }

  // Hoeveel sterker de schijnbare wind is dan voor het hijsen, in woorden.
  const sterker = (m) => {
    const p = Math.round((m.aws / sim.aws0 - 1) * 100);
    return p >= 3 ? ` en is ${p}% sterker` : ' en is bijna even sterk: de boot gaat harder, maar je vaart ook meer met de wind mee';
  };

  function story(ph, m) {
    const d = Math.round(sim.awa0 - m.awa);
    const af = keuze.value === 'afvallen';
    switch (ph.nr) {
      case 0: return `Ruime wind, ${TWS} kn werkelijke wind, zonder ${NAAM}. Let op de hoek van de schijnbare wind.`;
      case 1: return `Je hijst de ${NAAM}. De werkelijke wind blijft gelijk; meer zeil betekent dat de boot gaat versnellen.`;
      case 2: return af
        ? 'De boot versnelt, dus de vaartwind groeit. Je valt af, zodat de schijnbare wind onder dezelfde hoek blijft binnenkomen: je schoten kunnen blijven staan.'
        : `De boot versnelt, de vaartwind groeit en de schijnbare wind draait naar voren (${d > 0 ? d + '° ' : ''}scherper). Zonder aantrekken gaan je zeilen klapperen: je trekt de schoten aan.`;
      default: return af
        ? `Je vaart ${Math.round(m.twa - TWA0)}° lager dan eerst, en sneller dan zonder ${NAAM}. Lager varen kost wel druk: de schijnbare wind wordt zwakker.`
        : `De schijnbare wind komt ${d}° voorlijker in${sterker(m)}. Je schoten staan verder aan dan voor het hijsen, en je blijft de ${NAAM}schoot trimmen.`;
    }
  }

  function rebuild() { sim = simulate(keuze.value); draw(); }
  function seek(tt) { st.los(); t = tt; if (playing) setPlaying(false); draw(); }
  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? '❚❚ Pauze' : '▶ Speel af';
    if (on) anim.start();
  }
  function toggle() { st.los(); if (!playing && t >= T - 0.01) t = 0; setPlaying(!playing); }
  time.on((v) => seek(v));
  keuze.on(() => { rebuild(); });

  const anim = AH.loop(root, (dt) => {
    if (!playing) { anim.stop(); return; }
    t = Math.min(T, t + dt * SPEED);
    if (st.klaar(t)) { t = st.eind; st.los(); setPlaying(false); }
    if (t >= T) setPlaying(false);
    if (water) water.update(dt, V.mul(V.dir(sample(t).twa), -sample(t).bs * SC * 0.6));
    draw();
  });
  anim.stop();

  function resize() {
    const narrow = stage.clientWidth > 0 && stage.clientWidth < 600;
    const nw = narrow ? 440 : 760, nh = narrow ? 560 : 470;
    if (nw === W && sim) return;
    W = nw; H = nh;
    stage.classList.toggle('narrow', narrow);
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.attr(bg, { width: W, height: H });
    flowG.textContent = '';
    water = AH.waterMarks(flowG, { box: [-20, -20, W + 40, H + 40], n: Math.round(W * H / 9000) });
    water.update(0, [0, 1]);
    rebuild();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();
  let io = null;
  // De film start niet vanzelf: de cursist zet zelf de stappen.
  root._genStop = () => { ro.disconnect(); if (io) io.disconnect(); playing = false; anim.stop(); };
});
