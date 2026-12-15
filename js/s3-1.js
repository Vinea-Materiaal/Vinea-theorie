/*
 * Vinea-theorie: kopie van Zeilnerd 3.1, zonder de duwbak met twee bakken (feedback). Altijd een
 * vrachtschip van 110 m.
 *
 * 3.1 Bochten en uitzwaaien. Top view of a bend in a canal. The big ship follows the middle
 * of the canal with its pivot point (a third of its length from the bow); the rest of the ship
 * swings around that point, so the stern sweeps out of the bend. In the bend the ship also
 * turns a few degrees further than its track (drift angle about 12° × L / R, an estimate); this
 * builds up over half a ship length after the start of the bend and fades again after it. An
 * empty ship in a hard wind also crabs: it points its bow a little into the wind (drift), the
 * most with the wind straight from the side, not at all with the wind from ahead. The wind
 * blows from the top of the picture. When the swept band reaches the bank, the ship touches it. The faint outlines show the
 * whole area the ship sweeps; the band around them is drawn from the outermost corners. Drag
 * your boat: is it in the way? A run takes about four seconds.
 * The drift angle is an estimate from the wind on the hull and the draught.
 *
 * Vinea-theorie (feedback Tobias): beladen en onbeladen verschillen ook zonder wind. Een onbeladen
 * schip steekt weinig diep en heeft onder water weinig om tegen te leunen: het glijdt in de bocht
 * meer zijwaarts weg, dus de extra draai in de bocht is groter (factor (Tvol/T)^0,55, ongeveer 2).
 * Een beladen schip reageert trager op het roer: de draai bouwt zich langzamer op. Het schip is nu
 * een herkenbaar vrachtschip van boven (AHS.top), de bocht staat groter in beeld en jouw boot is
 * groter getekend dan op schaal.
 */
