/*
 * 9.3 Zeilvorm in de wind: is this shape good for this wind? The same ropes as 9.2, now
 * with wind and course. Per height the flow (goed, klappert, overtrokken) and the
 * tell-tales; meters for speed, helling and roeruitslag. No advice: you read the sails and
 * the meters yourself. Aan de wind the helmsman steers on the tell-tales of the fok, so the
 * angle to the wind follows from your trim and the speed towards the wind (VMG) counts.
 * With "vlagen" a gust comes and goes.
 */
AH.viz('v9-3', ({ root, stage, controls }) => {
  const { C } = AH;
  const boat = AHZ.boat;
  const P = boat.P;
  const view = AHZ.view(stage, { boat, mode: 'flow' });

  const windC = AH.choice(controls, { label: 'Wind', value: 'licht', options: Object.entries(AHZ.WINDS).map(([k, w]) => ({ value: k, label: `${w.name} ${w.tws10} kn` })) });
  const gustT = AH.toggle(controls, { label: `Met vlagen (+${AHZ.GUST} kn)` });
  const courseC = AH.choice(controls, { label: 'Koers', value: 'aandewind', options: Object.entries(AHZ.COURSES).map(([k, c]) => ({ value: k, label: c.name })) });
  const info = AH.readouts(controls);
  const rWind = info.add('Werkelijke wind', C.werkelijk);
  const rSpeed = info.add('Bootsnelheid', C.vaart);
  const rAngle = info.add('Hoek met de wind');
  const rVmg = info.add('Snelheid naar de wind', C.vaart);
  const mPerf = AHZ.meter(controls, { label: 'Snelheid', color: C.vaart, max: 1, mark: 1, markLabel: 'beste trim' });
  const mHeel = AHZ.meter(controls, { label: 'Hellend koppel', color: C.moment, max: P.rmMax * 1.8, mark: P.rmMax, markLabel: 'max bemanning' });
  const mRudder = AHZ.meter(controls, { label: 'Roeruitslag (schatting)', color: C.lp || '#0f7d7d', max: 15 });
  const ropes = AHZ.ropes(controls, boat, () => update(), { chips: false });
  ropes.set(Object.fromEntries(boat.ropes.map((r) => [r.key, r.windStart])));
  const angleT = AH.toggle(controls, { label: 'Toon de aanstroomhoek', onInput: () => update() });
  AH.legend(controls, [[AHZ.STATE.goed.color, 'goed'], [AHZ.STATE.klappert.color, 'klappert'], [AHZ.STATE.overtrokken.color, 'overtrokken'], ['#e8178a', 'tell-tale'], [C.schijn, 'schijnbare wind']]);

  // Gusts: a vlaag builds up, stays a moment and fades, every 9 seconds.
  const CYCLE = 9;
  const gustAt = (t) => {
    const u = (t % CYCLE) / CYCLE;
    const up = AH.clamp((u - 0.2) / 0.15, 0, 1), down = AH.clamp((0.75 - u) / 0.15, 0, 1);
    const k = Math.min(up, down);
    return k * k * (3 - 2 * k);
  };

  let ev = null, gust = 0, time = 0;

  function update() {
    gust = gustT.value ? AHZ.GUST * gustAt(time) : 0;
    ev = AHZ.evaluate(boat, ropes.values(), { wind: windC.value, course: courseC.value, gust });
    view.set({ shape: ev.shape, flow: ev, showAngle: angleT.value });
    const w = AHZ.WINDS[windC.value];
    rWind.set(`${Math.round(w.tws10 + gust)} kn${gust > 0.5 ? ' (vlaag)' : ''}`);
    rSpeed.set(`${AH.fmt(ev.bs, 1)} kn`);
    const steer = AHZ.COURSES[courseC.value].steer;
    rAngle.set(`${Math.round(ev.twa)}°`);
    rVmg.set(steer ? `${AH.fmt(ev.vmg, 1)} kn` : '–');
    // Speed compared with the best trim for this wind and course (aan de wind the speed
    // towards the wind), in a vlaag the best trim for that vlaag (per whole knot, in between
    // interpolated). The best trim is 100%.
    const g0 = Math.floor(gust), bestAt = (g) => AHZ.best(boat, windC.value, courseC.value, g).perf;
    const bestPerf = g0 >= AHZ.GUST ? bestAt(g0) : AH.lerp(bestAt(g0), bestAt(g0 + 1), gust - g0);
    const frac = AH.clamp(ev.perf / bestPerf, 0, 1);
    mPerf.label(steer ? 'Snelheid naar de wind (VMG)' : 'Bootsnelheid');
    mPerf.set(frac, `${Math.round(frac * 100)}%`);
    mHeel.set(ev.heel, `${Math.round(ev.heel / 10) * 10} Nm`, ev.heelRatio > 1.02 ? C.kracht : C.moment);
    const rud = ev.rudder;
    mRudder.set(Math.abs(rud), `${Math.round(Math.abs(rud))}° ${rud >= 0.5 ? 'loefgierig' : rud <= -0.5 ? 'lijgierig' : ''}`);
  }

  windC.on(update);
  courseC.on(update);
  gustT.on(update);
  update();
  let acc = 0;
  AH.loop(root, (dt) => {
    time += dt;
    if (gustT.value) {
      acc += dt;
      if (acc > 0.15) { acc = 0; update(); }
    }
    if (!AH.reduceMotion) view.draw(dt);
  });
});
