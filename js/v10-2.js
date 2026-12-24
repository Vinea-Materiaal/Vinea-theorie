/*
 * 10.2 Startsimulator. Start a race: be on the line at the gun, at full speed, at the good end.
 * Three controls: the rudder (a slider: where it stands is the rudder angle, as fast as you
 * move it) and a sheet for the fok and one for the grootzeil. A sheet sets the boom angle of
 * its sail, from loose (90°) to as tight as it goes (AHM.P.minBoom). The best trim is the one
 * with the most drive on the course you sail (AHW.bestTrim); it moves when you change course,
 * so you trim as you steer. Easing or tightening one sail turns the boat: the fok pulls the
 * bow away from the wind, the grootzeil the stern (as in 7.1).
 *
 * The boat and its sail forces come from wedstrijd.js (AHW.SITE): the boat of the site (the
 * Laser Vago, the Polyvalk or the Topaz 16) in the matige wind of zeilvorm.js. A heavier or
 * longer boat turns slower and carries its speed longer; the Topaz has no zwaard, so it
 * drifts more when it is slow.
 *
 * Three motions in the boat frame (x forward, y to starboard), each with its own mass:
 * surge v, sway u (the zwaard holds the boat when it has speed) and yaw r. The rudder is a
 * small wing: its force follows from the water flowing past the blade, which includes the
 * turning of the boat and the swing of the blade itself. So swinging the rudder out fast
 * brakes hard, swinging it back pushes the boat forward, and wriggling it (wrikken) moves a
 * boat that lies still. Turned too far, the flow lets go and the rudder only brakes.
 * World in metres: x to the right, y down (downwind when the wind comes from the top).
 * Headings and the wind direction are bearings (0 = up, clockwise).
 */
