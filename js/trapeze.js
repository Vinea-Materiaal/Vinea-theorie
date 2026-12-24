/*
 * Trapeze (Vinea theorie, toepassing zwaardboot). Achteraanzicht van een Laser Vago, wind van links.
 * Met de trapeze strakker (korter) of losser (langer) verandert de lichaamshoek van de bemanning,
 * en daarmee de arm van haar gewicht tot het midden van de boot. Vergelijk het oprichtend moment
 * (bemanning in de trapeze + uithangende stuurman) met het hellend moment van de zeilen.
 * Vereenvoudigingen: boot rechtop, drukkingspunt in het midden, gewicht van de boot zelf niet meegeteld,
 * zeilkracht = 0,5·ρ·A·C·v² met vaste C (geen trim), aan de wind met schijnbare wind = 1,3 × werkelijke
 * wind, maten van de Vago geschat.
 */
AH.viz('trapezelab', ({ stage, controls }) => {
  const { C } = AH;
  const g = 9.81, RHO = 1.225;
  const BOAT = { b: 0.82, ring: 4.6, mast: 6.2 };       // m: halve breedte, hoogte trapezering, mast
  const CREW = { m: 70, L: 1.8, haak: 1.0, cg: 0.95 };  // kg, lengte, haak en zwaartepunt vanaf de voeten
  const HELM = { m: 75, x: 0.95 };                       // stuurman hangt uit (zonder trapeze)
  const ZEIL = { A: 12.5, C: 1.1, arm: 2.6 };            // m², kracht-coëfficiënt, arm Zp–Lp (m)

  const S = 60, OX = 400, OY = 248;                      // px per m, midden boot op dek
  const P = ([x, y]) => [OX + x * S, OY - y * S];

  const s = AH.svg(stage, { viewBox: [0, 0, 560, 400], label: 'Achteraanzicht van een Laser Vago met de bemanning in de trapeze en de stuurman die uithangt' });
  const WL = OY + 0.32 * S;                              // waterlijn
  AH.el('rect', { x: 0, y: 0, width: 560, height: 400, fill: C.sky }, s);
  AH.el('rect', { x: 0, y: WL, width: 560, height: 400 - WL, fill: C.water }, s);
  AH.el('line', { x1: 0, y1: WL, x2: 560, y2: WL, stroke: C.waterDeep || '#5b9cc4', 'stroke-width': 2 }, s);
  // Romp: doorsnede met ronde kim, dek op y = 0, bodem 0,36 m eronder; zwaard eronder.
  const q = (x, y) => P([x, y]).join(' ');
  AH.el('rect', { x: OX - 3.5, y: OY + 0.46 * S, width: 7, height: 1.0 * S, rx: 2, fill: '#d9dee8', stroke: C.fg, 'stroke-width': 1.5 }, s);
  AH.el('path', { d: `M${q(-BOAT.b, 0)} C${q(-BOAT.b, -0.34)} ${q(-0.55, -0.48)} ${q(0, -0.48)} C${q(0.55, -0.48)} ${q(BOAT.b, -0.34)} ${q(BOAT.b, 0)} Z`, fill: '#fff', stroke: C.fg, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, s);
  // Mast, want en grootzeil (van achteren gezien: een smalle bolle lijn naar lij).
  const [mx, my] = P([0, BOAT.mast]);
  AH.el('line', { x1: OX, y1: OY, x2: mx, y2: my, stroke: C.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
  AH.el('path', { d: `M${q(0, BOAT.mast - 0.1)} Q${q(0.45, 3.2)} ${q(0.55, 0.95)}`, fill: 'none', stroke: C.fg, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, s);
  AH.el('line', { x1: OX, y1: OY - 0.95 * S, x2: OX + 0.55 * S, y2: OY - 0.95 * S, stroke: C.fg, 'stroke-width': 3, 'stroke-linecap': 'round' }, s);
  const draad = AH.el('line', { stroke: C.muted, 'stroke-width': 1.8 }, s);
  AH.el('circle', { cx: OX, cy: OY - BOAT.ring * S, r: 3.5, fill: C.fg }, s);
  // Stuurman: zit op de loefrand, voeten onder de voetbanden, bovenlijf naar buiten.
    // (de stuurman zit verder naar achteren: lichter getekend, achter de bemanning)
  const helm = AH.el('g', { opacity: 0.45 }, s);
  const lidH = (pts, w) => AH.el('polyline', { points: pts.map((pt) => P(pt).join(',')).join(' '), fill: 'none', stroke: '#3d4b6b', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, helm);
  lidH([[-0.3, -0.28], [-0.42, 0.14], [-0.9, 0.1]], 8);
  lidH([[-0.9, 0.1], [-1.36, 0.42]], 12);
  AH.el('circle', { cx: OX - 1.5 * S, cy: OY - 0.53 * S, r: 0.13 * S, fill: '#f2c29b', stroke: '#3d4b6b', 'stroke-width': 2 }, helm);
  // Bemanning in de trapeze: benen recht op de rand, lijf in het verlengde, haak bij de heup.
  const benen = AH.el('line', { stroke: '#3d4b6b', 'stroke-width': 9, 'stroke-linecap': 'round' }, s);
  const lijf = AH.el('line', { stroke: '#7b3fbf', 'stroke-width': 13, 'stroke-linecap': 'round' }, s);
  const arm = AH.el('line', { stroke: '#7b3fbf', 'stroke-width': 6, 'stroke-linecap': 'round' }, s);
  const hoofd = AH.el('circle', { r: 0.13 * S, fill: '#f2c29b', stroke: '#7b3fbf', 'stroke-width': 2 }, s);
  const cgDot = AH.el('circle', { r: 6, fill: C.kracht, stroke: '#fff', 'stroke-width': 2 }, s);
  const fz = AH.arrow(s, { color: C.kracht, width: 4, label: 'Fz', side: -1 });
  const armL = AH.el('line', { stroke: C.moment, 'stroke-width': 3 }, s);
  const armT = AH.text(s, 0, 0, 'arm', { fill: C.moment });
  AH.el('line', { x1: OX, y1: OY - 10, x2: OX, y2: OY + 2.1 * S, stroke: C.muted, 'stroke-dasharray': '4 5' }, s);
  // Zeilkracht in Zp en lateraalkracht in Lp: het hellend koppel (arm ZEIL.arm).
  const ZP = [0, 1.9], LP = [0, 1.9 - ZEIL.arm];
  const fzeil = AH.arrow(s, { color: C.kracht, width: 5, label: 'zeilkracht', side: -1 });
  const flat = AH.arrow(s, { color: '#0f7d7d', width: 5, label: 'lateraalkracht', side: 1 });
  AH.point(s, { label: 'Zp', color: C.zp || C.kracht, r: 6 }).labelPos(-10, -8, 'end').set(P(ZP));
  AH.point(s, { label: 'Lp', color: C.lp || '#0f7d7d', r: 6 }).labelPos(12, 20, 'start').set(P(LP));
  const windT = AH.text(s, 40, 30, 'wind →', { fill: C.werkelijk, anchor: 'start' });
  // Telefoon: het lege stuk links eraf, dan is alles anderhalf keer zo groot.
  AH.indeling(stage, (smal) => {
    s.setAttribute('viewBox', smal ? '186 0 374 400' : '0 0 560 400');
    AH.attr(windT, { x: smal ? 198 : 40 });
  });

  const wind = AH.slider(controls, { label: 'Wind', min: 4, max: 22, step: 1, value: 12, fmt: (v) => v + ' kn' });
  const lengte = AH.slider(controls, { label: 'Trapeze', min: 0, max: 100, step: 1, value: 60, fmt: (v) => (v < 35 ? 'strak (kort)' : v > 65 ? 'los (lang)' : 'midden') });
  const ro = AH.readouts(controls);
  const rHoek = ro.add('Lichaamshoek'), rArm = ro.add('Arm bemanning', C.moment);
  const rOp = ro.add('Oprichtend moment', C.drijf), rHel = ro.add('Hellend moment', C.kracht);
  const vd = AH.verdict(controls);

  // Haakpositie bij lichaamshoek t (rad, boven horizontaal), voeten op de loefrand.
  const haak = (t) => [-BOAT.b - CREW.haak * Math.cos(t), 0.05 + CREW.haak * Math.sin(t)];
  const draadLengte = (t) => { const [x, y] = haak(t); return Math.hypot(x, y - BOAT.ring); };
  const W0 = draadLengte(65 * AH.RAD), W1 = draadLengte(-4 * AH.RAD);
  function hoekVoor(w) {           // draadlengte -> lichaamshoek (draad korter = lichaam hoger)
    let lo = -4 * AH.RAD, hi = 65 * AH.RAD;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (draadLengte(mid) > w) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  function draw() {
    const w = W0 + (W1 - W0) * lengte.value / 100;
    const t = hoekVoor(w);
    const voet = [-BOAT.b, 0.05];
    const kop = [voet[0] - CREW.L * Math.cos(t), voet[1] + CREW.L * Math.sin(t)];
    const cg = [voet[0] - CREW.cg * Math.cos(t), voet[1] + CREW.cg * Math.sin(t)];
    const [vx, vy] = P(voet), [kx, ky] = P(kop), [cx, cy] = P(cg), [ax, ay] = P(haak(t));
    const at = (d) => P([voet[0] - d * Math.cos(t), voet[1] + d * Math.sin(t)]);
    const [hx, hy] = at(CREW.haak), [sx, sy] = at(1.45), [hdx, hdy] = at(1.68);
    AH.attr(benen, { x1: vx, y1: vy, x2: hx, y2: hy });
    AH.attr(lijf, { x1: hx, y1: hy, x2: sx, y2: sy });
    AH.attr(hoofd, { cx: hdx, cy: hdy });
    const g0 = [(ax + OX) / 2, (ay + OY - BOAT.ring * S) / 2];   // hand aan de draad
    AH.attr(arm, { x1: sx, y1: sy, x2: ax + (OX - ax) * 0.18, y2: ay + (OY - BOAT.ring * S - ay) * 0.18 });
    void g0; void kx; void ky;
    AH.attr(draad, { x1: OX, y1: OY - BOAT.ring * S, x2: ax, y2: ay });
    AH.attr(cgDot, { cx, cy });
    fz.set([cx, cy], [cx, cy + 62]);
    const yArm = OY + 1.75 * S;
    AH.attr(armL, { x1: cx, y1: yArm, x2: OX, y2: yArm });
    AH.attr(armT, { x: (cx + OX) / 2, y: yArm + 14 });

    const armB = -cg[0];
    const mOp = CREW.m * g * armB + HELM.m * g * HELM.x;
    const v = 1.3 * wind.value * 0.5144;   // aan de wind: schijnbare wind ± 1,3 × werkelijke wind
    const F = 0.5 * RHO * ZEIL.A * ZEIL.C * v * v;
    const mHel = F * ZEIL.arm;
    const kz = Math.min(150, F * 0.25);
    fzeil.set(P(ZP), [OX + kz, OY - ZP[1] * S]);
    flat.set(P(LP), [OX - kz, OY - LP[1] * S]);
    // Bij weinig wind zijn de pijlen kort: de namen blijven dan naast Zp en Lp staan.
    AH.attr(fzeil.el.querySelector('text'), { x: OX + Math.max(kz / 2, 54) });
    AH.attr(flat.el.querySelector('text'), { x: OX - Math.max(kz / 2, 72) });

    rHoek.set(Math.round(t / AH.RAD) + '°');
    rArm.set(armB.toFixed(2).replace('.', ',') + ' m');
    rOp.set(Math.round(mOp) + ' Nm');
    rHel.set(Math.round(mHel) + ' Nm');
    const hoogte = (cg[1] + 0.35).toFixed(1).replace('.', ',');
    if (mHel > mOp) vd.set('Hellend moment groter dan oprichtend: de boot helt door. Trapeze losser (lager en vlakker) of druk lozen met de schoot.', 'bad');
    else if (mHel < 0.6 * mOp) vd.set(`Veel meer oprichtend moment dan nodig. Valt de wind weg, dan helt de boot naar loef. Trapeze strakker (hoger), of binnenkomen. Je zwaartepunt hangt nu ± ${hoogte} m boven het water.`, 'bad');
    else vd.set(`In balans: het oprichtend moment houdt de boot rechtop. Je zwaartepunt hangt ± ${hoogte} m boven het water.`, 'good');
  }
  wind.on(draw); lengte.on(draw);
  draw();
});
