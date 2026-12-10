/*
 * The boat for chapters 10 and 11 (wedstrijdzeilen): the Laser Vago of chapter 9
 * (AHZ.BOATS.vago: sail area, crew, hull) in the winds of zeilvorm.js. The full trim model of
 * zeilvorm.js is too heavy to run every frame; the sail force here is AHM.sailForce for each
 * sail with its own area. With both sails at their best its speeds agree with the trim model
 * within a few percent (matig, aan de wind: 42° and 4.4 kn; trim model 42° and 4.5 kn).
 *
 * Boat frame: x forward, y to leeward for sail forces. Speeds in m/s, angles in degrees.
 * twa = angle between the bow and where the wind comes from (0 = head to wind).
 */
(() => {
  'use strict';

  const RAD = Math.PI / 180;
  const BOAT = AHZ.BOATS.vago.P;
  const HULL = BOAT.hull;                       // lwl and mass of the Vago
  const WINDAGE = 1.0;                          // Cd·A of hull, rig and crew, as in zeilvorm.js
  const ZP = 2.3;                               // height of the sail force above the water, m
  const MX = HULL.mass * 1.1;                   // mass plus the water that moves along
  // Sail centres ahead of (+) and behind (−) the lateraalpunt, m. The fok pulls the bow away
  // from the wind, the grootzeil pulls the stern away. With both sails at their best the two
  // cancel on every course (both get the same apparent wind), so the boat sails straight
  // with the rudder in the middle. Easing one sail turns the boat (as in 7.1). The arms are
  // larger than where the sails stand: they also hold the effect of heel (easing the grootzeil
  // takes away heel, and a boat that heels less bears away), so you can steer with the sails.
  const ARM_JIB = 3;
  const armMain = (P) => ARM_JIB * P.jibArea / P.mainArea;

  // Werkelijke wind at the height of the sails (m/s) for a wind of zeilvorm.js.
  const tws = (key) => AHZ.twsAt(AHZ.WINDS[key], 3.5) * AHM.KN;

  const boomCache = new Map();
  const bestBoom = (awa) => {
    const k = Math.round(awa * 2);
    if (!boomCache.has(k)) boomCache.set(k, AHM.bestBoom(k / 2));
    return boomCache.get(k);
  };

  /*
   * Sail forces for true wind speed w (m/s), twa (0..180), boat speed v and the boom angle of
   * each sail (deg from the centreline, as set by its sheet). Returns drive and side (to
   * leeward, N, with the windage of hull and crew), the yaw moment (Nm, + = bow away from the
   * wind) and per sail its boom angle and state ('klappert', 'goed' or 'overtrokken').
   */
  function sailsAt(w, twa, v, boomMain, boomJib, P = BOAT) {
    const aw = AHM.apparent(w, twa, v);
    const awa = aw.awa;
    // A sail let out further than the wind blows it, lies in the wind and luffs.
    const loose = Math.min(90, Math.max(awa, AHM.P.minBoom));
    const bm = Math.min(boomMain, loose), bj = Math.min(boomJib, loose);
    const fm = AHM.sailForce(aw.aws, awa, bm, { area: P.mainArea });
    const fj = AHM.sailForce(aw.aws, awa, bj, { area: P.jibArea });
    // When the crew cannot hold the boat upright, they ease a little more themselves. A taller
    // rig heels more (as in boatForces below).
    const zp = ZP * Math.sqrt((P.mainArea + P.jibArea) / (BOAT.mainArea + BOAT.jibArea));
    const hm = (fm.side + fj.side) * (zp + AHM.P.lpDepth);
    const k = hm > P.rmMax ? P.rmMax / hm : 1;
    const air = 0.5 * AHM.RHO_AIR * aw.aws * aw.aws * WINDAGE;
    return {
      drive: (fm.drive + fj.drive) * k - air * Math.cos(awa * RAD),
      side: (fm.side + fj.side) * k + air * Math.sin(awa * RAD),
      yaw: (ARM_JIB * fj.side - armMain(P) * fm.side) * k,
      main: { boom: bm, state: fm.state, luff: fm.state === 'klappert' },
      jib: { boom: bj, state: fj.state, luff: fj.state === 'klappert' },
      awa, aws: aw.aws,
    };
  }

  // Boom angle with the most drive on this course: the best trim for both sails.
  const bestTrim = (w, twa, v) => bestBoom(AHM.apparent(w, twa, v).awa);

  /*
   * The same with the sheets as a fraction (0 loose .. 1 perfect). At "perfect" a sail stands
   * at the boom angle with the most drive; loose lets it out until it luffs.
   */
  function sails(w, twa, v, main = 1, jib = 1) {
    const awa = AHM.apparent(w, twa, v).awa;
    const loose = Math.min(90, Math.max(awa, AHM.P.minBoom));
    const best = bestBoom(awa);
    return sailsAt(w, twa, v, loose + (best - loose) * main, loose + (best - loose) * jib);
  }

  // Resistance along the boat: hull plus the drag of the zwaard. Backwards (transom first,
  // rudder across the flow) it is much higher.
  function resistance(v) {
    const r = AHM.hullResistance(Math.abs(v), HULL).total + 8 * v * v;
    return v >= 0 ? r : -(r + 110 * v * v);
  }

  // Speed (m/s) on a course with both sails at their best: drive = resistance.
  function speedAt(w, twa) {
    let v = 0.4 * w;
    for (let i = 0; i < 400; i++) v += (sails(w, twa, v).drive - resistance(v)) / MX * 0.15;
    return Math.max(0, v);
  }

  /*
   * Polar for a wind speed w (m/s): the speed per twa (every degree from 0 to 180), and the
   * best course aan de wind and voor de wind: the one with the most speed towards or away
   * from the wind (VMG). Cached per 0.05 m/s.
   */
  const polarCache = new Map();
  function polar(w) {
    const key = Math.round(w * 20);
    if (polarCache.has(key)) return polarCache.get(key);
    const ws = key / 20;
    const v = [];
    for (let t = 0; t <= 180; t++) v.push(t < 20 ? 0 : speedAt(ws, t));
    let up = 20, down = 180;
    for (let t = 20; t <= 180; t++) {
      if (v[t] * Math.cos(t * RAD) > v[up] * Math.cos(up * RAD)) up = t;
      if (-v[t] * Math.cos(t * RAD) > -v[down] * Math.cos(down * RAD)) down = t;
    }
    const at = (twa) => {
      const a = Math.min(180, Math.abs(twa)), i = Math.floor(a), f = a - i;
      return i >= 180 ? v[180] : v[i] * (1 - f) + v[i + 1] * f;
    };
    const p = {
      w: ws, v, at, kiteOn: v.map(() => false),
      up: { twa: up, v: v[up], vmg: v[up] * Math.cos(up * RAD) },
      down: { twa: down, v: v[down], vmg: -v[down] * Math.cos(down * RAD) },
    };
    polarCache.set(key, p);
    return p;
  }

  /* ---------- Other boats and a kite (11.1) ---------- */

  /*
   * The three boats of chapter 9 (AHZ.BOATS), each with the sail it sets voor de wind: a
   * gennaker on the Vago and the Topaz 16 (tack on a bowsprit, sheeted to leeward), a
   * spinnaker on the Polyvalk (on a spinnakerboom that you square back, so it also works
   * recht voor de wind). Areas of the class sails: Vago gennaker 10.85 m² (LaserPerformance;
   * the XD gennaker is 12.07 m²), Polyvalk spinnaker 14.5 m² (Valk class, nl.wikipedia),
   * Topaz 16 X/CX gennaker 11.18 m² (Topper).
   * minAwa is an estimate: a gennaker on a dinghy or a cat flies from about 70° true wind in
   * light air (higher in more wind, where the apparent wind comes further forward); a
   * spinnaker on a pole is a sail for ruime wind and voor de wind.
   *   maxBoom  how far the kite can be let out (deg): a gennaker hangs from the bowsprit and
   *            cannot be squared back; a spinnaker can.
   *   minAwa   below this apparent wind angle the kite does not fly: it is cut full and
   *            collapses when you sail higher. A gennaker goes higher than a spinnaker.
   *   blanket  from this apparent wind angle on, the grootzeil takes the wind from the kite.
   * The Polyvalk and the Topaz use the resistance of the Vago, scaled as in zeilvorm.js: at
   * the same sail force per m² they are P.speed × as fast.
   */
  const KITES = {
    vago: { name: 'gennaker', area: 10.85, maxBoom: 65, minAwa: 50, blanket: 140 },
    polyvalk: { name: 'spinnaker', area: 14.5, maxBoom: 90, minAwa: 65, blanket: 175 },
    topaz: { name: 'gennaker', area: 11.18, maxBoom: 60, minAwa: 45, blanket: 140 },
  };
  const KITE_CAMBER = 0.15;
  const REF_AREA = BOAT.mainArea + BOAT.jibArea;

  // Kite boom angle (chord from the centreline) with the most drive for this apparent wind.
  const kiteCache = new Map();
  function kiteBoom(awa, maxBoom) {
    const key = Math.round(awa * 2) + ':' + maxBoom;
    if (kiteCache.has(key)) return kiteCache.get(key);
    let best = AHM.P.minBoom, bestDrive = -Infinity;
    for (let b = AHM.P.minBoom; b <= Math.min(maxBoom, Math.max(AHM.P.minBoom, awa)); b += 1) {
      const d = AHM.sailForce(1, awa, b, { camber: KITE_CAMBER }).drive;
      if (d > bestDrive) { bestDrive = d; best = b; }
    }
    kiteCache.set(key, best);
    return best;
  }

  // Drive and side force (N) of boat `key` at speed v, all sails at their best.
  function boatForces(key, w, twa, v, kite) {
    const P = AHZ.BOATS[key].P;
    const aw = AHM.apparent(w, twa, v);
    const awa = aw.awa, b = bestBoom(awa);
    const fm = AHM.sailForce(aw.aws, awa, b, { area: P.mainArea });
    const fj = AHM.sailForce(aw.aws, awa, b, { area: P.jibArea });
    let drive = fm.drive + fj.drive, side = fm.side + fj.side;
    if (kite && awa >= KITES[key].minAwa) {
      const K = KITES[key];
      const fk = AHM.sailForce(aw.aws, awa, kiteBoom(awa, K.maxBoom), { camber: KITE_CAMBER, area: K.area });
      const wind = 1 - 0.6 * smooth((awa - K.blanket) / 30);
      drive += fk.drive * wind;
      side += fk.side * wind;
    }
    // A taller rig heels more: the sail force acts higher up, about with the square root of
    // the sail area.
    const zp = ZP * Math.sqrt((P.mainArea + P.jibArea) / REF_AREA);
    const hm = side * (zp + P.lpDepth);
    const k = hm > P.rmMax ? P.rmMax / hm : 1;
    const air = 0.5 * AHM.RHO_AIR * aw.aws * aw.aws * WINDAGE;
    return { drive: drive * k - air * Math.cos(awa * RAD), side: side * k + air * Math.sin(awa * RAD) };
  }
  const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

  // Angle of the kite chord from the centreline for this boat, wind, course and speed, or
  // null when it does not fly there.
  function kiteAngle(key, w, twa, v) {
    const awa = AHM.apparent(w, twa, v).awa;
    return awa >= KITES[key].minAwa ? kiteBoom(awa, KITES[key].maxBoom) : null;
  }

  function boatResistance(key, v) {
    if (key === 'vago') return resistance(v);
    const P = AHZ.BOATS[key].P, f = P.speed, k = (P.mainArea + P.jibArea) / REF_AREA;
    return k * resistance(v / f);
  }

  function boatSpeed(key, w, twa, kite) {
    const P = AHZ.BOATS[key].P, f = P.speed;
    const mx = MX * (P.mainArea + P.jibArea) / REF_AREA / f;
    let v = 0.4 * w;
    for (let i = 0; i < 500; i++) v += (boatForces(key, w, twa, v, kite).drive - boatResistance(key, v)) / mx * 0.15;
    return Math.max(0, v);
  }

  /*
   * Polar of boat `key` for wind w (m/s), like polar(). With kite = true the crew sets the
   * gennaker or spinnaker wherever it makes the boat faster; kiteOn[twa] says where.
   */
  const boatPolarCache = new Map();
  function boatPolar(key, w, kite = false) {
    if (key === 'vago' && !kite) return polar(w);
    const ws = Math.round(w * 20) / 20;
    const ck = `${key}:${kite}:${ws}`;
    if (boatPolarCache.has(ck)) return boatPolarCache.get(ck);
    const v = [], kiteOn = [];
    for (let t = 0; t <= 180; t++) {
      if (t < 20) { v.push(0); kiteOn.push(false); continue; }
      const plain = boatSpeed(key, ws, t, false);
      const withKite = kite ? boatSpeed(key, ws, t, true) : 0;
      v.push(Math.max(plain, withKite));
      kiteOn.push(withKite > plain * 1.01);
    }
    let up = 20, down = 180;
    for (let t = 20; t <= 180; t++) {
      if (v[t] * Math.cos(t * RAD) > v[up] * Math.cos(up * RAD)) up = t;
      if (-v[t] * Math.cos(t * RAD) > -v[down] * Math.cos(down * RAD)) down = t;
    }
    const at = (twa) => {
      const a = Math.min(180, Math.abs(twa)), i = Math.floor(a), f = a - i;
      return i >= 180 ? v[180] : v[i] * (1 - f) + v[i + 1] * f;
    };
    const p = {
      w: ws, v, at, kiteOn,
      up: { twa: up, v: v[up], vmg: v[up] * Math.cos(up * RAD) },
      down: { twa: down, v: v[down], vmg: -v[down] * Math.cos(down * RAD) },
    };
    boatPolarCache.set(ck, p);
    return p;
  }

  /* ---------- Drawing ---------- */

  // core.js may draw positive sail angles to either side; find the sign that puts the boom to
  // starboard, and the side the belly goes to (as in 7.3). Needs the DOM, so done lazily.
  let SB = null, LEE = null;
  function signs() {
    if (SB !== null) return;
    let g = AH.el('g');
    AH.boatTop(g, { s: 10 }).set({ sail: 30 });
    const l = g.querySelector('line[stroke-dasharray]');
    SB = l && +l.getAttribute('x2') < 0 ? -1 : 1;
    g = AH.el('g');
    AH.boatTop(g, { s: 10 }).set({ sail: SB * 20, lee: 1, bulge: 0.5 });
    const paths = g.querySelectorAll('path');
    const n = paths[paths.length - 1].getAttribute('d').replace(/[ML]/g, ' ').trim().split(/[\s,]+/).map(Number);
    LEE = n[12] > (n[0] + n[24]) / 2 ? 1 : -1;
  }

  /*
   * Put a boat drawn with AH.boatTop at pos (SVG) with heading h, in a wind from `wind`
   * (bearings), with the sails as they stand at speed v in wind w (m/s). main and jib are the
   * sheets (0 loose .. 1 perfect). The crew sits on the windward side.
   */
  function poseBoat(b, pos, h, wind, { w, v = null, main = 1, jib = 1, rudder = 0 } = {}) {
    signs();
    const a = AH.angDiff(h, wind);                 // > 0: wind over port, sails to starboard
    const sd = a >= 0 ? 1 : -1, twa = Math.abs(a);
    const f = sails(w, twa, v === null ? SITE.polar(w).at(twa) : v, main, jib);
    b.pose(pos, h).set({ sail: SB * sd * f.main.boom, jib: SB * sd * f.jib.boom * 0.9, bulge: f.main.luff ? 0.03 : 0.25, lee: LEE * sd, rudder });
    // On a cat the crew sits on the windward hull.
    const cx = (b.type === 'topaz' ? -1.0 : -0.55) * sd;
    b.crew([[cx, 0.9], [cx * (b.type === 'topaz' ? 1 : 0.9), b.type === 'topaz' ? 0.2 : 0.35]]);
    return f;
  }

  /*
   * The boat of the site (AH.boatKey) for chapters 10 and 11: its sails, resistance, mass
   * and polar. The Polyvalk and the Topaz use the resistance of the Vago, scaled as above.
   *   tack     seconds lost per overstag (AHM.BOATS)
   *   rig      height of the rig compared with the Vago (square root of the sail area)
   *   grip     how well the boat holds against drift: the Topaz has no zwaard
   */
  const KEY = AHZ.BOATS[AH.boatKey] ? AH.boatKey : 'vago';
  const SP = AHZ.BOATS[KEY].P, SB_ = AHM.BOATS[KEY];
  const SITE = {
    key: KEY, name: SB_.name, P: SP, cat: SB_.cat, tack: SB_.tack, length: SB_.length,
    area: (SP.mainArea + SP.jibArea) / REF_AREA,
    rig: Math.sqrt((SP.mainArea + SP.jibArea) / REF_AREA),
    mass: SB_.mass * 1.1,
    grip: SB_.foil.movable || SB_.key === 'polyvalk' ? 1 : 0.6,
    sailsAt: (w, twa, v, bm, bj) => sailsAt(w, twa, v, bm, bj, SP),
    sails(w, twa, v, main = 1, jib = 1) {
      const awa = AHM.apparent(w, twa, v).awa;
      const loose = Math.min(90, Math.max(awa, AHM.P.minBoom));
      const best = bestBoom(awa);
      return sailsAt(w, twa, v, loose + (best - loose) * main, loose + (best - loose) * jib, SP);
    },
    resistance: (v) => boatResistance(KEY, v),
    polar: (w) => boatPolar(KEY, w),
  };

  // Tack in words: over stuurboord when the wind comes over starboard.
  const tackOf = (h, wind) => (AH.angDiff(h, wind) >= 0 ? 'bakboord' : 'stuurboord');

  window.AHW = { SITE, BOAT, HULL, MX, ZP, WINDAGE, KITES, kiteAngle, tws, sails, sailsAt, bestTrim, resistance, speedAt, polar, boatPolar, poseBoat, tackOf };
})();
