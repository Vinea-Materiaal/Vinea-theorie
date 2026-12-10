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

  const S = 44, OX = 330, OY = 300;                      // px per m, midden boot op dek
  const P = ([x, y]) => [OX + x * S, OY - y * S];

  const s = AH.svg(stage, { viewBox: [0, 0, 560, 400], label: 'Achteraanzicht van een zwaardboot met de bemanning in de trapeze' });
  AH.el('rect', { x: 0, y: 0, width: 560, height: 400, fill: C.sky }, s);
  AH.el('rect', { x: 0, y: OY + 0.18 * S, width: 560, height: 120, fill: C.water }, s);
  // romp
  const romp = [[-BOAT.b, 0], [BOAT.b, 0], [0.62, -0.32], [-0.62, -0.32]].map(P);
  AH.el('polygon', { points: romp.map((p) => p.join(',')).join(' '), fill: '#fff', stroke: C.fg, 'stroke-width': 2.5 }, s);
  AH.el('rect', { x: OX - 4, y: OY + 0.32 * S - 2, width: 8, height: 1.0 * S, fill: '#d9dee8', stroke: C.fg }, s); // zwaard
  const [mx, my] = P([0, BOAT.mast]);
  AH.el('line', { x1: OX, y1: OY, x2: mx, y2: my, stroke: C.fg, 'stroke-width': 5, 'stroke-linecap': 'round' }, s);
  const draad = AH.el('line', { stroke: C.muted, 'stroke-width': 2 }, s);
  AH.el('circle', { cx: OX, cy: OY - BOAT.ring * S, r: 4, fill: C.fg }, s);
  // stuurman (zit uit op de loefrand)
  const [hx, hy] = P([-HELM.x, 0.05]);
  AH.el('line', { x1: hx + 6, y1: hy, x2: hx - 34, y2: hy - 40, stroke: '#3d4b6b', 'stroke-width': 11, 'stroke-linecap': 'round' }, s);
  AH.el('circle', { cx: hx - 40, cy: hy - 48, r: 10, fill: '#3d4b6b' }, s);
  // bemanning in de trapeze
  const lijf = AH.el('line', { stroke: '#7b3fbf', 'stroke-width': 13, 'stroke-linecap': 'round' }, s);
  const hoofd = AH.el('circle', { r: 11, fill: '#7b3fbf' }, s);
  const cgDot = AH.el('circle', { r: 6, fill: C.kracht, stroke: '#fff', 'stroke-width': 2 }, s);
  const fz = AH.arrow(s, { color: C.kracht, width: 4, label: 'Fz', side: -1 });
  const armL = AH.el('line', { stroke: C.moment, 'stroke-width': 3 }, s);
  const armT = AH.text(s, 0, 0, 'arm', { fill: C.moment });
  AH.el('line', { x1: OX, y1: OY - 10, x2: OX, y2: OY + 120, stroke: C.muted, 'stroke-dasharray': '4 5' }, s);
  // zeilkracht en lateraalkracht: het hellend koppel
  const fzeil = AH.arrow(s, { color: C.kracht, width: 5, label: 'zeilkracht', side: -1 });
  const flat = AH.arrow(s, { color: '#0f7d7d', width: 5, label: 'lateraalkracht', side: 1 });
  AH.text(s, 40, 30, 'wind →', { fill: C.werkelijk, anchor: 'start' });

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
    AH.attr(lijf, { x1: vx, y1: vy, x2: kx, y2: ky });
    AH.attr(hoofd, { cx: kx - 8 * Math.cos(t), cy: ky + 8 * Math.sin(t) });
    AH.attr(draad, { x1: OX, y1: OY - BOAT.ring * S, x2: ax, y2: ay });
    AH.attr(cgDot, { cx, cy });
    fz.set([cx, cy], [cx, cy + 58]);
    const yArm = OY + 78;
    AH.attr(armL, { x1: cx, y1: yArm, x2: OX, y2: yArm });
    AH.attr(armT, { x: (cx + OX) / 2, y: yArm + 14 });

    const armB = -cg[0];
    const mOp = CREW.m * g * armB + HELM.m * g * HELM.x;
    const v = 1.3 * wind.value * 0.5144;   // aan de wind: schijnbare wind ± 1,3 × werkelijke wind
    const F = 0.5 * RHO * ZEIL.A * ZEIL.C * v * v;
    const mHel = F * ZEIL.arm;
    const kz = Math.min(150, F * 0.25);
    fzeil.set(P([0, 2.4]), [OX + kz, OY - 2.4 * S]);
    flat.set(P([0, -1.0]), [OX - kz, OY + 1.0 * S]);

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