AH.viz('s3-1', ({ root, stage, controls }) => {
  const { C, V } = AH;
  let W = 760;                                      // 420 on a phone
  const H = 440, PAD = 14, RUN = 4;                 // RUN: seconds for one run
  const CANAL = 75;                                 // width of the canal (m)

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Bovenaanzicht van een bocht met een schip dat het achterschip naar buiten zwaait' });
  AH.el('rect', { x: 0, y: 0, width: 760, height: H, fill: '#b9c99a' }, s);
  const canal = AH.el('path', { fill: 'none', stroke: C.water, 'stroke-linejoin': 'round' }, s);
  const mid = AH.el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '8 8', opacity: 0.8 }, s);
  const sweep = AH.el('g', {}, s);
  const band = AH.el('path', { fill: C.kracht, 'fill-opacity': 0.14, stroke: C.kracht, 'stroke-width': 2, 'stroke-linejoin': 'round' }, s);
  const shipG = AH.el('g', {}, s);
  const pivot = AH.point(s, { label: 'draaipunt', color: C.accent, r: 4 }).labelPos(8, -8, 'start');
  const windA = AH.arrow(s, { color: C.werkelijk, width: 5, label: 'wind', side: 1 });
  const meG = AH.el('g', {}, s);
  const me = AH.boatTop(meG, { s: 6, type: AH.boatKey, crew: 2 });   // groter dan op schaal
  me.set({ sail: 0, jib: 0, bulge: 0.02 });
  const hit = AH.el('circle', { r: 18, fill: '#fff', opacity: 0.01 }, meG);
  const meLbl = AH.text(s, 0, 0, 'jij', { cls: 'lbl big', fill: C.title });
  const scaleTxt = AH.text(s, 12, H - 10, 'jouw boot groter getekend', { cls: 'lbl small', fill: C.muted, anchor: 'start' });
  const hint = AHS.dragHint(s);

  /* ---------- Controls ---------- */
  const len = { value: 110 };
  const load = AH.choice(controls, { label: 'Lading', value: 1, options: [{ value: 1, label: 'beladen' }, { value: 0, label: 'onbeladen' }] });
  const angle = AH.slider(controls, { label: 'Bocht', min: 30, max: 120, step: 5, value: 90, fmt: (v) => `${v}°` });
  const radius = AH.slider(controls, { label: 'Straal van de bocht', min: 150, max: 500, step: 10, value: 250, fmt: (v) => `${v} m` });
  const wind = AH.toggle(controls, { label: 'Harde wind (van boven)' });
  const btns = AH.htmlEl('div', { class: 'btns' }, controls);
  AH.button(btns, { label: 'Vaar de bocht', onClick: () => restart(true) });
  const out = AH.readouts(controls);
  const rSweep = out.add('Breedte van de baan', C.kracht);
  const rOut = out.add('Achterschip zwaait uit');
  const rRoer = out.add('Op het roer');
  const rDrift = out.add('Drift door de wind');
  const verdict = AH.verdict(controls);

  /* ---------- Geometry ---------- */
  let P = null;                                     // the path and its scale
  function path() {
    const R = radius.value, th = angle.value * Math.PI / 180, L = len.value;
    const S1 = L * 0.9, S2 = L + 20, arc = R * th;
    const total = S1 + arc + S2;
    // Middle of the canal in metres: start going right, bend to the left (upwards).
    const at = (sd) => {
      if (sd <= S1) return { p: [sd, 0], h: 90 };
      if (sd <= S1 + arc) {
        const a = (sd - S1) / R;
        return { p: [S1 + R * Math.sin(a), -R * (1 - Math.cos(a))], h: 90 - a * 180 / Math.PI };
      }
      const a = th, e = [S1 + R * Math.sin(a), -R * (1 - Math.cos(a))], d = sd - S1 - arc, h = 90 - a * 180 / Math.PI;
      return { p: V.add(e, V.mul(V.dir(h), d)), h };
    };
    // Fit to the drawing.
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    const ext = total + L / 3 + 5;                  // the bow sticks out a third of the length past the end
    for (let sd = 0; sd <= ext; sd += 5) {
      const q = at(sd).p;
      minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]); minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]);
    }
    const m = CANAL / 2 + 6;
    const sc = Math.min((W - 2 * PAD) / (maxX - minX + 2 * m), (H - 2 * PAD) / (maxY - minY + 2 * m));
    const ox = PAD + (W - 2 * PAD - (maxX - minX + 2 * m) * sc) / 2 - (minX - m) * sc;
    const oy = PAD + (H - 2 * PAD - (maxY - minY + 2 * m) * sc) / 2 - (minY - m) * sc;
    const toMap = (q) => [ox + q[0] * sc, oy + q[1] * sc];
    const line = [];
    for (let x = 0; x <= ext; x += 2) line.push(at(x));
    return { R, th, L, S1, arc, total, at, sc, toMap, line };
  }
  // Drift angle (deg) with the wind straight from the side: wind on the hull against the water
  // under it. Empty and windy: large.
  const driftMax = () => {
    if (!wind.value) return 0;
    const sh = AHS.ship('vracht', load.value);
    return AH.clamp(1.6 * sh.windArea / (sh.L * sh.T), 0, 12);
  };
  // Turn of the bow (deg, + = clockwise) at track heading h: into the wind, which comes from the
  // top (bearing 0). Wind from port turns the bow to port, wind from ahead does nothing.
  const drift = (h) => driftMax() * Math.sin(AH.angDiff(0, h) * Math.PI / 180);

  // The corners of the ship (world m) with its pivot at p and heading h (bearing, deg).
  function corners(p, h, L, B) {
    const piv = L / 3;                              // pivot from the bow
    const fwd = V.dir(h), right = V.dir(h + 90);
    const pt = (along, side) => V.add(p, V.add(V.mul(fwd, along), V.mul(right, side)));
    return [pt(piv, -B * 0.25), pt(piv, B * 0.25), pt(piv - 8, B / 2), pt(piv - L, B / 2), pt(piv - L, -B / 2), pt(piv - 8, -B / 2)];
  }
  const inside = (q, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > q[1]) !== (yj > q[1]) && q[0] < (xj - xi) * (q[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };

  // Signed distance (m) from the middle of the canal, + = to the right of the direction of travel.
  function offset(q) { return near(q).off; }
  // The nearest point of the middle line: its index (2 m apart) and the offset from it.
  function near(q) {
    let bi = 0, bd = Infinity;
    P.line.forEach((a, i) => { const d = V.len(V.sub(q, a.p)); if (d < bd) { bd = d; bi = i; } });
    const a = P.line[bi];
    return { i: bi, off: V.dot(V.sub(q, a.p), V.dir(a.h + 90)) };
  }
  // The band the ship sweeps: per 2 m of canal the outermost corner on each side.
  let lo = [], hi = [];
  function addBand(poly) {
    // Points along the edges too, so long sides count, not only the corners.
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length];
      const n0 = Math.max(1, Math.ceil(V.len(V.sub(b, a)) / 2));   // a point every 2 m
      for (let j = 0; j < n0; j++) {
        const n = near(V.add(a, V.mul(V.sub(b, a), j / n0)));
        lo[n.i] = Math.min(lo[n.i] ?? Infinity, n.off);
        hi[n.i] = Math.max(hi[n.i] ?? -Infinity, n.off);
      }
    }
  }
  function drawBand() {
    const L = [], R = [];
    P.line.forEach((a, i) => {
      if (lo[i] === undefined) return;
      // The outermost value within 4 m, so the edge is smooth and has no gaps.
      let l = lo[i], h = hi[i];
      for (let k = i - 2; k <= i + 2; k++) if (lo[k] !== undefined) { l = Math.min(l, lo[k]); h = Math.max(h, hi[k]); }
      const n = V.dir(a.h + 90);
      L.push(P.toMap(V.add(a.p, V.mul(n, l))));
      R.push(P.toMap(V.add(a.p, V.mul(n, h))));
    });
    AH.attr(band, { d: L.length > 1 ? AH.pathD(L.concat(R.reverse()), true) : '' });
  }
  // Extra turn in the bend (deg): the bow points further into the bend than the track.
  // It builds up over half a ship length, and fades over half a ship length after the bend.
  const bendTurn = (sd) => {
    const sm = (t) => { const c = AH.clamp(t, 0, 1); return c * c * (3 - 2 * c); };
    const sh = AHS.ship('vracht', load.value), T = AHS.TYPES.vracht;
    const slide = Math.pow(T.Tvol / sh.T, 0.55);     // onbeladen: weinig onder water, glijdt meer weg
    const r = P.L * (0.4 + 0.3 * load.value);        // beladen: de draai bouwt zich trager op
    return 12 * slide * P.L / P.R * sm((sd - P.S1) / r) * (1 - sm((sd - P.S1 - P.arc) / r));
  };

  let shipTop = null;
  let me_ = null, sd = 0, maxW = 0, maxOut = 0, hitMe = false, hitBank = false, polys = [];
  // With reduced motion only the button animates; a change of the settings shows the end.
  function restart(animate = !AH.reduceMotion) {
    P = path();
    sweep.textContent = '';
    polys = []; lo = []; hi = [];
    maxW = 0; maxOut = 0; hitMe = false; hitBank = false;
    sd = P.L * 0.7;                                 // the stern starts inside the canal
    // The canal and its middle.
    const pts = [];
    for (let x = 0; x <= P.total + P.L / 3 + 5; x += 4) pts.push(P.toMap(P.at(x).p));
    AH.attr(canal, { d: AH.pathD(pts), 'stroke-width': CANAL * P.sc });
    AH.attr(mid, { d: AH.pathD(pts) });
    if (!me_) {
      // Start your boat just inside the bend.
      const a = P.at(P.S1 + P.arc / 2);
      me_ = V.add(a.p, V.mul(V.dir(a.h + 90), 0));
      me_ = V.add(a.p, V.mul(V.dir(a.h - 90), CANAL * 0.3));
    }
    if (!animate) { while (sd < P.total) advance(4); }
    draw();
  }
  function advance(dsd) {
    sd = Math.min(P.total, sd + dsd);
    const a = P.at(sd), L = P.L, B = 11.4;
    const h = a.h + drift(a.h) - bendTurn(sd);      // the bow turns into the wind and into the bend
    const poly = corners(a.p, h, L, B);
    // Width of the swept band: how far the corners lie from the middle of the canal.
    const off = poly.map(offset);
    maxW = Math.max(maxW, Math.max(...off) - Math.min(...off));
    maxOut = Math.max(maxOut, Math.max(...off) - B / 2);
    if (Math.max(...off.map(Math.abs)) > CANAL / 2) hitBank = true;
    addBand(poly);
    if (polys.length === 0 || sd - polys[polys.length - 1].sd >= 6) {
      polys.push({ sd, poly });
      // A faint outline every 30 m shows how the ship lies in the bend.
      if (polys.length % 5 === 1) AH.el('path', { d: AH.pathD(poly.map(P.toMap), true), fill: 'none', stroke: C.hullLine, 'stroke-opacity': 0.25 }, sweep);
    }
    if (inside(me_, poly)) hitMe = true;
  }
  function draw() {
    const a = P.at(sd);
    const poly = corners(a.p, a.h + drift(a.h) - bendTurn(sd), P.L, 11.4);
    // Het schip zelf: een vrachtschip van boven, met het midden op de goede plek.
    const hd = a.h + drift(a.h) - bendTurn(sd);
    const midW = V.add(a.p, V.mul(V.dir(hd), P.L / 3 - P.L / 2));
    if (!shipTop || shipTop.s !== P.sc) { shipG.textContent = ''; shipTop = AHS.top(shipG, { s: P.sc }); }
    shipTop.set({ kind: 'vracht', load: load.value }).pose(P.toMap(midW), hd);
    drawBand();
    pivot.set(P.toMap(a.p));
    if (P.toMap(a.p)[0] > W - 100) pivot.labelPos(-8, -8, 'end'); else pivot.labelPos(8, -8, 'start');   // niet van de tekening af
    windA.show(wind.value);
    if (wind.value) windA.set([W - 70, 20], [W - 70, 70]);
    me.pose(P.toMap(me_), 0);
    AH.attr(hit, { cx: P.toMap(me_)[0], cy: P.toMap(me_)[1] });   // the handle sits on your boat
    AH.attr(meLbl, { x: P.toMap(me_)[0], y: P.toMap(me_)[1] - 22 });
    hint.at(P.toMap(me_)[0], P.toMap(me_)[1] - 42);
    rSweep.set(`${Math.round(maxW)} m (schip 11 m, kanaal ${CANAL} m)`);
    rOut.set(`${Math.round(maxOut)} m`);
    rRoer.set(load.value ? 'traag, maar glijdt weinig weg' : 'sneller, maar glijdt weg');
    rDrift.set(wind.value ? `tot ${AH.fmt(driftMax(), 0)}°` : '–');
    const done = sd >= P.total;
    if (hitBank) verdict.set(`Het schip raakt de oever: het heeft een baan van ${Math.round(maxW)} m breed nodig. Zo'n krappe bocht kan dit schip in een kanaal van ${CANAL} m niet varen.`, 'bad');
    else if (hitMe) verdict.set('Het schip veegt over jouw plek. Hier lig je in de weg.', 'bad');
    else if (done) verdict.set(`Het schip had een baan van ${Math.round(maxW)} m breed nodig. ${load.value ? 'Beladen ligt het diep en glijdt het weinig weg.' : 'Onbeladen glijdt het in de bocht meer weg: het achterschip zwaait verder uit.'}${wind.value && !load.value ? ' De wind duwt het hoge schip ook nog opzij.' : ''} Jouw plek bleef vrij.`, 'good');
    else verdict.set('Het schip vaart de bocht…');
  }

  AH.drag(hit, s, (q) => {
    const m = [(q[0] - P.toMap([0, 0])[0]) / P.sc, (q[1] - P.toMap([0, 0])[1]) / P.sc];
    me_ = m;
    hint.done();
    hitMe = polys.some((p) => inside(me_, p.poly));
    draw();
  });
  AHS.narrow(stage, (n) => {
    W = n ? 420 : 760;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    me_ = null;                                     // place your boat again in the new picture
    restart();
  });
  [load, angle, radius, wind].forEach((c) => c.on(() => restart()));
  AH.loop(root, (dt) => { if (sd < P.total) { advance(dt * (P.total - P.L * 0.7) / RUN); draw(); } });
});
