/*
 * Het blauwe bord (#blauwbord, hoofdstuk Vaarregels). Aangepaste kopie van Zeilnerd 2.3 (js/r2-3.js):
 * zelfde animatie, met de tekeningen en kleuren die daar uit js/regels.js komen hier in het bestand.
 * Je kijkt van boven op een rivier. Een groot schip wil naar een haven aan zijn bakboordzijde, dwars
 * over jouw koers, en vraagt met het blauwe bord om stuurboord langs stuurboord (art. 6.04a).
 * Vereenvoudigd en niet op schaal.
 */
AH.viz('blauwbord', ({ stage, controls }) => {
  const { V } = AH;
  const C = { ...AH.C, white: '#ffffff', land: '#cfe3b4', bprBlue: '#3aa0e0', lightWhite: '#fff3a6', lightRed: '#ff4d4d',
    lightGreen: '#2fd36b', nightSky: '#0e2240', nightText: '#c9d6ee', border: '#d6deea', ship: '#6b7280', cargo: '#b9925f' };
  const art = (nr) => `<a class="art" href="https://wetten.overheid.nl/BWBR0003628/2026-06-17/0#DeelI_Hoofdstuk6_AfdelingII_Artikel${nr.split(' ')[0]}" target="_blank" rel="noopener">art. ${nr}</a>`;
  // Boom angle for wind from the north: boom to the side away from the wind.
  const boomFor = (heading) => {
    const rel = AH.angDiff(0, heading), a = Math.abs(rel);
    if (a < 40) return 0;
    const out = AH.clamp(a / 2 - 8, 12, 85);
    return rel > 0 || rel === -180 ? -out : out;
  };
  const posed = (g, api) => Object.assign(api, { el: g, pose(p, h) { AH.attr(g, { transform: `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${h.toFixed(1)})` }); return api; } });
  function bigShip(parent, len) {
    const g = AH.el('g', {}, parent);
    const P = (list) => AH.pathD(list.map(([x, y]) => [x * len, y * len]), true);
    const line = { stroke: C.hullLine, 'stroke-width': 1.5, 'stroke-linejoin': 'round' };
    const hb = 0.06;
    AH.el('path', { d: P([[0, -0.5], [hb * 0.5, -0.47], [hb, -0.4], [hb, 0.49], [hb - 0.01, 0.5], [-hb + 0.01, 0.5], [-hb, 0.49], [-hb, -0.4], [-hb * 0.5, -0.47]]), fill: C.ship, ...line }, g);
    AH.el('path', { d: P([[-hb + 0.012, -0.38], [hb - 0.012, -0.38], [hb - 0.012, 0.3], [-hb + 0.012, 0.3]]), fill: C.cargo }, g);
    AH.el('rect', { x: -(hb - 0.015) * len, y: 0.36 * len, width: 2 * (hb - 0.015) * len, height: 0.08 * len, fill: C.white, stroke: C.hullLine, 'stroke-width': 1 }, g);
    return posed(g, {});
  }
  function sailBoat(parent, len) {
    const g = AH.el('g', {}, parent);
    const b = AH.boatTop(AH.el('g', {}, g), { s: len / AH.BOAT.length });
    return posed(g, { sail(boom) { b.set({ sail: boom, bulge: 0.35, jib: boom * 0.85, lee: boom === 0 ? 1 : null }); return this; } });
  }
  // Breed, en smal voor een telefoon. haven = midden van de havenmond, len = lengte van het grote schip.
  const LAYOUTS = {
    breed: { W: 640, len: 230, haven: 180, mond: 30, jij: [40, 620], schip: [760, 300], kaartX: 400 },
    smal: { W: 380, len: 165, haven: 96, mond: 27, jij: [24, 360], schip: [480, 210], kaartX: 146 },
  };
  let L = LAYOUTS.breed, W = L.W;
  const H = 346, TOP = 36, BOT = 264;
  const T = 8;

  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Een rivier van boven, met een groot schip dat het blauwe bord toont' });
  let water, land, havenTxt, midLine, ship, you, bordG, flits, night, youLbl, shipLbl, inset;
  function maak(smal) {
    L = LAYOUTS[smal ? 'smal' : 'breed'];
    W = L.W;
    stage.classList.toggle('smal', smal);
    s.textContent = '';
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    water = AH.el('rect', { width: W, height: H, fill: C.water }, s);
    land = AH.el('path', { d: `M0 0H${W}V${TOP}H0Z M0 ${BOT}H${L.haven - L.mond}V${H}H0Z M${L.haven + L.mond} ${BOT}H${W}V${H}H${L.haven + L.mond}Z`, fill: C.land }, s);
    midLine = AH.el('line', { x1: 0, x2: W, y1: (TOP + BOT) / 2, y2: (TOP + BOT) / 2, stroke: C.white, 'stroke-width': 2, 'stroke-dasharray': '10 10', opacity: 0.7 }, s);
    const ships = AH.el('g', {}, s);
    ship = bigShip(ships, L.len);
    you = sailBoat(ships, 40);
    // The board and the light stand on the starboard side of the wheelhouse.
    bordG = AH.el('g', {}, ships);
    AH.el('rect', { x: -9, y: -9, width: 18, height: 18, fill: C.bprBlue, stroke: C.white, 'stroke-width': 2.5 }, bordG);
    AH.el('rect', { x: -9, y: -9, width: 18, height: 18, fill: 'none', stroke: C.hullLine, 'stroke-width': 1 }, bordG);
    flits = AH.el('circle', { r: 5, fill: C.white, stroke: C.hullLine, 'stroke-width': 1 }, ships);
    night = AH.el('g', {}, ships);
    havenTxt = AH.text(s, L.haven - L.mond - 6, H - 40, 'haven', { cls: 'lbl small', fill: C.fg, anchor: 'end' });
    youLbl = AH.text(s, 0, 0, 'jij', { fill: C.title });
    shipLbl = AH.text(s, 0, 0, 'groot schip', { fill: C.fg });
    // Inset, on the bank: what the board looks like from close by.
    inset = AH.el('g', { transform: `translate(${L.kaartX} ${H - 8})` }, s);
  }

  const mode = AH.choice(controls, { label: 'Het grote schip', value: 'bord', options: [{ value: 'bord', label: 'toont het blauwe bord' }, { value: 'geen', label: 'toont niets' }] });
  const tijd = AH.choice(controls, { label: 'Tijd', value: 'dag', options: [{ value: 'dag', label: 'overdag' }, { value: 'nacht', label: "'s nachts" }] });
  const verdict = AH.htmlEl('div', { class: 'quiz-fb open', 'aria-live': 'polite' }, controls);
  AH.button(controls, { label: 'Opnieuw afspelen', secondary: true, onClick: () => { t = 0; } });

  const smooth = (x) => { const k = AH.clamp(x, 0, 1); return k * k * (3 - 2 * k); };
  // Positions over time (0..1 of the run).
  function at(u) {
    const bord = mode.value === 'bord';
    // You: along the bottom half (your starboard side), or to the top half when asked.
    const yy = bord ? AH.lerp(222, 78, smooth((u - 0.04) / 0.24)) : 222;
    const yp = [AH.lerp(L.jij[0], L.jij[1], u), yy];
    const yh = 90 - (bord && u > 0.04 && u < 0.28 ? 35 * Math.sin(Math.PI * (u - 0.04) / 0.24) : 0);
    // The ship: keeps to its starboard side (top), or crosses to the harbour.
    let sp, sh;
    if (!bord) { sp = [AH.lerp(L.schip[0], -0.61 * L.len, u), 104]; sh = 270; }
    else {
      const k = smooth((u - 0.25) / 0.5);
      const x = AH.lerp(L.schip[0], L.schip[1], Math.min(1, u / 0.7));
      const y = AH.lerp(104, 196, k);
      sp = [x, y];
      sh = 270 - 32 * Math.sin(Math.PI * AH.clamp((u - 0.25) / 0.5, 0, 1));
      if (u > 0.7) { const q = smooth((u - 0.7) / 0.3); sp = [AH.lerp(L.schip[1], L.haven, q), AH.lerp(196, 330, q)]; sh = 270 - 90 * q; }
    }
    return { yp, yh, sp, sh };
  }

  function drawInset() {
    inset.textContent = '';
    if (mode.value !== 'bord') return;
    const dark = tijd.value === 'nacht';
    AH.el('rect', { x: 0, y: -64, width: 226, height: 64, rx: 8, fill: dark ? C.nightSky : C.white, stroke: C.border }, inset);
    if (!dark) {
      AH.el('rect', { x: 14, y: -56, width: 40, height: 40, fill: C.bprBlue, stroke: C.white, 'stroke-width': 5 }, inset);
      AH.el('rect', { x: 11.5, y: -58.5, width: 45, height: 45, fill: 'none', stroke: C.hullLine, 'stroke-width': 1 }, inset);
    }
    AH.el('circle', { cx: dark ? 34 : 80, cy: -36, r: 9, fill: C.lightWhite, stroke: dark ? 'none' : C.hullLine }, inset).classList.add('flits');
    const regels = dark ? ['wit', 'flikkerlicht'] : ['blauw bord +', 'flikkerlicht'];
    regels.forEach((r, i) => { const t1 = AH.text(inset, dark ? 60 : 104, -42 + i * 20, r, { cls: 'lbl small', fill: dark ? C.white : C.fg, anchor: 'start' }); if (dark) t1.style.stroke = 'none'; });
  }

  function text() {
    const bord = mode.value === 'bord';
    verdict.innerHTML = bord
      ? `Het grote schip wil naar de haven aan zijn bakboordzijde, dwars over jouw koers. Met het blauwe bord en het witte flikkerlicht aan stuurboord vraagt het: <b>stuurboord langs stuurboord</b>. ${art('6.04a lid 2')}<p>Jij geeft voorrang, het liefst door naar de andere kant van het water te gaan. ${art('6.04a lid 4')} Begrijpt het schip niet dat je het snapt, dan geeft het twee korte stoten. ${art('6.04a lid 5')}</p>`
      : `Geen bord: elk schip houdt zijn stuurboordzijde. Jullie passeren bakboord langs bakboord. ${art('6.04 lid 2')}`;
  }

  let t = 0;
  function frame(dt) {
    // Without motion: one still picture halfway, with both ships in view.
    t = AH.reduceMotion ? 0.45 : (t + dt / T) % 1.12;
    const u = Math.min(1, t);
    const p = at(u);
    const dark = tijd.value === 'nacht';
    you.pose(p.yp, p.yh).sail(boomFor(p.yh));
    ship.pose(p.sp, p.sh);
    // Starboard side of the wheelhouse, near the stern: x to starboard, aft of the middle.
    const side = V.rot([0.0957 * L.len, 0.417 * L.len], p.sh);
    const bp = V.add(p.sp, side);
    const on = mode.value === 'bord' && Math.floor(t * T * 2.2) % 2 === 0;
    bordG.style.display = mode.value === 'bord' && !dark ? '' : 'none';
    AH.attr(bordG, { transform: `translate(${bp[0].toFixed(1)} ${bp[1].toFixed(1)})` });
    flits.style.display = mode.value === 'bord' ? '' : 'none';
    const fp = V.add(p.sp, V.rot([0.0957 * L.len, 0.417 * L.len - 22], p.sh));
    AH.attr(flits, { cx: fp[0], cy: fp[1], fill: on ? C.lightWhite : '#66708a', r: on ? 7 : 5 });
    inset.querySelectorAll('.flits').forEach((e) => e.setAttribute('fill', on ? C.lightWhite : '#66708a'));
    // At night: the lights of both ships, as seen from above.
    night.textContent = '';
    if (dark) {
      const pts = [[0, -0.5 * L.len, C.lightWhite], [-6, 0.39 * L.len, C.lightRed], [6, 0.39 * L.len, C.lightGreen], [0, 0.5 * L.len, C.lightWhite]];
      for (const [x, y, c] of pts) { const q = V.add(p.sp, V.rot([x, y], p.sh)); AH.el('circle', { cx: q[0], cy: q[1], r: 4, fill: c }, night); }
      for (const [x, y, c] of [[-3, -14, C.lightRed], [3, -14, C.lightGreen], [0, 16, C.lightWhite]]) { const q = V.add(p.yp, V.rot([x, y], p.yh)); AH.el('circle', { cx: q[0], cy: q[1], r: 3, fill: c }, night); }
    }
    AH.attr(youLbl, { x: p.yp[0], y: p.yp[1] - 28 });
    // Vaart het schip schuin, dan staat de naam rechts eronder: daar is het water vrij.
    const schuin = mode.value === 'bord';
    AH.attr(shipLbl, { x: AH.clamp(p.sp[0] + (schuin ? 60 : 0), 60, W - 52), y: AH.clamp(p.sp[1] + (schuin ? 42 : -28), 50, BOT - 16) });
    water.setAttribute('fill', dark ? '#123056' : C.water);
    land.setAttribute('fill', dark ? '#1d3a2a' : C.land);
    ship.el.style.opacity = dark ? 0.35 : 1;
    you.el.style.opacity = dark ? 0.35 : 1;
    midLine.style.opacity = dark ? 0.2 : 0.7;
    havenTxt.setAttribute('fill', dark ? C.nightText : C.fg);
    havenTxt.style.stroke = dark ? 'none' : '';
  }
  [mode, tijd].forEach((c) => c.on(() => { t = 0; drawInset(); text(); frame(0); }));
  text();
  let nu = null;
  const kijk = () => {
    const smal = !!(stage.clientWidth && stage.clientWidth < 560);
    if (smal === nu) return;
    nu = smal; maak(smal); drawInset(); frame(0);
  };
  kijk();
  new ResizeObserver(kijk).observe(stage);
  AH.loop(stage, frame);
});
