/*
 * 4.2 Fronten. A low with a warm front and a cold front moves east over your lake in 30
 * hours. Above: the map. In the middle, small: a section through the air at the latitude of
 * the lake. Below: what you notice on the water, as three strips over the whole period —
 * wind direction, wind speed and rain — with a cursor at the chosen time. "Occlusie": the
 * cold front catches up with the warm front before it reaches you.
 *
 * A sketch of an ordinary front (KNMI, CWO presentation): the wind backs (krimpt) before the
 * warm front and veers (ruimt) after it; long rain ahead of it, drizzle in the warm sector;
 * at the cold front a sudden veer with heavy showers and gusts.
 */
AH.viz('w4-2', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const T1 = 30;
  // Breed, en smal voor een telefoon. K = schaal van de kaart (1 = 20 px per uur, ongeveer 40 km/u).
  const LAYOUTS = {
    breed: { W: 760, H: 578, MAPH: 230, LX: 470, LY: 150, K: 1, SECY: 256, SECH: 70, CHX: 64, rij: [[342, 60], [428, 60], [514, 36]], kn: [0, 10, 20, 30] },
    smal: { W: 400, H: 446, MAPH: 165, LX: 250, LY: 104, K: 0.55, SECY: 188, SECH: 50, CHX: 38, rij: [[262, 56], [340, 38], [400, 24]], kn: [0, 15, 30] },
  };
  const s = AH.svg(stage, { viewBox: [0, 0, 760, 578], label: 'Kaart met een lagedrukgebied en fronten die over jouw meer trekken, een doorsnede van de lucht, en daaronder de windrichting, de windkracht en de regen over 30 uur' });
  let smal, W, H, MAPH, LX, LY, K, SECY, SECH, CH, strips, PXH;
  let rainMap, fronts, lowG, clock, sec, dirLine, knLine, gustLine, rainBars, passG, cursor;
  const tx = (t) => CH.x + t / T1 * CH.w;
  const dirY = (d) => strips[0].y + strips[0].h - (d - 150) / (315 - 150) * strips[0].h;      // Z onderin, NW bovenin
  const knY = (k) => strips[1].y + strips[1].h - k / 30 * strips[1].h;

  function maak(n) {
    smal = n;
    const L = LAYOUTS[n ? 'smal' : 'breed'];
    ({ W, H, MAPH, LX, LY, K, SECY, SECH } = L);
    PXH = 20 * K;
    CH = { x: L.CHX, w: W - L.CHX - (n ? 10 : 20) };
    strips = ['windrichting', 'wind (kn)', 'regen'].map((name, i) => ({ y: L.rij[i][0], h: L.rij[i][1], name }));
    s.textContent = '';
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.el('rect', { x: 0, y: 0, width: W, height: MAPH, fill: '#e7efd9' }, s);
    const defs = AH.el('defs', {}, s);
    const pat = AH.el('pattern', { id: 'w42-regen', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(18)' }, defs);
    AH.el('rect', { width: 9, height: 9, fill: '#d3e3f1' }, pat);
    AH.el('line', { x1: 2, y1: 0, x2: 2, y2: 6, stroke: '#4f7fb0', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, pat);
    AH.el('path', { d: AHWE.smoothPath([[LX - 30, LY - 14], [LX + 10, LY - 22], [LX + 34, LY - 4], [LX + 12, LY + 16], [LX - 26, LY + 12]]), fill: C.water, stroke: '#7fb6d6' }, s);
    AH.el('circle', { cx: LX, cy: LY, r: 6, fill: C.accent, stroke: '#fff', 'stroke-width': 2 }, s);
    rainMap = AH.el('g', {}, s);
    const clip = AH.el('clipPath', { id: 'w42-kaart' }, defs);
    AH.el('rect', { width: W, height: MAPH }, clip);
    fronts = AH.el('g', { 'clip-path': 'url(#w42-kaart)' }, s);
    AH.text(s, LX + 10, LY + 32, 'jouw meer', { cls: 'lbl', fill: C.accent, anchor: 'start' });
    lowG = AH.el('g', {}, s);
    AH.el('circle', { r: n ? 14 : 18, fill: '#fff', stroke: C.kracht, 'stroke-width': 3 }, lowG);
    AH.text(lowG, 0, 1, 'L', { cls: 'lbl big', fill: C.kracht });
    clock = AH.text(s, W - 10, n ? 18 : 22, '', { cls: n ? 'lbl' : 'lbl big', fill: C.fg, anchor: 'end' });
    if (!n) AH.text(s, W - 14, MAPH - 10, 'schets', { cls: 'lbl small tag', fill: C.muted, anchor: 'end' });

    // Section through the air at the lake.
    AH.text(s, n ? 4 : 14, SECY - (n ? 10 : 12), 'doorsnede van de lucht', { cls: 'lbl small', fill: C.muted, anchor: 'start' });
    sec = AH.el('g', {}, s);

    // The three strips.
    strips.forEach((st) => {
      AH.el('rect', { x: CH.x, y: st.y, width: CH.w, height: st.h, fill: '#fff', stroke: C.muted, 'stroke-opacity': 0.3, rx: 4 }, s);
    });
    for (let t = 0; t <= T1; t += 6) AH.text(s, t === T1 ? W - 4 : tx(t), H - 8, `${t} u`, { cls: 'lbl small', fill: C.muted, anchor: t === T1 ? 'end' : 'middle' });
    [['Z', 180], ['ZW', 225], ['W', 270], ['NW', 315]].forEach(([naam, d]) => AH.text(s, CH.x - 7, dirY(d), naam, { cls: 'lbl small', fill: C.muted, anchor: 'end' }));
    L.kn.forEach((k) => AH.text(s, CH.x - 7, knY(k), String(k), { cls: 'lbl small', fill: C.muted, anchor: 'end' }));
    rainBars = AH.el('g', {}, s);
    dirLine = AH.el('path', { fill: 'none', stroke: C.werkelijk, 'stroke-width': 2.5 }, s);
    knLine = AH.el('path', { fill: 'none', stroke: C.werkelijk, 'stroke-width': 2.5 }, s);
    gustLine = AH.el('path', { fill: 'none', stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, s);
    passG = AH.el('g', {}, s);
    cursor = AH.el('line', { y1: strips[0].y, y2: H - 20, stroke: C.title, 'stroke-width': 2.5 }, s);
    // De namen van de stroken als laatste: geen lijn loopt eroverheen.
    strips.forEach((st) => AH.text(s, CH.x, st.y - (n ? 9 : 10), st.name, { cls: 'lbl small', fill: C.muted, anchor: 'start' }));
  }

  /* ---------- Controls ---------- */
  const time = AH.slider(controls, { label: 'Tijd', min: 0, max: T1, step: 0.25, value: 4, fmt: (v) => `${Math.floor(v)} uur` });
  const playBtn = AH.button(controls, { label: '▶ Speel af', secondary: true });
  const occ = AH.toggle(controls, { label: 'Occlusie: het koufront haalt het warmtefront in', value: false });
  const out = AH.readouts(controls);
  const rWind = out.add('Wind', C.werkelijk);
  const rRain = out.add('Weer');
  const verdict = AH.verdict(controls);

  /* ---------- Fronts and weather ---------- */
  const xw = (t) => LX - 260 * K + PXH * t;                                   // warm front at the lake's latitude
  const gap = (t) => (occ.value ? Math.max(0, 200 - 16 * t) : 200) * K;      // width of the warm sector (px)
  const xc = (t) => xw(t) - gap(t);
  const sm = (x) => { const c = AH.clamp(x, 0, 1); return c * c * (3 - 2 * c); };

  function weather(t) {
    const dW = LX - xw(t), dC = LX - xc(t);                                 // > 0: the front is still coming
    const occluded = gap(t) <= 0.5;
    if (dW > 0) {
      const near = sm(1 - dW / K / 300);
      return { sector: 'voor', dir: 180 - 28 * near, kn: 9 + 7 * near, gust: 0, rain: dW < 200 * K ? 0.25 + 0.45 * sm(1 - dW / K / 200) : 0, txt: dW < 200 * K ? 'regen, lang aanhoudend' : 'sluierbewolking' };
    }
    if (dC > 0 && !occluded) return { sector: 'warm', dir: 225, kn: 15, gust: 0, rain: 0.15, txt: 'bewolkt, motregen' };
    const tau = -dC / PXH;                                                  // hours since the (cold or occluded) front passed
    const burst = Math.exp(-tau / 1.2);
    return { sector: occluded ? 'occlusie' : 'koud', dir: occluded ? 270 : 295, kn: (occluded ? 15 : 16) + 6 * burst, gust: 12 * burst, rain: tau < 1.5 ? (occluded ? 0.7 : 1) : 0.3 * (Math.sin(tau * 2.2) > 0.4 ? 1 : 0), txt: tau < 1.5 ? 'zware buien, windstoten' : 'opklaringen en buien' };
  }

  // A front as a curve from the low down to below the map; symbols on the side it moves to.
  function frontPath(x, low) {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const u = i / 30;
      const y = low[1] + u * (MAPH + 30 - low[1]);
      const k = (y - low[1]) / (LY - low[1]);
      // Through the low, through (x, LY), bending east further south.
      const xx = low[0] + (x - low[0]) * Math.min(k, 1) + (k > 1 ? (k - 1) * 40 * K : 0) - 30 * K * Math.sin(Math.PI * Math.min(k, 1));
      pts.push([xx, y]);
    }
    return pts;
  }
  function drawFront(pts, kind) {
    const color = { warm: C.kracht, koud: C.drijf, occ: C.moment }[kind];
    AH.el('path', { d: AH.pathD(pts), fill: 'none', stroke: color, 'stroke-width': 3.5 }, fronts);
    let acc = 0, n = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = V.len(V.sub(b, a));
      acc += d;
      if (acc < 34) continue;
      acc = 0;
      const u = V.norm(V.sub(b, a)), nrm = [-u[1], u[0]];
      const side = nrm[0] >= 0 ? nrm : V.mul(nrm, -1);                 // the symbols point east
      const tri = (kind === 'koud') || (kind === 'occ' && n % 2 === 0);
      if (tri) AH.el('path', { d: AH.pathD([V.sub(b, V.mul(u, 7)), V.add(b, V.mul(u, 7)), V.add(b, V.mul(side, 11))], true), fill: color }, fronts);
      else {
        const p0 = V.sub(b, V.mul(u, 7)), p1 = V.add(b, V.mul(u, 7));
        const sweep = V.cross(u, side) > 0 ? 0 : 1;
        AH.el('path', { d: `M${p0[0]} ${p0[1]}A7 7 0 0 ${sweep} ${p1[0]} ${p1[1]}Z`, fill: color }, fronts);
      }
      n++;
    }
  }

  function drawCharts() {
    const pts = [], kn = [], gu = [];
    rainBars.textContent = '';
    for (let t = 0; t <= T1; t += 0.25) {
      const w = weather(t);
      pts.push([tx(t), dirY(w.dir)]);
      kn.push([tx(t), knY(w.kn)]);
      gu.push([tx(t), knY(Math.min(30, w.kn + w.gust))]);
      if (w.rain > 0) AH.el('rect', { x: tx(t), y: strips[2].y + strips[2].h * (1 - w.rain), width: CH.w / T1 / 4 + 0.5, height: strips[2].h * w.rain, fill: w.rain > 0.8 ? '#4d5a72' : '#7b8aa3' }, rainBars);
    }
    AH.attr(dirLine, { d: AH.pathD(pts) });
    AH.attr(knLine, { d: AH.pathD(kn) });
    AH.attr(gustLine, { d: AH.pathD(gu) });
    // When the fronts pass the lake.
    passG.textContent = '';
    const tW = 13;
    const mark = (t, txt, color) => {
      AH.el('line', { x1: tx(t), x2: tx(t), y1: strips[0].y, y2: H - 20, stroke: color, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, passG);
      AH.text(passG, tx(t), strips[0].y - (smal ? 9 : 10), txt, { cls: 'lbl small', fill: color });
    };
    if (occ.value) mark(tW, 'occlusie', C.moment);
    else { mark(tW, 'warmtefront', C.kracht); mark(23, 'koufront', C.drijf); }
  }

  function update() {
    const t = time.value;
    fronts.textContent = ''; rainMap.textContent = '';
    const low = [xw(t) - 170 * K, smal ? 26 : 34];
    AH.attr(lowG, { transform: `translate(${low[0]} ${low[1]})` });
    const occluded = gap(t) <= 0.5;
    // Rain on the map: ahead of the warm front, and a band behind the cold front.
    const band = (x0, x1, op) => {
      AH.el('rect', { x: Math.min(x0, x1), y: 60 * (smal ? 0.7 : 1), width: Math.abs(x1 - x0), height: MAPH - 60 * (smal ? 0.7 : 1), rx: Math.min(40, Math.abs(x1 - x0) / 2), fill: 'url(#w42-regen)', opacity: op }, rainMap);
      const mid = (x0 + x1) / 2;
      if (Math.abs(x1 - x0) > 60 && mid > 24 && mid < W - 24) AH.text(rainMap, mid, smal ? 62 : 80, 'regen', { cls: 'lbl small', fill: '#2f5f8f' });
    };
    band(xw(t), xw(t) + 180 * K, 0.7);
    if (!occluded) band(xc(t) - 40 * K, xc(t), 0.95);
    if (occluded) drawFront(frontPath(xw(t), low), 'occ');
    else { drawFront(frontPath(xw(t), low), 'warm'); drawFront(frontPath(xc(t), low), 'koud'); }

    // Section: cold air (blue) under warm air (orange); the warm front a shallow slope, the cold front steep.
    sec.textContent = '';
    AH.el('rect', { x: 0, y: SECY, width: W, height: SECH, fill: '#ffe2c4' }, sec);
    const top = SECY + 6, bot = SECY + SECH;
    const xW = xw(t), xC = occluded ? xW : xc(t);
    AH.el('path', { d: `M${xW} ${bot}L${xW + 240 * K} ${top}L${W} ${top}L${W} ${bot}Z`, fill: '#c9e3f6' }, sec);
    AH.el('path', { d: `M${xC} ${bot}L${xC - 30 * K} ${top}L0 ${top}L0 ${bot}Z`, fill: '#b5d4f0' }, sec);
    AH.el('line', { x1: LX, x2: LX, y1: top, y2: bot, stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, sec);
    // 'koude lucht' in de wig voor het warmtefront; is die van beeld, dan in de koude lucht achter het koufront.
    const wig = xW + 160 * K + (smal ? 20 : 0), y0 = bot - (smal ? 11 : 14);
    if (wig < W - 30) AH.text(sec, AH.clamp(wig, 50, W - 50), y0, 'koude lucht', { cls: 'lbl small', fill: C.drijf });
    else AH.text(sec, xC / 2 - 20, y0, 'koude lucht', { cls: 'lbl small', fill: C.drijf });
    if (!occluded) AH.text(sec, AH.clamp((xW + xC) / 2, 50, W - 50), top + (smal ? 9 : 14), 'warme lucht', { cls: 'lbl small', fill: '#b4521a' });

    AH.attr(cursor, { x1: tx(t), x2: tx(t) });
    const day = Math.floor((6 + t) / 24), hr = Math.floor((6 + t) % 24);
    const links = low[0] > W * 0.6;                                      // de L staat rechts: klok naar links
    AH.attr(clock, { text: `dag ${day + 1}, ${hr}:00`, x: links ? 10 : W - 10, 'text-anchor': links ? 'start' : 'end' });
    const w = weather(t);
    rWind.set(`${Math.round(w.kn)} kn uit ${AHWE.dirName(w.dir)}${w.gust > 3 ? `, stoten ${Math.round(w.kn + w.gust)}` : ''}`);
    rRain.set(w.txt);
    const V_ = {
      voor: ['Het warmtefront komt eraan. De wind krimpt (draait tegen de klok in) en neemt toe. De regen begint ver voor het front.', ''],
      warm: ['In de warme sector: de wind is na het warmtefront geruimd naar zuidwest. Bewolkt, motregen.', ''],
      koud: ['Het koufront is voorbij: de wind ruimt plotseling naar noordwest. Korte zware buien en windstoten, daarna opklaringen.', 'bad'],
      occlusie: ['Het occlusiefront: eerst lange regen zoals bij een warmtefront, daarna buien. De wind ruimt.', ''],
    }[w.sector];
    if (w.sector === 'koud' && w.gust < 3) V_[1] = '';
    verdict.set(V_[0], V_[1]);
  }

  let playing = false;
  playBtn.addEventListener('click', () => {
    playing = !playing;
    if (playing && time.value >= T1) time.value = 0;
    playBtn.textContent = playing ? '❚❚ Pauze' : '▶ Speel af';
  });
  time.on(update);
  occ.on(() => { drawCharts(); update(); });
  AHWE.indeling(stage, (n) => { maak(n); drawCharts(); update(); });
  AH.loop(root, (dt) => {
    if (!playing) return;
    time.value = Math.min(T1, time.value + dt * 2);
    if (time.value >= T1) { playing = false; playBtn.textContent = '▶ Speel af'; }
    update();
  });
});
