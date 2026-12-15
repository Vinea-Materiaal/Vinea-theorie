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
  const W = 760, MAPH = 230, SECY = 238, SECH = 70, CHY = 324, H = 560, T1 = 30;
  const LX = 470, LY = 150;                                   // your lake on the map
  const PXH = 20;                                             // px per hour the fronts move (≈ 40 km/u)

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Kaart met een lagedrukgebied en fronten die over jouw meer trekken, een doorsnede van de lucht, en daaronder de windrichting, de windkracht en de regen over 30 uur' });
  AH.el('rect', { x: 0, y: 0, width: W, height: MAPH, fill: '#e7efd9' }, s);
  const defs = AH.el('defs', {}, s);
  const pat = AH.el('pattern', { id: 'w42-regen', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(18)' }, defs);
  AH.el('rect', { width: 9, height: 9, fill: '#d3e3f1' }, pat);
  AH.el('line', { x1: 2, y1: 0, x2: 2, y2: 6, stroke: '#4f7fb0', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, pat);
  AH.el('path', { d: AHWE.smoothPath([[LX - 30, LY - 14], [LX + 10, LY - 22], [LX + 34, LY - 4], [LX + 12, LY + 16], [LX - 26, LY + 12]]), fill: C.water, stroke: '#7fb6d6' }, s);
  AH.el('circle', { cx: LX, cy: LY, r: 6, fill: C.accent, stroke: '#fff', 'stroke-width': 2 }, s);
  AH.text(s, LX + 10, LY + 30, 'jouw meer', { cls: 'lbl', fill: C.accent, anchor: 'start' });
  const rainMap = AH.el('g', {}, s);
  const fronts = AH.el('g', {}, s);
  const lowG = AH.el('g', {}, s);
  AH.el('circle', { r: 18, fill: '#fff', stroke: C.kracht, 'stroke-width': 3 }, lowG);
  AH.text(lowG, 0, 1, 'L', { cls: 'lbl big', fill: C.kracht });
  const clock = AH.text(s, W - 14, 22, '', { cls: 'lbl big', fill: C.fg, anchor: 'end' });
  AH.text(s, W - 14, MAPH - 10, 'schets', { cls: 'lbl small tag', fill: C.muted, anchor: 'end' });

  // Section through the air at the lake.
  const sec = AH.el('g', {}, s);
  AH.text(s, 14, SECY + 10, 'doorsnede van de lucht', { cls: 'lbl small', fill: C.muted, anchor: 'start' });

  // The three strips.
  const CH = { x: 64, w: W - 84 };
  const strips = [
    { y: CHY, h: 60, name: 'windrichting' },
    { y: CHY + 86, h: 60, name: 'wind (kn)' },
    { y: CHY + 172, h: 36, name: 'regen' },
  ];
  const tx = (t) => CH.x + t / T1 * CH.w;
  strips.forEach((st) => {
    AH.el('rect', { x: CH.x, y: st.y, width: CH.w, height: st.h, fill: '#fff', stroke: C.muted, 'stroke-opacity': 0.3, rx: 4 }, s);
    AH.text(s, CH.x, st.y - 8, st.name, { cls: 'lbl small', fill: C.muted, anchor: 'start' });
  });
  for (let t = 0; t <= T1; t += 6) AH.text(s, tx(t), H - 8, `${t} u`, { cls: 'lbl small', fill: C.muted });
  // Direction strip: Z (180) at the bottom to NW (315) at the top.
  const dirY = (d) => strips[0].y + strips[0].h - (d - 150) / (315 - 150) * strips[0].h;
  [['Z', 180], ['ZW', 225], ['W', 270], ['NW', 315]].forEach(([n, d]) => AH.text(s, CH.x - 8, dirY(d), n, { cls: 'lbl small', fill: C.muted, anchor: 'end' }));
  const knY = (k) => strips[1].y + strips[1].h - k / 30 * strips[1].h;
  [0, 10, 20, 30].forEach((k) => AH.text(s, CH.x - 8, knY(k), String(k), { cls: 'lbl small', fill: C.muted, anchor: 'end' }));
  const dirLine = AH.el('path', { fill: 'none', stroke: C.werkelijk, 'stroke-width': 2.5 }, s);
  const knLine = AH.el('path', { fill: 'none', stroke: C.werkelijk, 'stroke-width': 2.5 }, s);
  const gustLine = AH.el('path', { fill: 'none', stroke: C.kracht, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, s);
  const rainBars = AH.el('g', {}, s);
  const passG = AH.el('g', {}, s);
  const cursor = AH.el('line', { y1: CHY - 14, y2: H - 22, stroke: C.title, 'stroke-width': 2.5 }, s);

  /* ---------- Controls ---------- */
  const time = AH.slider(controls, { label: 'Tijd', min: 0, max: T1, step: 0.25, value: 4, fmt: (v) => `${Math.floor(v)} uur` });
  const playBtn = AH.button(controls, { label: '▶ Speel af', secondary: true });
  const occ = AH.toggle(controls, { label: 'Occlusie: het koufront haalt het warmtefront in', value: false });
  const out = AH.readouts(controls);
  const rWind = out.add('Wind', C.werkelijk);
  const rRain = out.add('Weer');
  const verdict = AH.verdict(controls);

  /* ---------- Fronts and weather ---------- */
  const xw = (t) => LX - 260 + PXH * t;                                   // warm front at the lake's latitude
  const gap = (t) => (occ.value ? Math.max(0, 200 - 16 * t) : 200);      // width of the warm sector (px)
  const xc = (t) => xw(t) - gap(t);
  const sm = (x) => { const c = AH.clamp(x, 0, 1); return c * c * (3 - 2 * c); };

  function weather(t) {
    const dW = LX - xw(t), dC = LX - xc(t);                                 // > 0: the front is still coming
    const occluded = gap(t) <= 0.5;
    if (dW > 0) {
      const near = sm(1 - dW / 300);
      return { sector: 'voor', dir: 180 - 28 * near, kn: 9 + 7 * near, gust: 0, rain: dW < 200 ? 0.25 + 0.45 * sm(1 - dW / 200) : 0, txt: dW < 200 ? 'regen, lang aanhoudend' : 'sluierbewolking' };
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
      const xx = low[0] + (x - low[0]) * Math.min(k, 1) + (k > 1 ? (k - 1) * 40 : 0) - 30 * Math.sin(Math.PI * Math.min(k, 1));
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
    const tW = 260 / PXH;
    const mark = (t, txt, color) => {
      AH.el('line', { x1: tx(t), x2: tx(t), y1: CHY - 4, y2: H - 22, stroke: color, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, passG);
      AH.text(passG, tx(t), CHY - 8, txt, { cls: 'lbl small', fill: color });
    };
    if (occ.value) mark(tW, 'occlusie', C.moment);
    else { mark(tW, 'warmtefront', C.kracht); mark((260 + 200) / PXH, 'koufront', C.drijf); }
  }

  function update() {
    const t = time.value;
    fronts.textContent = ''; rainMap.textContent = '';
    const low = [xw(t) - 170, 34];
    AH.attr(lowG, { transform: `translate(${low[0]} ${low[1]})` });
    const occluded = gap(t) <= 0.5;
    // Rain on the map: ahead of the warm front, and a band behind the cold front.
    const band = (x0, x1, op) => {
      AH.el('rect', { x: Math.min(x0, x1), y: 60, width: Math.abs(x1 - x0), height: MAPH - 60, rx: 40, fill: 'url(#w42-regen)', opacity: op }, rainMap);
      const mid = (x0 + x1) / 2;
      if (mid > 20 && mid < W - 20) AH.text(rainMap, mid, 80, 'regen', { cls: 'lbl small', fill: '#2f5f8f' });
    };
    band(xw(t), xw(t) + 180, 0.7);
    if (!occluded) band(xc(t) - 40, xc(t), 0.95);
    if (occluded) drawFront(frontPath(xw(t), low), 'occ');
    else { drawFront(frontPath(xw(t), low), 'warm'); drawFront(frontPath(xc(t), low), 'koud'); }

    // Section: cold air (blue) under warm air (orange); the warm front a shallow slope, the cold front steep.
    sec.textContent = '';
    AH.el('rect', { x: 0, y: SECY, width: W, height: SECH, fill: '#ffe2c4' }, sec);
    const top = SECY + 6, bot = SECY + SECH;
    const xW = xw(t), xC = occluded ? xW : xc(t);
    AH.el('path', { d: `M${xW} ${bot}L${xW + 240} ${top}L${W} ${top}L${W} ${bot}Z`, fill: '#c9e3f6' }, sec);
    AH.el('path', { d: `M${xC} ${bot}L${xC - 30} ${top}L0 ${top}L0 ${bot}Z`, fill: '#b5d4f0' }, sec);
    AH.text(sec, AH.clamp(xW + 160, 80, W - 60), bot - 14, 'koude lucht', { cls: 'lbl small', fill: C.drijf });
    if (!occluded) AH.text(sec, AH.clamp((xW + xC) / 2, 60, W - 60), top + 14, 'warme lucht', { cls: 'lbl small', fill: '#b4521a' });
    AH.el('line', { x1: LX, x2: LX, y1: top, y2: bot, stroke: C.accent, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, sec);

    AH.attr(cursor, { x1: tx(t), x2: tx(t) });
    const day = Math.floor((6 + t) / 24), hr = Math.floor((6 + t) % 24);
    AH.attr(clock, { text: `dag ${day + 1}, ${hr}:00` });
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
  drawCharts();
  update();
  AH.loop(root, (dt) => {
    if (!playing) return;
    time.value = Math.min(T1, time.value + dt * 2);
    if (time.value >= T1) { playing = false; playBtn.textContent = '▶ Speel af'; }
    update();
  });
});
