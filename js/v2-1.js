/* 2.1 Schijnbare wind: werkelijke wind + vaartwind = schijnbare wind, seen from above. */
AH.viz('v2-1', ({ root, stage, controls }) => {
  const { C, V } = AH;
  const PX = 8.5;          // pixels per knot
  const S = 34;            // pixels per metre for the boat
  const O = [0, 80];       // boat position, low in the picture so the arrows have room
  const s = AH.svg(stage, { viewBox: [-260, -260, 520, 520], label: 'Bovenaanzicht van de boot met de werkelijke wind, de vaartwind en de schijnbare wind' });
  AH.el('rect', { x: -260, y: -260, width: 520, height: 520, fill: C.water }, s);
  // The boat stays in place: the water streams past it, the air moves with the schijnbare wind.
  const water = AH.waterMarks(s, { box: [-260, -260, 520, 520], n: 40 });
  const streaks = AH.windStreaks(s, { box: [-260, -260, 520, 520], n: 40, color: C.schijn });

  // Where the wind comes from: always the top of the drawing.
  AH.text(s, 0, -240, 'wind', { fill: C.werkelijk, cls: 'lbl big' });

  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: S, type: AH.boatKey });
  const vane = AH.el('line', { stroke: C.schijn, 'stroke-width': 4, 'stroke-linecap': 'round' }, boatG);

  const arrows = AH.el('g', {}, s);
  const aTrue = AH.arrow(arrows, { color: C.werkelijk, width: 6, label: 'werkelijke wind' });
  const aBoat = AH.arrow(arrows, { color: C.vaart, width: 6, label: 'vaartwind' });
  const aApp = AH.arrow(arrows, { color: C.schijn, width: 6, label: 'schijnbare wind' });

  const heading = AH.slider(controls, { label: 'Koers t.o.v. de wind', min: -180, max: 180, step: 1, value: 50, fmt: (v) => `${Math.abs(v)}° ${v > 0 && v < 180 ? 'BB' : v < 0 ? 'SB' : ''}`.trim() });
  const tws = AH.slider(controls, { label: 'Werkelijke wind', min: 0, max: 25, step: 1, value: 12, fmt: (v) => `${v} kn` });
  const bs = AH.slider(controls, { label: 'Bootsnelheid', min: 0, max: 15, step: 0.5, value: 5, fmt: (v) => `${AH.fmt(v, 1)} kn` });
  // The boat of the site sets the speed (equilibrium of the model), unless you set it yourself.
  const BT = AHM.BOATS[AH.boatKey];
  const auto = AH.toggle(controls, { label: `Snelheid van de ${BT.name}`, value: true });
  function autoSpeed() {
    bs.disable(auto.value);
    if (!auto.value) return;
    const twa = Math.abs(heading.value);
    const e = tws.value > 0 && twa >= 30 ? AHM.equilibrium({ tws: tws.value * AHM.KN, twa, boat: BT.key }) : { bs: 0 };
    bs.value = Math.round(e.bs / AHM.KN * 2) / 2;
  }
  const out = AH.readouts(controls);
  const rApp = out.add('Schijnbare wind', C.schijn);
  const rAngle = out.add('Hoek met de boeg', C.schijn);
  const course = AH.verdict(controls);
  AH.legend(controls, [[C.werkelijk, 'werkelijke wind'], [C.vaart, 'vaartwind'], [C.schijn, 'schijnbare wind']]);

  function courseName(a) {
    if (a < 35) return 'In de wind: het zeil klappert.';
    if (a < 60) return 'Aan de wind.';
    if (a < 80) return 'Halve wind… bijna.';
    if (a < 110) return 'Halve wind.';
    if (a < 160) return 'Ruime wind.';
    return 'Voor de wind.';
  }

  let wind = [0, 0], flow = [0, 0], smal = false;

  function update() {
    const h = heading.value;                    // bearing of the bow; the wind comes from 0°
    const w = V.mul(V.dir(180), tws.value);     // air moves down the screen
    const v = V.mul(V.dir(h), bs.value);        // boat velocity
    const app = V.sub(w, v);                    // werkelijke wind + vaartwind
    wind = V.mul(app, PX * 2.2);
    flow = V.mul(v, -PX * 2.2);

    // Boat, with sails trimmed to the apparent wind.
    const appFrom = V.bearing(V.mul(app, -1));
    const awa = AH.angDiff(appFrom, h);         // + = from starboard
    const a = Math.abs(awa);
    const boom = V.len(app) < 0.1 ? 0 : AH.clamp(a < 25 ? 0 : AHM.bestBoom(a), 0, 85);
    const side = awa > 0 ? -1 : 1;              // boom to leeward
    boat.pose(O, h).set({ sail: side * boom, jib: side * Math.min(boom * 0.8, 70), bulge: a < 25 ? 0.05 : 0.3, lee: side });

    // Wind vane on the mast top shows the apparent wind.
    const mast = V.add(O, V.rot([0, AH.BOAT.mastY * S], h));
    const vaneEnd = V.add(mast, V.mul(V.norm(app), 26));
    AH.attr(vane, { x1: mast[0], y1: mast[1], x2: vaneEnd[0], y2: vaneEnd[1] });
    vane.style.display = V.len(app) < 0.1 ? 'none' : '';

    // Head to tail, all ending at the mast: werkelijke wind, then vaartwind.
    const end = mast;
    const startApp = V.sub(end, V.mul(app, PX));
    const mid = V.add(startApp, V.mul(w, PX));
    aTrue.set(startApp, mid);
    aBoat.set(mid, end);
    aApp.set(startApp, end);
    // Labels on the outside of the triangle, at different places so they do not overlap.
    const k = V.cross(V.sub(mid, startApp), V.sub(end, startApp)) > 0 ? 1 : -1;
    aTrue.place(0.45, k);
    aBoat.place(0.5, k);
    aApp.place(0.3, -k);
    if (smal) AH.uiteen([aApp, aTrue, aBoat].map((a) => a.el.querySelector('text')), [-260, -260, 520, 520], [[-30, -256, 60, 30], [-248, 186, 132, 60]]);

    rApp.set(V.len(app) < 0.05 ? 'windstil' : `${AH.fmt(V.len(app), 1)} kn`);
    rAngle.set(V.len(app) < 0.05 ? '–' : `${Math.round(a)}°`);
    course.set(courseName(Math.abs(h)), Math.abs(h) < 35 ? 'bad' : '');
  }

  [heading, tws].forEach((c) => c.on(() => { autoSpeed(); update(); }));
  bs.on(update);
  auto.on(() => { autoSpeed(); update(); });
  autoSpeed();
  update();

  const key = AH.flowKey(s, -244, 214, { air: C.schijn, airLabel: 'lucht' });
  AH.indeling(stage, (n) => { smal = n; AH.attr(key, { transform: n ? 'translate(-240 206) scale(1.3)' : 'translate(-244 214)' }); update(); });
  const tick = (dt) => { streaks.update(dt, wind); water.update(dt, flow); };
  if (!AH.reduceMotion) AH.loop(root, tick);
  else tick(0);
});
