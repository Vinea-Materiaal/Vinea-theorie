/*
 * Vinea-theorie: kopie van Zeilnerd 2.2, zonder de keuze van het soort schip (feedback: het verschil
 * zit in beladen of onbeladen). Altijd een vrachtschip.
 *
 * 2.2 Luwte. Top view: the wind blows across a big ship, and on its lee side the wind is
 * weaker. Your boat sails alongside, halve wind. Its speed comes from the polar of the boat of
 * the site (AHW.SITE) in the wind that is left.
 *
 * The shadow is an estimate: right behind the ship 75% of the wind is gone, and it recovers
 * over about ten times the height of the ship above the water (a rule of thumb for wind
 * behind an obstacle). It tapers off at bow and stern over a few heights. To windward the
 * ship takes a little wind away close to its side.
 */
AH.viz('s2-2', ({ stage, controls }) => {
  const { C } = AH;
  // Twee indelingen: S = px per metre, X0 en Y0 = de wereld (m) linksboven; de lijkant van het schip is y = 0.
  const LAYOUTS = {
    breed: { W: 760, H: 380, S: 2.5, X0: -150, Y0: -45 },
    smal: { W: 400, H: 320, S: 2, X0: -100, Y0: -48 },
  };
  let { W, H, S, X0, Y0 } = LAYOUTS.breed, smal = false;
  const KN = AHM.KN;
  const toMap = (p) => [(p[0] - X0) * S, (p[1] - Y0) * S];
  const fromMap = (q) => [q[0] / S + X0, q[1] / S + Y0];

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Bovenaanzicht van een groot schip in de wind, met de luwte aan de lijkant en jouw boot' });
  let D = null;
  function teken() {
    s.textContent = '';
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.el('rect', { x: 0, y: 0, width: W, height: H, fill: C.water }, s);
    // The luwte as smooth gradients: the shadow falls off across the wind (vertical gradient)
    // and tapers at bow and stern (horizontal gradient in a mask). Lee and windward side each.
    const defs = AH.el('defs', {}, s);
    const grad = (id, vertical) => AH.el('linearGradient', { id, x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 }, defs);
    const shade = (id) => {
      const gv = grad(`s22-${id}-v`, true), gh = grad(`s22-${id}-h`, false);
      const mask = AH.el('mask', { id: `s22-${id}-m`, maskContentUnits: 'objectBoundingBox' }, defs);
      AH.el('rect', { x: 0, y: 0, width: 1, height: 1, fill: `url(#s22-${id}-h)` }, mask);
      const r = AH.el('rect', { fill: `url(#s22-${id}-v)`, mask: `url(#s22-${id}-m)` }, s);
      return { gv, gh, r };
    };
    const lee = shade('lee'), wwd = shade('wwd');
    // Fill a gradient with n stops: f(t) is the opacity at t (0..1) along it.
    const stops = (g, n, f) => {
      g.textContent = '';
      for (let i = 0; i <= n; i++) AH.el('stop', { offset: i / n, 'stop-color': '#1d2747', 'stop-opacity': f(i / n).toFixed(3) }, g);
    };
    const stopsW = (g, n, f) => {
      g.textContent = '';
      for (let i = 0; i <= n; i++) AH.el('stop', { offset: i / n, 'stop-color': '#fff', 'stop-opacity': f(i / n).toFixed(3) }, g);
    };
    // Windpijlen in een vast raster: in de luwte worden ze korter en lichter, zo zie je de luwte zelf.
    const arrowsG = AH.el('g', { fill: C.werkelijk, stroke: C.werkelijk }, s);
    AH.arrow(s, { color: C.werkelijk, width: 6, label: 'wind', side: -1 }).set([W - 30, 8], [W - 30, 58]);
    const shipG = AH.el('g', {}, s);
    const ship = AHS.top(shipG, { s: S });
    const lij = AH.text(s, 0, 0, 'lijkant: luwte', { cls: 'lbl', fill: C.fg });
    const loef = AH.text(s, 0, 0, 'loefkant', { cls: 'lbl', fill: C.fg });
    const meG = AH.el('g', {}, s);
    const me = AH.boatTop(meG, { s: S * 2.8, type: AH.boatKey, crew: 2 });   // groter dan op schaal
    const hit = AH.el('circle', { r: 30, fill: '#fff', opacity: 0.01 }, meG);
    AH.text(s, 10, H - 10, 'jouw boot groter getekend', { cls: 'lbl small', fill: C.fg, anchor: 'start' });
    const meLbl = AH.text(s, 0, 0, 'jij', { cls: 'lbl big', fill: C.title });
    const hint = AHS.dragHint(s, { text: 'sleep mij' });
    AH.drag(hit, s, sleep);
    return { lee, wwd, stops, stopsW, arrowsG, ship, lij, loef, me, hit, meLbl, hint };
  }

  /* ---------- Controls ---------- */
  const kind = { value: 'vracht' };
  const load = AH.choice(controls, { label: 'Lading', value: 0, options: [{ value: 1, label: 'beladen' }, { value: 0, label: 'onbeladen' }] });
  const windC = AH.choice(controls, { label: 'Wind', value: 'matig', options: Object.entries(AHZ.WINDS).map(([k, w]) => ({ value: k, label: `${w.name} ${w.tws10} kn` })) });
  const out = AH.readouts(controls);
  const rH = out.add('Schip boven water');
  const rWind = out.add('Jouw wind', C.werkelijk);
  const rV = out.add('Jouw snelheid', C.vaart);
  const verdict = AH.verdict(controls);
  // Speed along the ship, at the distance of your boat.
  const cs = AH.svg(controls, { viewBox: [0, 0, 300, 152], label: 'Jouw snelheid langs het schip' });
  const ch = AH.chart(cs, { x: 40, y: 26, w: 246, h: 90, xr: [-150, 150], yr: [0, 100], xticks: [-100, 0, 100], yticks: [0, 50, 100], xlabel: 'plek langs het schip (m)', ylabel: 'jouw snelheid (% van vrije wind)' });
  const line = ch.line(C.vaart);
  const dot = ch.dot(C.title, 5);

  let me_ = [10, 25];                               // your boat: along the ship, metres to lee

  const sleep = (q) => {
    const p = fromMap(q);
    D.hint.done();
    me_ = [AH.clamp(p[0], X0 + 10, X0 + W / S - 10), AH.clamp(p[1], Y0 + 6, Y0 + H / S - 6)];
    // Not on the ship: push the boat off the hull to the nearest side (3 m clear).
    const B = sh.B;
    if (Math.abs(me_[0]) < sh.L / 2 + 3 && me_[1] > -B - 3 && me_[1] < 3) me_[1] = me_[1] < -B / 2 ? -B - 3 : 3;
    update();
 };

  let sh = null;
  // Part of the wind taken away at p (world m; y = 0 is the ship's lee side, ship along x).
  function deficit(p) {
    const L = sh.L, h = sh.top, half = L / 2;
    const sm = (t) => { const c = AH.clamp(t, 0, 1); return c * c * (3 - 2 * c); };
    const ends = sm((p[0] + half + 2 * h) / (3 * h)) * sm((half + 2 * h - p[0]) / (3 * h));
    if (p[1] >= 0) return 0.75 * Math.exp(-p[1] / (10 * h)) * ends;
    const up = -p[1] - sh.B;                        // metres to windward of the ship
    return up >= 0 ? 0.2 * Math.exp(-up / h) * ends : 0;
  }

  function update() {
    const { lee, wwd, stops, stopsW, ship, lij, loef, me, hit, meLbl, hint } = D;
    sh = AHS.ship(kind.value, load.value);
    ship.set({ kind: kind.value, load: load.value });
    ship.pose(toMap([0, -sh.B / 2]), 90);
    // Luwte: the same numbers as deficit(), drawn as gradients.
    const h = sh.top, half = sh.L / 2, x0 = -half - 2 * h, x1 = half + 2 * h;
    const sm = (t) => { const c = AH.clamp(t, 0, 1); return c * c * (3 - 2 * c); };
    const ends = (t) => { const x = x0 + t * (x1 - x0); return sm((x + half + 2 * h) / (3 * h)) * sm((half + 2 * h - x) / (3 * h)); };
    const yEnd = Y0 + H / S;
    const a = toMap([x0, 0]), b = toMap([x1, yEnd]);
    AH.attr(lee.r, { x: a[0], y: a[1], width: b[0] - a[0], height: b[1] - a[1] });
    stops(lee.gv, 24, (t) => 0.6 * 0.75 * Math.exp(-t * yEnd / (10 * h)));
    stopsW(lee.gh, 24, ends);
    const up = 4 * h, c = toMap([x0, -sh.B - up]), d = toMap([x1, -sh.B]);
    AH.attr(wwd.r, { x: c[0], y: c[1], width: d[0] - c[0], height: d[1] - c[1] });
    stops(wwd.gv, 12, (t) => 0.6 * 0.2 * Math.exp(-(1 - t) * up / h));
    stopsW(wwd.gh, 24, ends);
    // Het label wijkt voor jouw boot uit naar de andere kant van het schip.
    const kant = me_[0] < 0 && me_[1] > 0 && me_[1] < 40 ? 1 : -1;
    AH.attr(lij, { x: toMap([kant * (sh.L / 2 - (smal ? 29 : 20)), 0])[0], y: toMap([0, 0])[1] + 18 });
    AH.attr(loef, { x: toMap([0, 0])[0], y: toMap([0, -sh.B])[1] - 12 });

    // Your boat: halve wind, wind from the top (over its port side), sailing to the right.
    const w = AHW.tws(windC.value);
    const free = AHW.SITE.polar(w).at(90);
    const f = deficit(me_);
    const v = AHW.SITE.polar(w * (1 - f)).at(90);
    AHW.poseBoat(me, toMap(me_), 90, 0, { w: w * (1 - f) });
    AH.attr(hit, { cx: toMap(me_)[0], cy: toMap(me_)[1] });   // the handle sits on your boat
    // 'jij' staat boven je boot; vlak onder het schip of de rand is daar geen plek, dan ernaast.
    const [mx, my] = toMap(me_), krap = my < 48 || (me_[1] > 0 && Math.abs(me_[0]) < half + 8 && my - 34 < toMap([0, 0])[1] + 12);
    const links = me_[0] < 0 ? mx > 60 : mx > W - 60;
    AH.attr(meLbl, krap ? { x: mx + (links ? -28 : 28), y: my, 'text-anchor': links ? 'end' : 'start' } : { x: mx, y: my - 34, 'text-anchor': 'middle' });
    hint.at(toMap(me_)[0], toMap(me_)[1] + 38);
    drawArrows();
    rH.set(`${AH.fmt(sh.top, 1)} m`);
    rWind.set(`${Math.round((1 - f) * 100)}%`);
    rV.set(`${AH.fmt(v / KN, 1)} kn (vrij ${AH.fmt(free / KN, 1)} kn)`);
    const pts = [];
    for (let x = -150; x <= 150; x += 3) pts.push([x, AHW.SITE.polar(w * (1 - deficit([x, me_[1]]))).at(90) / free * 100]);
    line.set(pts);
    dot.set(AH.clamp(me_[0], -150, 150), v / free * 100);
    if (v < 0.55 * free) verdict.set('Je zit diep in de luwte: je vaart bijna niet meer. Precies hier trekt de zuiging.', 'bad');
    else if (v < 0.9 * free) verdict.set('Je zit in de luwte: minder wind, dus je gaat langzamer en kunt slecht wegsturen.', 'bad');
    else verdict.set(me_[1] < 0 ? 'Aan de loefkant houd je je wind. Wel: niet te dichtbij, door de zuiging.' : 'Vrije wind. Hoe hoger het schip boven het water uitsteekt, hoe verder de luwte reikt.', 'good');
  }

  function drawArrows() {
    const { arrowsG } = D;
    arrowsG.textContent = '';
    const shipA = toMap([-sh.L / 2 - 4, -sh.B - 4]), shipB = toMap([sh.L / 2 + 4, 4]);
    const meP = toMap(me_);
    for (let y = 26; y < H - 10; y += 46) {
      for (let x = 26 + (Math.round(y / 46) % 2) * 26; x < W - 10; x += 52) {
        if (x > shipA[0] && x < shipB[0] && y > shipA[1] - 22 && y < shipB[1] + 34) continue;   // niet over het schip
        if (x > W - (smal ? 96 : 110) && y < (smal ? 80 : 150)) continue;                                         // niet over de windpijl
        if (x < 210 && y > H - 36) continue;                                         // niet over de tekst onderin
        if (Math.hypot(x - meP[0], y - meP[1]) < 40) continue;                       // niet over jouw boot
        const f = 1 - deficit(fromMap([x, y]));
        const len = 6 + 20 * f;
        AH.el('path', { d: `M${x} ${y - len / 2}V${y + len / 2 - 5}M${x - 4} ${y + len / 2 - 6}L${x} ${y + len / 2}L${x + 4} ${y + len / 2 - 6}Z`, 'stroke-width': 2, 'stroke-linejoin': 'round', opacity: (0.3 + 0.6 * f).toFixed(2) }, arrowsG);
      }
    }
  }
  [load, windC].forEach((c) => c.on(update));
  AHS.narrow(stage, (n) => {
    smal = n;
    ({ W, H, S, X0, Y0 } = LAYOUTS[n ? 'smal' : 'breed']);
    me_ = [AH.clamp(me_[0], X0 + 10, X0 + W / S - 10), AH.clamp(me_[1], Y0 + 6, Y0 + H / S - 6)];
    D = teken();
    update();
  });
});
