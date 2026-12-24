/*
 * Vinea-theorie: kopie van Zeilnerd 1.2 (Dode hoek), aangepast na feedback:
 *  - alleen het vrachtschip (het verschil met een containerschip was klein en leidde af);
 *  - groter getekend: 250 m voor de boeg in plaats van 600 m (telefoon 160 m), lengtes 2 px per
 *    meter, hoogtes 5× groter dan lengtes (telefoon 8×); je eigen boot iets groter dan op schaal.
 *
 * The sight line runs from the eye of the skipper over the highest edge ahead of him
 * (AHS.sightEdge); below it lies the dode hoek. Drag your boat (the boat of the sectie, with its
 * own mast) and see whether the skipper sees its hull, the eyes of the crew and the masttop.
 */
AH.viz('s1-2', ({ stage, controls }) => {
  const { C } = AH;
  const X0 = 28, HULL_H = 0.3, EYE_H = 1.0;
  const BOAT = AH.boatKey, MAST = AHS.MAST[BOAT];
  let W = 780, AHEAD = 250, SX = 2, SY = 10, smal = false;   // phone: 400 wide, 160 m ahead
  const H = 206, WL = 158;

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Een vrachtschip van opzij met de zichtlijn van de schipper en jouw boot ervoor' });
  const g = AH.el('g', {}, s);

  /* ---------- Controls ---------- */
  const load = AH.choice(controls, { label: 'Lading', value: 0, options: [{ value: 100, label: 'beladen' }, { value: 0, label: 'onbeladen' }] });
  const lift = AH.slider(controls, { label: 'Stuurhut omhoog', min: 0, max: AHS.TYPES.vracht.lift, step: 0.5, value: 0, fmt: (v) => (v === 0 ? 'laag' : `${AH.fmt(v, 1)} m`) });
  const dist = AH.slider(controls, { label: 'Jouw afstand tot de boeg', min: 5, max: AHEAD, step: 5, value: 90, fmt: (v) => `${v} m` });
  const out = AH.readouts(controls);
  const rBlind = out.add('Dode hoek (1 m hoog)', C.kracht);
  const list = AH.htmlEl('ul', { class: 'zicht', 'aria-live': 'polite' }, controls);
  const item = () => { const li = AH.htmlEl('li', {}, list); const b = AH.htmlEl('b', {}, li); const t = AH.htmlEl('span', {}, li); return (ok, txt) => { b.textContent = ok ? '✓' : '✗'; b.style.color = ok ? C.vaart : C.kracht; t.textContent = txt; }; };
  const iHull = item(), iEye = item(), iMast = item();
  const verdict = AH.verdict(controls);

  /* ---------- Drawing (rebuilt when the scale changes) ---------- */
  let D = null;
  function build() {
    g.textContent = '';
    AH.el('rect', { x: 0, y: 0, width: W, height: WL, class: 'sky' }, g);
    const blind = AH.el('path', { fill: C.kracht, opacity: 0.16 }, g);
    const ship = AHS.side(AH.el('g', {}, g), { sx: SX, sy: SY }).pose([X0, WL]);
    AH.el('rect', { x: 0, y: WL, width: W, height: H - WL, fill: C.water, opacity: 0.7 }, g);
    AH.el('line', { x1: 0, x2: W, y1: WL, y2: WL, stroke: C.waterDeep, 'stroke-width': 2 }, g);
    const ticks = AH.el('g', {}, g);
    const sight = AH.el('line', { stroke: C.accent, 'stroke-width': 2.5 }, g);
    const lines = AH.el('g', {}, g);
    const mk = () => AH.el('line', { 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, lines);
    const toHull = mk(), toEye = mk(), toMast = mk();
    const eyePt = AH.point(g, { label: 'schipper', color: C.accent, r: 5 }).labelPos(10, -10, 'start');
    const blindTxt = AH.text(g, 0, 0, '', { fill: C.kracht, cls: 'lbl' });
    AH.text(g, W - 10, 16, `hoogte ${smal ? 8 : 5}× vergroot · jouw boot niet op schaal`, { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    // Your boat: hull, mast, sail and the head of the crew; 1.6× larger than to scale.
    const boatG = AH.el('g', {}, g);
    const k = 1.6;
    AH.el('path', { d: `M${-14 * k} 0 L${14 * k} 0 L${11 * k} ${7 * k} L${-11 * k} ${7 * k} Z`, fill: '#fff', stroke: C.hullLine, 'stroke-width': 1.5, transform: `translate(0 ${-HULL_H * SY})` }, boatG);
    AH.el('line', { x1: 0, x2: 0, y1: -HULL_H * SY, y2: -MAST * SY, stroke: C.hullLine, 'stroke-width': 2.5 }, boatG);
    AH.el('path', { d: `M2 ${-MAST * SY + 3} L2 ${-HULL_H * SY - 5} L${20 * k} ${-HULL_H * SY - 5} Z`, fill: '#fdfdf8', stroke: C.hullLine, 'stroke-width': 1.2 }, boatG);
    AH.el('circle', { cx: -6, cy: -EYE_H * SY, r: 4, fill: '#f2c29b', stroke: C.hullLine, 'stroke-width': 1 }, boatG);
    const grab = AH.el('rect', { x: -30, y: -MAST * SY - 8, width: 60, height: MAST * SY + 26, fill: '#fff', opacity: 0.01 }, boatG);
    const boatLbl = AH.text(g, 0, 0, 'jij', { fill: C.title, cls: 'lbl' });
    const hint = AHS.dragHint(g);
    AH.drag(grab, s, (p) => {
      dist.value = AH.clamp(Math.round((p[0] - bowX()) / SX / 5) * 5, 5, AHEAD);
      hint.done();
      update();
    });
    D = { blind, ship, ticks, sight, toHull, toEye, toMast, eyePt, blindTxt, boatG, boatLbl, hint };
  }
  const bowX = () => X0 + AHS.TYPES.vracht.L * SX;

  function update() {
    D.ship.set({ kind: 'vracht', load: load.value / 100, lift: lift.value });
    const sh = D.ship.s, bx = bowX();
    const eye = [X0 + sh.eyeX * SX, WL - sh.eyeH * SY];
    D.eyePt.set(eye);
    D.ticks.textContent = '';
    const step = AHEAD > 200 ? 50 : 40;
    for (let d = step; d <= AHEAD; d += step) {
      AH.el('line', { x1: bx + d * SX, x2: bx + d * SX, y1: WL, y2: WL + 8, stroke: C.muted, 'stroke-width': 1.5 }, D.ticks);
      AH.text(D.ticks, bx + d * SX, WL + 22, `${d} m`, { cls: 'lbl small', fill: C.muted });
    }
    // Sight line over the edge that matters for the water (h = 0); below it the dode hoek.
    const b0 = AHS.blindAhead(sh, 0);
    const far = bx + b0 * SX;
    const yAt = (x) => eye[1] + (WL - eye[1]) * (x - eye[0]) / (far - eye[0]);
    const xEnd = Math.min(far, W);
    AH.attr(D.sight, { x1: eye[0], y1: eye[1], x2: xEnd, y2: yAt(xEnd) });
    AH.attr(D.blind, { d: `M${bx} ${yAt(bx)}L${xEnd} ${yAt(xEnd)}L${xEnd} ${WL}L${bx} ${WL}Z` });
    D.blindTxt.textContent = b0 > 25 ? 'dode hoek' : '';
    // Your boat.
    const d = dist.value, px = bx + d * SX;
    // Label in het rode vlak, waar het dik genoeg is; anders net boven de zichtlijn. Nooit op je boot.
    // De gestippelde lijnen lopen van de schipper naar je boot: het label staat dus vóór je boot,
    // of, als daar geen plek is, onder de waterlijn.
    const end = Math.min(far, W - 10);
    let lx, ly;
    if (end - px >= 100) {
      lx = AH.clamp((px + 34 + end) / 2, px + (smal ? 82 : 70), W - (smal ? 44 : 50));
      ly = WL - yAt(lx) > 22 ? WL - 6 : yAt(lx) - 8;
    } else {
      lx = smal ? Math.min((bx + end) / 2, W - 50) : AH.clamp((bx + px) / 2, bx + 40, px - 70);
      ly = WL + 42;
    }
    AH.attr(D.blindTxt, { x: lx, y: ly });
    AH.attr(D.boatG, { transform: `translate(${px} ${WL})` });
    AH.attr(D.boatLbl, { x: px, y: WL - MAST * SY - 12 });
    // Telefoon: onder de waterlijn is maar één regel vrij, die is voor 'dode hoek'.
    if (smal) D.hint.at(AH.clamp(px, 45, W - 45), WL - MAST * SY - 31);
    else D.hint.at(px, WL + 37);
    const sees = (h) => d >= AHS.blindAhead(sh, h);
    const ln = (el, h) => {
      const ok = sees(h);
      AH.attr(el, { x1: eye[0], y1: eye[1], x2: px, y2: WL - h * SY, stroke: ok ? C.vaart : C.kracht, opacity: ok ? 0.9 : 0.5 });
      return ok;
    };
    const okHull = ln(D.toHull, HULL_H), okEye = ln(D.toEye, EYE_H), okMast = ln(D.toMast, MAST);
    iHull(okHull, okHull ? 'De schipper ziet je romp.' : 'Je romp ligt in de dode hoek.');
    iEye(okEye, okEye ? 'Jij ziet de stuurhut, dus hij kan jou zien.' : 'Jij ziet de stuurhut niet: hij ziet jou ook niet.');
    iMast(okMast, okMast ? `Hij ziet je masttop (${AH.fmt(MAST, 1)} m), maar niet waar je boot is.` : `Ook je masttop (${AH.fmt(MAST, 1)} m) is weg.`);
    const b1 = AHS.blindAhead(sh, 1);
    rBlind.set(`${Math.round(b1)} m voor de boeg`);
    if (!okEye) verdict.set('Je bent onzichtbaar voor de schipper. Ga uit de vaargeul.', 'bad');
    else if (!okHull) verdict.set('Hij ziet je net: je ogen wel, je romp niet. Houd meer afstand.', '');
    else verdict.set('De schipper kan je zien. Of hij je ook ziet, weet je niet: blijf uit de vaargeul.', 'good');
  }

  AHS.narrow(stage, (n) => {
    smal = n;
    W = n ? 400 : 780;
    AHEAD = n ? 160 : 250;
    SX = (W - X0 - 24) / (AHS.TYPES.vracht.L + AHEAD);
    SY = n ? 8 * SX : 10;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    dist.input.max = AHEAD;
    if (dist.value > AHEAD) dist.value = AHEAD;
    build();
    update();
  });
  [load, lift, dist].forEach((c) => c.on(update));
});
