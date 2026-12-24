/*
 * 11.4 Vuile wind. Behind and to leeward of a boat the wind is weaker: the sails take energy
 * out of it. The shadow lies along the schijnbare wind, so it points behind the boat and to
 * leeward. Drag your boat around and see how much wind and VMG you keep, and what you do to
 * the other boat. The shape of the shadow is an estimate (a rule of thumb: you feel it up to
 * about seven mast lengths), longer behind a taller rig; the VMG comes from the polar of the
 * boat of the site (wedstrijd.js).
 * World in metres: x to the right, y down; the wind comes from the top.
 */
AH.viz('v11-4', ({ stage, controls }) => {
  const { C, V } = AH;
  const DEPTH = 0.45;                             // wind lost right behind the sails
  const LEN = 22 * AHW.SITE.rig;                  // m: the shadow fades over this distance (a taller rig: longer)
  const X0 = -70, X1 = 70, Y0 = -42, Y1 = 63, PX = 6, CELL = 3;
  const W_PX = (X1 - X0) * PX, H_PX = (Y1 - Y0) * PX;
  const toMap = (p) => [(p[0] - X0) * PX, (p[1] - Y0) * PX];
  const fromMap = (q) => [q[0] / PX + X0, q[1] / PX + Y0];
  const TWS = AHW.tws('matig');
  const P = AHW.SITE.polar(TWS);
  const H = 360 - P.up.twa;                        // both over stuurboord, aan de wind
  // Where the schijnbare wind leaves the sails: downwind of the apparent wind.
  const aw = AHM.apparent(TWS, P.up.twa, P.up.v);
  const AXIS = V.dir(H + aw.awa + 180);
  const PERP = V.perp(AXIS);

  // Fraction of the wind that a boat at `at` takes away at point p.
  function deficit(at, p) {
    const r = V.sub(p, at), along = V.dot(r, AXIS), across = V.dot(r, PERP);
    if (along < -2) return 0;
    const a = Math.max(along, 0), width = 3 + 0.22 * a;
    return DEPTH * Math.exp(-a / LEN) * Math.exp(-Math.pow(across / width, 2));
  }
  // VMG with less wind, as a part of the VMG in free wind.
  const vmgOf = (w) => AHW.SITE.polar(Math.round(w * 10) / 10).up.vmg;
  const vmgShare = (f) => vmgOf(TWS * (1 - f)) / vmgOf(TWS);

  /* ---------- Drawing ---------- */
  const s = AH.svg(stage, { viewBox: [0, 0, W_PX, H_PX], label: 'Twee boten aan de wind van boven, met de windschaduw achter en onder de boten' });
  s.classList.add('start-map');
  AH.el('rect', { x: 0, y: 0, width: W_PX, height: H_PX, fill: C.water }, s);
  // De vervaging haalt de blokjes uit de schaduw.
  const vaag = AH.el('filter', { id: 'v114-vaag', x: '-5%', y: '-5%', width: '110%', height: '110%' }, s);
  AH.el('feGaussianBlur', { stdDeviation: 11 }, vaag);
  const heat = AH.el('g', { filter: 'url(#v114-vaag)' }, s);
  const cells = [];
  for (let x = X0; x < X1; x += CELL) for (let y = Y0; y < Y1; y += CELL) {
    const q = toMap([x, y]);
    cells.push({ c: [x + CELL / 2, y + CELL / 2], el: AH.el('rect', { x: q[0], y: q[1], width: CELL * PX + 0.5, height: CELL * PX + 0.5, fill: '#1d2747', opacity: 0 }, heat) });
  }
  AH.arrow(s, { color: C.werkelijk, width: 6, label: 'wind', side: 1 }).set([W_PX - 100, 20], [W_PX - 100, 80]);
  const A = [0, 0];
  const BOOT = matchMedia('(max-width: 860px)').matches ? 17 : 12;   // op een telefoon de boten groter dan op schaal
  const otherG = AH.el('g', {}, s);
  const other = AH.boatTop(otherG, { s: BOOT, crew: 2, type: AHW.SITE.key });
  const otherLbl = AH.text(s, 0, 0, '', { cls: 'lbl', fill: C.fg });
  const meG = AH.el('g', {}, s);
  const me = AH.boatTop(meG, { s: BOOT, crew: 2, type: AHW.SITE.key });
  const hit = AH.el('circle', { r: 34, fill: '#fff', opacity: 0.01 }, meG);
  const meLbl = AH.text(s, 0, 0, 'jij', { cls: 'lbl big', fill: C.title });

  /* ---------- Controls ---------- */
  const out = AH.readouts(controls);
  const rWind = out.add('Jouw wind');
  const rVmg = out.add('Jouw VMG', C.accent);
  const rOther = out.add('Wind van de ander');
  const verdict = AH.verdict(controls);
  const placeC = AH.choice(controls, { label: 'Zet jezelf', value: null, options: [
    { value: 'achter', label: 'Recht achter' }, { value: 'lij', label: 'Achter in lij' },
    { value: 'loef', label: 'Achter in loef' }, { value: 'voorloef', label: 'Voor in loef' },
  ] });
  // [metres behind, metres to leeward] of the other boat.
  const PLACES = { achter: [14, 0], lij: [16, 8], loef: [14, -10], voorloef: [-12, -10] };

  let B = [20, 4];
  function update() {
    // The shadow of both boats.
    for (const c of cells) {
      const f = 1 - (1 - deficit(A, c.c)) * (1 - deficit(B, c.c));
      AH.attr(c.el, { opacity: Math.min(0.6, f * 1.3).toFixed(3) });
    }
    AHW.poseBoat(other, toMap(A), H, 0, { w: TWS });
    AHW.poseBoat(me, [0, 0], H, 0, { w: TWS });
    AH.attr(meG, { transform: `translate(${toMap(B)[0]} ${toMap(B)[1]})` });
    me.pose([0, 0], H);
    const lb = toMap(B), la = toMap(A);
    AH.attr(meLbl, { x: lb[0] + 40, y: lb[1] - 26 });
    const fMe = deficit(A, B), fOther = deficit(B, A);
    AH.attr(otherLbl, { x: la[0] - 40, y: la[1] - 12, 'text-anchor': 'end' });
    otherLbl.textContent = fOther > 0.02 ? `${Math.round((1 - fOther) * 100)}% wind` : '';
    rWind.set(`${Math.round((1 - fMe) * 100)}%`);
    const share = vmgShare(fMe);
    rVmg.set(`${Math.round(share * 100)}%`);
    rOther.set(`${Math.round((1 - fOther) * 100)}%`);
    if (fMe > 0.1) verdict.set(`Vuile wind: je hebt ${Math.round(fMe * 100)}% minder wind en ${Math.round((1 - share) * 100)}% minder VMG. Ga overstag of zoek vrije wind.`, 'bad');
    else if (fOther > 0.1) verdict.set('Jij zit in vrije wind en geeft de ander vuile wind. Dat is een sterke plek.', 'good');
    else if (fMe > 0.02) verdict.set('Je voelt de windschaduw een beetje.');
    else verdict.set('Vrije wind.');
  }

  AH.drag(hit, s, (q) => {
    const p = fromMap(q);
    const d = V.sub(p, A);
    // Keep the boats apart (about a boat length) and on the drawing.
    const min = 7 * BOOT / 12, n = V.len(d) < min ? V.add(A, V.mul(V.norm(d), min)) : p;
    B = [AH.clamp(n[0], X0 + 6, X1 - 6), AH.clamp(n[1], Y0 + 6, Y1 - 6)];
    placeC.value = null;
    update();
  });
  placeC.on((v) => {
    // The places are in the frame of the boats: ahead and to leeward along their heading.
    const [back, lee] = PLACES[v];
    const fwd = V.dir(H), lw = V.dir(H - 90);   // over stuurboord leeward is to port
    B = V.add(A, V.add(V.mul(fwd, -back), V.mul(lw, lee)));
    update();
  });
  update();
});