AH.viz('v10-2', ({ root, stage, controls }) => {
  const { C, V, RAD } = AH;
  const TWS = AHW.tws('matig');                  // werkelijke wind at the height of the sails, m/s
  const B = AHW.SITE;
  const MX = B.mass;                            // mass plus the water that moves along
  const MY = B.mass / 1.1 * 1.8;                // sideways more water moves along
  const LEN = Math.pow(B.length / 4.2, 2);      // a longer boat turns slower
  const IZ = 450 * B.mass / AHW.MX * LEN;       // moment of inertia around the vertical, kg m²
  const YAW_DAMP = B.area * LEN * (B.cat ? 1.5 : 1);   // the water resists turning (scaled from the Vago); two hulls more
  const LR = { vago: 2.1, polyvalk: 3.0, topaz: 2.2 }[B.key];   // lateraalpunt to the rudder, m
  const RUDDER_AREA = AHM.P.rudderArea * B.area;   // a bigger boat has a bigger rudder (the Topaz two)
  const RB = 0.18;                              // rudder pivot to the middle of the blade, m
  const CHORD = 0.25;                           // width of the rudder blade, m
  const RUDDER_MAX = 45;                        // deg
  const RUDDER_RATE = 600;                      // deg/s: the fastest a hand moves the tiller
  const PIN = [-50, 0];             // the buoy at the left end of the line
  const SHIP = [51, 0];             // the end of the line at the startschip
  const X0 = -70, X1 = 80, Y0 = -35, Y1 = 80;
  const PX = 6;                     // pixels per metre
  const W_PX = (X1 - X0) * PX, H_PX = (Y1 - Y0) * PX;
  const toMap = (p) => [(p[0] - X0) * PX, (p[1] - Y0) * PX];
  // Op een telefoon een uitsnede: de hele lijn en ± 45 m eronder. Hij schuift mee als de boot bij de rand komt.
  const SMAL = matchMedia('(max-width: 860px)').matches;
  const VIEW_W = SMAL ? 708 : W_PX, VIEW_H = SMAL ? 462 : H_PX;
  const VIEW0 = SMAL ? toMap([-58.5, -31]) : [0, 0];
  const START = { x: -15, y: 35, h: 90, v: 1.5 };
  const AFTER = 10;                 // s after the gun at which the start is measured
  const GIVE_UP = 60;               // s after the gun: not started

  /* ---------- Physics ---------- */

  const sails = (twa, v) => B.sailsAt(TWS, twa, v, boomOf(mainSl.value), boomOf(jibSl.value));
  const resistance = B.resistance;

  // Sideways: the zwaard works like a wing (grows with speed), plus the plain drag of hull and zwaard.
  const sideResistance = (v, u) => B.area * (1160 * B.grip * Math.abs(v) * u + 700 * u * Math.abs(u));

  /*
   * The rudder blade at speed v, yaw rate r (deg/s), rudder angle d (deg, + = blade to
   * starboard, the boat turns to starboard) swinging at dd (deg/s). The water meets the blade
   * from ahead, from the side when the stern swings round, and from the swing of the blade.
   * The leeway of the boat itself is left out: the zwaard straightens the flow behind it.
   * The lift does not appear at once (Wagner): half of it right away, the rest builds up
   * while the blade travels about two chords. So wriggling the rudder fast brakes more than
   * it pushes, as on the water. `lag` keeps that state between steps.
   * Returns the force on the boat in the boat frame (N).
   */
  function rudder(v, r, d, dd, lag, dt) {
    const sn = Math.sin(d * RAD), cs = Math.cos(d * RAD), w = dd * RAD * RB;
    const blade = [v + w * sn, -r * RAD * LR + w * cs];
    const W = [-blade[0], -blade[1]], sp = V.len(W);
    if (sp < 1e-4) { lag.cl = 0; return { fx: 0, fy: 0, stalled: false }; }
    const chord = [-cs, sn];
    const alpha = Math.atan2(V.cross(chord, W), V.dot(chord, W)) / RAD;
    const k = AHM.foilCoeffs(alpha, 2.5);
    const tau = AH.clamp(2 * CHORD / sp, 0.005, 0.5);
    lag.cl += (k.cl - lag.cl) * Math.min(1, dt / tau);
    const cl = 0.5 * k.cl + 0.5 * lag.cl;
    const q = 0.5 * AHM.RHO_WATER * sp * sp * RUDDER_AREA;
    const wh = [W[0] / sp, W[1] / sp], n = [-wh[1], wh[0]];
    return { fx: q * (cl * n[0] + k.cd * wh[0]), fy: q * (cl * n[1] + k.cd * wh[1]), stalled: k.stalled };
  }

  // Best course aan de wind with both sails at perfect.
  const POLAR = B.polar(TWS).up;

  /* ---------- Map ---------- */
  const s = AH.svg(stage, { viewBox: [...VIEW0, VIEW_W, VIEW_H], label: 'De startlijn van boven: links de boei, rechts het startschip, met jouw boot eronder' });
  s.classList.add('start-map');
  AH.el('rect', { x: 0, y: 0, width: W_PX, height: H_PX, fill: C.water }, s);
  const streaks = AH.windStreaks(s, { box: [0, 0, W_PX, H_PX], n: 40, color: C.werkelijk });
  // Upwind of the line: the course side.
  const courseSide = AH.el('polygon', { fill: '#ffffff', opacity: 0.18 }, s);
  const lineEl = AH.el('line', { stroke: C.hullLine, 'stroke-width': 2.5, 'stroke-dasharray': '10 7' }, s);
  AH.attr(lineEl, { x1: toMap(PIN)[0], y1: toMap(PIN)[1], x2: toMap(SHIP)[0], y2: toMap(SHIP)[1] });
  // The buoy and the startschip (bow into the wind, at anchor).
  AH.el('circle', { cx: toMap(PIN)[0], cy: toMap(PIN)[1], r: 9, fill: '#ff8c1a', stroke: C.hullLine, 'stroke-width': 2 }, s);
  AH.text(s, toMap(PIN)[0], toMap(PIN)[1] + (SMAL ? 30 : 26), 'boei', { cls: 'lbl' });
  const shipG = AH.el('g', {}, s);
  const SHIP_HULL = [[0, -8], [2.2, -4], [2.2, 6], [-2.2, 6], [-2.2, -4]];
  const shipPath = AH.el('path', { fill: '#ffffff', stroke: C.hullLine, 'stroke-width': 2 }, shipG);
  AH.el('rect', { x: -1.2 * PX, y: -1 * PX, width: 2.4 * PX, height: 3.5 * PX, fill: '#c9d3df', stroke: C.hullLine, 'stroke-width': 1.5 }, shipG);
  const shipLbl = AH.text(s, 0, 0, 'startschip', { cls: 'lbl', anchor: SMAL ? 'end' : 'start' });
  const trail = AH.el('polyline', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8 }, s);
  const aimLine = AH.el('line', { stroke: C.fg, 'stroke-width': 2, 'stroke-dasharray': '3 6', opacity: 0.7 }, s);
  const aimDot = AH.el('circle', { r: 7, stroke: '#fff', 'stroke-width': 2 }, s);
  const forceA = AH.arrow(s, { color: C.kracht, width: 4 });
  const boatG = AH.el('g', {}, s);
  const boat = AH.boatTop(boatG, { s: 12, crew: 2, type: B.key });     // drawn a bit larger than the map scale
  // Wat vast in beeld blijft als de uitsnede schuift.
  const vast = AH.el('g', {}, s);
  const windA = AH.arrow(vast, { color: C.werkelijk, width: 6, label: 'wind', side: 1 });
  AH.text(vast, VIEW_W / 2 + (SMAL ? 30 : 0), 20, '↑ bovenboei', { cls: 'lbl', fill: C.muted });
  const clock = AH.text(vast, 22, 44, '', { cls: 'clock', anchor: 'start', fill: C.fg });
  const banner = AH.el('g', { opacity: 0 }, vast);
  AH.el('rect', { x: VIEW_W / 2 - 300, y: VIEW_H * 0.62 - 34, width: 600, height: 68, rx: 14, fill: '#fff', stroke: C.title, 'stroke-width': 3 }, banner);
  const bannerTxt = AH.text(banner, VIEW_W / 2, VIEW_H * 0.62, '', { cls: 'lbl banner', fill: C.title });

  // De uitsnede: zo dicht mogelijk bij VIEW0, met de boot altijd minstens 8 m van de rand.
  function kijk(pos) {
    const rand = 8 * PX;
    const [x, y] = [[VIEW_W, W_PX], [VIEW_H, H_PX]].map(([v, max], i) =>
      AH.clamp(AH.clamp(VIEW0[i], pos[i] + rand - v, pos[i] - rand), 0, max - v));
    AH.attr(s, { viewBox: `${x.toFixed(1)} ${y.toFixed(1)} ${VIEW_W} ${VIEW_H}` });
    AH.attr(vast, { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
  }

  /* ---------- Controls ---------- */
  const btns = AH.htmlEl('div', { class: 'btns' }, AH.htmlEl('div', { class: 'ctl' }, controls));
  const startBtn = AH.button(btns, { label: 'Start', onClick: () => { if (game.state !== 'run') start(); } });
  AH.button(btns, { label: 'Opnieuw', secondary: true, onClick: reset });

  const rudderFmt = (v) => (Math.abs(v) < 0.5 ? 'recht' : `${Math.round(Math.abs(v))}° ${v < 0 ? 'links' : 'rechts'}`);
  const rudderSl = AH.slider(controls, { label: 'Roer (pijltjes ← →)', min: -RUDDER_MAX, max: RUDDER_MAX, step: 1, value: 0, fmt: rudderFmt });
  rudderSl.el.classList.add('roer');
  const scale = AH.htmlEl('span', { class: 'schaal', 'aria-hidden': 'true' }, rudderSl.el);
  ['◀ links', 'recht', 'rechts ▶'].forEach((t) => AH.htmlEl('span', { text: t }, scale));
  AH.button(AH.htmlEl('div', { class: 'btns' }, controls), { label: 'Roer recht', secondary: true, onClick: () => { rudderSl.value = 0; } });

  // A sheet slider runs from loose (left, boom at 90°) to tight (right, boom at MIN_BOOM).
  // A mark on the track shows the trim with the most drive on this course.
  const MIN_BOOM = AHM.P.minBoom;
  const boomOf = (v) => 90 - v;
  const sheetOf = (boom) => 90 - boom;
  const sheetFmt = (v) => `giek ${Math.round(boomOf(v))}°`;
  const sheet = (label) => {
    const sl = AH.slider(controls, { label, min: 0, max: 90 - MIN_BOOM, step: 1, value: 0, fmt: sheetFmt });
    sl.el.classList.add('schoot');
    sl.mark = AH.htmlEl('span', { class: 'optimaal', title: 'Meeste voortstuwing op deze koers' }, sl.el);
    const sc = AH.htmlEl('span', { class: 'schaal', 'aria-hidden': 'true' }, sl.el);
    AH.htmlEl('span', { text: '◀ vieren' }, sc);
    sl.state = AH.htmlEl('span', { class: 'stand' }, sc);
    AH.htmlEl('span', { text: 'aantrekken ▶' }, sc);
    return sl;
  };
  const jibSl = sheet('Fokkeschoot');
  const mainSl = sheet('Grootschoot');
  AH.htmlEl('p', { class: 'hint', text: 'Pijltjes ↑ ↓: beide schoten tegelijk. Het streepje is de stand met de meeste voortstuwing op deze koers.' }, controls);

  const side = AH.htmlEl('div', { class: 'ctl' }, controls);
  const out = AH.readouts(side);
  const rSpeed = out.add('Snelheid');
  const rLine = out.add('Afstand tot de lijn');
  const rRudder = out.add('Kracht op het roer', C.kracht);
  const verdict = AH.verdict(side);
  const score = AH.readouts(side);
  score.el.classList.add('score');
  const sTime = score.add('Tijd');
  const sSpeed = score.add('Snelheid');
  const sCourse = score.add('Koers');
  const sPlace = score.add('Plaats op de lijn');
  const sTotal = score.add('Achter een perfecte start');
  const sBest = score.add('Beste start');

  const lineC = AH.choice(controls, { label: 'Lijn', value: 'recht', options: [{ value: 'recht', label: 'Recht' }, { value: 'scheef', label: 'Scheef' }] });
  const lenC = AH.choice(controls, { label: 'Begin op', value: 120, options: [{ value: 60, label: '1 min' }, { value: 120, label: '2 min' }, { value: 300, label: '5 min' }] });
  const hardT = AH.toggle(controls, { label: 'Moeilijk: zonder hulplijn en afstand' });

  /* ---------- Game ---------- */
  let wind = 0;                     // where the wind comes from (bearing)
  const game = { state: 'ready' };

  const up = () => V.dir(wind);     // unit vector into the wind
  const lineSide = (p) => V.cross(V.sub(SHIP, PIN), V.sub(p, PIN));   // > 0 below (pre-start side), < 0 over the line
  const progress = (p) => V.dot(p, up());
  const MID = V.mul(V.add(PIN, SHIP), 0.5);
  const favEnd = () => (progress(PIN) > progress(SHIP) ? PIN : SHIP);
  const maxGain = () => Math.abs(progress(SHIP) - progress(PIN)) / 2;

  function newWind() {
    if (lineC.value === 'recht') wind = 0;
    else wind = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 9);
  }

  function reset() {
    newWind();
    Object.assign(game, {
      state: 'ready', t: -lenC.value, x: START.x, y: START.y, h: START.h, v: START.v, u: 0, r: 0, rudder: 0, F: null, lag: { cl: 0 },
      wind, trail: [], trailT: 0, ocs: false, cross: null, vGun: null, gunShown: false, hint: '',
    });
    const best = sheetOf(AHW.bestTrim(TWS, Math.abs(AH.angDiff(START.h, wind)), START.v));
    jibSl.value = best;
    mainSl.value = best;
    rudderSl.value = 0;
    startBtn.disabled = false;
    banner.setAttribute('opacity', 0);
    score.el.style.display = 'none';
    verdict.set('Druk op Start. Wees op het startschot bij de lijn, met volle snelheid aan de wind.');
    drawStatic();
    draw();
  }

  function start() {
    if (game.state !== 'ready') reset();
    game.state = 'run';
    startBtn.disabled = true;
    game.hint = '';
  }

  function step(dt) {
    if (!(dt > 0)) return;                 // the first frame has dt = 0: no rudder swing to compute
    const a = AH.angDiff(game.h, wind);   // > 0: wind over port, sails to starboard
    const twa = Math.abs(a), sd = a >= 0 ? 1 : -1;
    const f = sails(twa, game.v);
    // Rudder: follows the slider as fast as you move it (up to the speed of a hand).
    const target = rudderSl.value;
    const d0 = game.rudder;
    game.rudder += AH.clamp(target - game.rudder, -RUDDER_RATE * dt, RUDDER_RATE * dt);
    const R = rudder(game.v, game.r, game.rudder, (game.rudder - d0) / dt, game.lag, dt);
    game.F = R;
    const push = sd * f.side;             // wind over port: leeward is starboard
    // A boat that is nearly stopped is blown off the wind by the wind on the rig, until it lies
    // about across it. The hull resists turning, more so when it moves.
    const blowOff = twa < 80 ? sd * 60 * Math.max(0, 1 - Math.abs(game.v) / 0.7) : 0;
    const rr = game.r * RAD;
    const X = f.drive - resistance(game.v) + R.fx;
    const Y = push - sideResistance(game.v, game.u) + R.fy;
    const N = -LR * R.fy + sd * f.yaw - YAW_DAMP * (500 * Math.abs(game.v) * rr + 150 * rr * Math.abs(rr)) + blowOff * B.area;
    game.v += (X / MX + game.u * rr * MY / MX) * dt;
    game.u += (Y / MY - game.v * rr * MX / MY) * dt;
    game.r += N / IZ / RAD * dt;
    game.h = (game.h + game.r * dt + 360) % 360;
    const before = [game.x, game.y];
    const d = V.add(V.mul(V.dir(game.h), game.v), V.mul(V.dir(game.h + 90), game.u));
    game.x += d[0] * dt;
    game.y += d[1] * dt;
    const now = [game.x, game.y];
    const tPrev = game.t;
    game.t += dt;

    if (tPrev < 0 && game.t >= 0) gun();
    // Crossing the line upwards between the buoy and the startschip.
    if (game.t >= 0 && !game.cross && lineSide(before) > 0 && lineSide(now) <= 0) {
      const k = lineSide(before) / (lineSide(before) - lineSide(now));
      const c = V.lerp(before, now, k);
      const along = V.dot(V.sub(c, PIN), V.norm(V.sub(SHIP, PIN))) / V.len(V.sub(SHIP, PIN));
      if (along >= 0 && along <= 1 && !game.ocs) {
        game.cross = { t: tPrev + dt * k, p: c, twa, windzijde: AHW.tackOf(game.h, wind) };
        verdict.set('Gestart! Vaar door: over tien seconden wordt de start gemeten.', 'good');
      }
    }
    if (game.ocs && lineSide(now) > 0) {
      game.ocs = false;
      verdict.set('Je bent terug. Nu mag je starten.');
    }
    if (hits(now)) return fail('Je raakte de boei of het startschip.');
    if (game.x < X0 || game.x > X1 || game.y < Y0 || game.y > Y1) return fail('Buiten het startgebied.');
    if (game.cross && game.t >= Math.max(AFTER, game.cross.t)) return finish();
    if (game.t > GIVE_UP) return finish();
  }

  function hits(p) {
    if (V.len(V.sub(p, PIN)) < 2.2) return true;
    const q = V.sub(p, [SHIP[0] + 2.2, SHIP[1]]);
    return q[0] > -3.6 && q[0] < 3.6 && q[1] > -9 && q[1] < 7;
  }

  function gun() {
    game.vGun = game.v;
    if (lineSide([game.x, game.y]) <= 0) {
      game.ocs = true;
      verdict.set('Te vroeg! Je was over de lijn. Vaar terug tot onder de lijn en start opnieuw.', 'bad');
      showBanner('Te vroeg!');
    } else {
      showBanner('Start!');
      verdict.set('Start! Ga tussen de boei en het startschip over de lijn.');
    }
    game.gunShown = true;
    setTimeout(() => { if (game.state === 'run') banner.setAttribute('opacity', 0); }, 1500);
  }

  function fail(msg) {
    game.state = 'fail';
    startBtn.disabled = false;
    showBanner(msg);
    verdict.set(`${msg} Druk op Opnieuw.`, 'bad');
  }

  const bestKey = () => `ah-v10-2-best-${lineC.value}${B.key === 'vago' ? '' : '-' + B.key}`;   // per boat
  function loadBest() {
    try { const b = parseFloat(localStorage.getItem(bestKey())); return Number.isFinite(b) ? b : null; } catch (e) { return null; }
  }

  function finish() {
    game.state = 'done';
    startBtn.disabled = false;
    const c = game.cross;
    // Metres behind a perfect start: at the good end on the gun, at full speed, aan de wind.
    const perfect = progress(favEnd()) + POLAR.vmg * game.t;
    const behind = Math.max(0, perfect - progress([game.x, game.y]));
    score.el.style.display = '';
    if (!c) {
      sTime.set('niet gestart');
      sSpeed.set('–'); sCourse.set('–'); sPlace.set('–');
      sTotal.set(`${Math.round(behind)} m`);
      showBanner('Niet gestart');
      verdict.set('Je bent niet tussen de boei en het startschip over de lijn gegaan.', 'bad');
      sBest.set(fmtBest(loadBest()));
      return;
    }
    const late = c.t;
    const speed = game.vGun / POLAR.v;
    const gain = progress(c.p) - progress(MID), most = maxGain();
    const lost = { tijd: late * POLAR.vmg, plaats: most - gain };
    sTime.set(`${AH.fmt(late, 1)} s na het schot`);
    sSpeed.set(`${Math.round(Math.max(0, speed) * 100)}% op het schot`);
    const dTwa = c.twa - POLAR.twa;
    const course = Math.abs(dTwa) <= 8 ? 'aan de wind' : dTwa < 0 ? 'te hoog' : 'te ruim';
    sCourse.set(`${course}, wind van ${c.windzijde}`);
    sPlace.set(most < 0.5 ? 'lijn is recht' : `${gain >= 0 ? '+' : '−'}${AH.fmt(Math.abs(gain), 0)} m, best +${AH.fmt(most, 0)} m`);
    sTotal.set(`${Math.round(behind)} m`);
    const prev = loadBest();
    const record = prev === null || behind < prev;
    if (record) { try { localStorage.setItem(bestKey(), String(behind)); } catch (e) { /* no storage */ } }
    sBest.set(fmtBest(record ? behind : prev));
    showBanner(`${Math.round(behind)} m achter een perfecte start`);
    // One tip: where did you lose the most?
    let tip;
    if (behind < 4) tip = 'Een topstart!';
    else if (speed < 0.7) tip = 'Je had te weinig snelheid op het schot. Trek de schoten eerder aan en val iets af om snelheid te maken.';
    else if (lost.tijd >= lost.plaats) tip = `Je was ${AH.fmt(late, 1)} s te laat. Daarmee verloor je ongeveer ${Math.round(lost.tijd)} m.`;
    else tip = `Aan de kant van ${favEnd() === PIN ? 'de boei' : 'het startschip'} had je ${Math.round(lost.plaats)} m meer gewonnen.`;
    if (c.windzijde === 'bakboord') tip += ' Wind van bakboord en grootzeil rechts? Blijf vrij van boten met de wind van stuurboord (regel 10).';
    verdict.set((record ? 'Nieuwe beste start! ' : '') + tip, behind < 8 ? 'good' : null);
  }

  const fmtBest = (b) => (b === null ? '–' : `${Math.round(b)} m achter`);
  function showBanner(t) { bannerTxt.textContent = t; banner.setAttribute('opacity', 1); }

  /* ---------- Drawing ---------- */

  // core.js may draw positive sail angles to either side; find the sign that puts the boom to
  // starboard, and the side the belly goes to (as in 7.3).
  const SB = (() => {
    const g = AH.el('g');
    AH.boatTop(g, { s: 10 }).set({ sail: 30 });
    const l = g.querySelector('line[stroke-dasharray]');
    return l && +l.getAttribute('x2') < 0 ? -1 : 1;
  })();
  const LEE = (() => {
    const g = AH.el('g');
    AH.boatTop(g, { s: 10 }).set({ sail: SB * 20, lee: 1, bulge: 0.5 });
    const paths = g.querySelectorAll('path');
    const n = paths[paths.length - 1].getAttribute('d').replace(/[ML]/g, ' ').trim().split(/[\s,]+/).map(Number);
    return n[12] > (n[0] + n[24]) / 2 ? 1 : -1;
  })();

  // Things that only change with the wind.
  function drawStatic() {
    const shipAt = toMap([SHIP[0] + 2.2, SHIP[1]]);
    AH.attr(shipPath, { d: AH.pathD(SHIP_HULL.map((p) => V.mul(p, PX)), true) });
    AH.attr(shipG, { transform: `translate(${shipAt[0]} ${shipAt[1]}) rotate(${wind})` });
    AH.attr(shipLbl, SMAL ? { x: shipAt[0] + 30, y: shipAt[1] + 60 } : { x: shipAt[0] + 18, y: shipAt[1] + 4 });
    // The course side: the half of the map above the line (and its extensions).
    const dirL = V.norm(V.sub(SHIP, PIN));
    const far = 400;
    const a = V.sub(PIN, V.mul(dirL, far)), b = V.add(SHIP, V.mul(dirL, far));
    const n = V.mul(V.perp(dirL), -far);       // perp of (1,0) is (0,1): down, so minus is up
    AH.attr(courseSide, { points: AH.pts([a, b, V.add(b, n), V.add(a, n)].map(toMap)) });
    const c = [VIEW_W - 100, 70], d = V.dir(wind + 180);
    windA.set(V.sub(c, V.mul(d, 40)), V.add(c, V.mul(d, 40)));
  }

  // The mark for the best trim on each sheet, and how each sail stands.
  const STATE = { klappert: 'klappert', goed: 'trekt', overtrokken: 'te strak' };
  function drawSheets(twa, f) {
    const best = AHW.bestTrim(TWS, twa, game.v);
    const at = AH.clamp(sheetOf(best) / (90 - MIN_BOOM), 0, 1);
    [[jibSl, f.jib], [mainSl, f.main]].forEach(([sl, sf]) => {
      sl.mark.style.display = hardT.value ? 'none' : '';
      sl.mark.style.setProperty('--at', at);
      // Within 3° of the best trim the sail stands well, whatever the model calls it.
      const ok = Math.abs(sf.boom - best) <= 3;
      const t = ok ? 'goed' : sf.boom > best ? (sf.luff ? 'klappert' : 'te los') : 'te strak';
      sl.state.textContent = hardT.value ? STATE[sf.state] : t;
      sl.state.dataset.ok = ok;
    });
  }

  const clockText = (t) => {
    const s2 = Math.abs(t);
    const m = Math.floor(s2 / 60), sec = Math.floor(s2 % 60);
    return `${t < 0 ? '−' : '+'}${m}:${String(sec).padStart(2, '0')}`;
  };

  function draw() {
    const a = AH.angDiff(game.h, wind);
    const sd = a >= 0 ? 1 : -1;
    const twa = Math.abs(a);
    const f = sails(twa, game.v);
    const pos = toMap([game.x, game.y]);
    if (SMAL) kijk(pos);
    boat.pose(pos, game.h).set({ sail: SB * sd * f.main.boom, jib: SB * sd * f.jib.boom * 0.9, bulge: f.main.luff ? 0.03 : 0.25, lee: LEE * sd, rudder: game.rudder });
    const cx = (B.cat ? -1.0 : -0.55) * sd;        // crew on the windward side (hull)
    boat.crew([[cx, 0.9], [cx * (B.cat ? 1 : 0.9), B.cat ? 0.2 : 0.35]]);
    drawSheets(twa, f);
    AH.attr(trail, { points: AH.pts(game.trail.concat([pos])) });
    // Red arrow: the force of the water on the rudder blade.
    const F = game.F || { fx: 0, fy: 0 };
    const Fw = V.add(V.mul(V.dir(game.h), F.fx), V.mul(V.dir(game.h + 90), F.fy));
    const Fn = V.len(Fw);
    if (Fn > 20) {
      const at = boat.toParent([0, boat.stern + 0.3], pos, game.h);
      forceA.show(true).set(at, V.add(at, V.mul(Fw, Math.min(160, Fn / 6) / Fn)));
    } else forceA.show(false);
    rRudder.set(`${Math.round(Fn)} N`);
    // Helper: where you are on the gun if you sail on like this.
    const showAim = !hardT.value && game.t < 0 && game.state !== 'fail';
    if (showAim) {
      const vel = V.add(V.mul(V.dir(game.h), game.v), V.mul(V.dir(game.h + 90), game.u));
      const at = V.add([game.x, game.y], V.mul(vel, -game.t));
      const p = toMap(at);
      const over = lineSide(at) <= 0;
      AH.attr(aimLine, { x1: pos[0], y1: pos[1], x2: p[0], y2: p[1] });
      AH.attr(aimDot, { cx: p[0], cy: p[1], fill: over ? C.kracht : C.vaart });
    }
    aimLine.style.display = aimDot.style.display = showAim ? '' : 'none';
    clock.textContent = clockText(game.t);
    AH.attr(clock, { fill: game.t < 0 && game.t > -10 ? C.kracht : C.fg });
    rSpeed.set(`${AH.fmt(game.v / AHM.KN, 1)} kn`);
    const dist = lineSide([game.x, game.y]) / V.len(V.sub(SHIP, PIN));
    rLine.set(hardT.value ? '–' : `${Math.round(Math.abs(dist))} m ${dist > 0 ? 'eronder' : 'erboven'}`);
    if (game.state === 'run' && game.t < 0) {
      const hint = f.main.luff && f.jib.luff && Math.abs(game.v) < 0.6 ? 'De zeilen klapperen en de boot ligt stil. Zonder snelheid stuurt het roer bijna niet.'
        : game.t > -12 ? 'Bijna! Trek de schoten aan en maak snelheid.'
          : 'Zoek je plek op de lijn. Vier de schoten om af te remmen.';
      if (hint !== game.hint) { game.hint = hint; verdict.set(hint); }
    }
  }

  /* ---------- Keyboard ---------- */
  // Arrows left and right move the rudder while you hold them; up and down trim the sheet.
  let keyTurn = 0;
  addEventListener('keydown', (e) => {
    if (game.state !== 'run') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      keyTurn = e.key === 'ArrowLeft' ? -1 : 1;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      for (const sl of [jibSl, mainSl]) sl.value = AH.clamp(sl.value + (e.key === 'ArrowUp' ? 2 : -2), 0, 90 - MIN_BOOM);
    }
  });
  addEventListener('keyup', (e) => {
    if ((e.key === 'ArrowLeft' && keyTurn < 0) || (e.key === 'ArrowRight' && keyTurn > 0)) keyTurn = 0;
  });

  root._game = game;              // for tests
  lineC.on(reset);
  lenC.on(reset);
  hardT.on(draw);
  reset();

  AH.loop(root, (dt) => {
    if (!AH.reduceMotion) streaks.update(dt, V.mul(V.dir(wind + 180), 40));
    if (game.state === 'run') {
      if (keyTurn) rudderSl.value = AH.clamp(rudderSl.value + keyTurn * 90 * dt, -RUDDER_MAX, RUDDER_MAX);
      const n = 8;
      for (let i = 0; i < n && game.state === 'run'; i++) step(dt / n);
      game.trailT += dt;
      if (game.trailT > 0.5) { game.trailT = 0; game.trail.push(toMap([game.x, game.y])); if (game.trail.length > 600) game.trail.shift(); }
    }
    draw();
  });
  if (AH.reduceMotion) streaks.update(0, V.mul(V.dir(wind + 180), 40));
});
