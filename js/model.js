/*
 * The shared physics model of the boat. Every visualization uses these functions, so the
 * numbers agree across the site. Speeds in m/s inside, knots in the interface.
 *
 * Boat frame for forces: x = forward, y = to leeward (away from the wind). Angles in degrees.
 * twa / awa = angle between the bow and where the wind comes from (0 = wind from ahead).
 */
(() => {
  'use strict';

  const RAD = Math.PI / 180;
  const KN = 0.5144;           // m/s per knot
  const G = 9.81;
  const RHO_AIR = 1.225;
  const RHO_WATER = 1025;

  // The one boat: the Laser Vago, as in chapter 9 (zeilvorm.js). Two people on board. The
  // drawing (AH.BOAT) is a little longer than a Vago, so the labels have room.
  const P = {
    mass: 280,                 // kg incl. crew (hull 106 kg)
    lwl: 3.9,                  // waterline length, m (estimate)
    mainArea: 7.6,             // m²
    jibArea: 2.8,              // m²
    wetted: 4.2,               // hull wetted surface, m² (also what chapter 9 uses)
    zwaardArea: 0.35,          // m²
    hullLatArea: 0.25,         // lateral area of the hull alone, m²
    rudderArea: 0.18,          // m²
    zpHeight: 2.6,             // sail centre above the waterline, m
    lpDepth: 0.45,             // centre of lateral resistance below the waterline, m
    rmMax: 1600,               // max righting moment with crew hiking, Nm (as in chapter 9)
    minBoom: 12,               // closest the sails can be sheeted to the centreline, deg
    windage: 1.6,              // drag area of hull, rigging and crew in the air (Cd·A), m²
  };

  /*
   * The three boats of the opleiding (AH.boatKey picks one). Sail areas, rmMax and speed are
   * those of chapter 9 (zeilvorm.js). Sources: see docs/aerohydro-bootsoorten-voorstel.md.
   *   kind      zwaardboot, kielboot or catamaran
   *   length, beam, lwl (m), mass with crew and crew alone (kg)
   *   speed     boat speed compared with the Vago at the same sail force per m² (estimate)
   *   foil      what holds the boat against drift: area (m²) and aspect ratio. The Vago has a
   *             zwaard that goes up and down, the Polyvalk a fixed kiel, the Topaz no zwaard
   *             at all: two hulls with a skeg (low aspect ratio, so more leeway).
   *   ballast   kg in the kiel, and the height of its centre below the waterline (m)
   *   trapeze   the crew can stand out on a trapeze
   *   crewLp    how far the crew, all the way forward or aft, moves the lateraalpunt (m): the
   *             bow or the stern goes deeper. Little on the heavy Valk, much on the light cat.
   *   planing   false = never planes (the heavy Valk stays near its hull speed)
   *   slender   true = the narrow hulls of a cat make a much smaller bow wave (see hullResistance)
   *   tack      seconds lost per overstag (estimate): a cat stops in the wind, a heavy Valk
   *             carries its speed through the turn but takes longer to get going again
   */
  const BOATS = {
    vago: {
      key: 'vago', name: 'Laser Vago', kind: 'zwaardboot',
      length: 4.2, beam: 1.65, lwl: 3.9, mass: 280, crew: 170,
      mainArea: 7.6, jibArea: 2.8, rmMax: 1600, speed: 1, zpHeight: 2.6,
      foil: { name: 'zwaard', area: 0.35, ar: 3, movable: true }, hullLatArea: 0.25,
      ballast: null, trapeze: true, cat: false, crewLp: 0.35, tack: 4,
    },
    polyvalk: {
      key: 'polyvalk', name: 'Polyvalk', kind: 'kielboot',
      length: 6.65, beam: 2.0, lwl: 5.6, mass: 650, crew: 150,
      mainArea: 13, jibArea: 4, rmMax: 2500, speed: 0.9, zpHeight: 3.1,
      foil: { name: 'kiel', area: 0.45, ar: 1.2, movable: false }, hullLatArea: 0.45,
      ballast: { mass: 150, depth: 0.65 }, trapeze: false, cat: false, crewLp: 0.15, tack: 5,
      planing: false,   // te zwaar om te planeren: blijft rond de rompsnelheid (± 6 kn)
    },
    topaz: {
      key: 'topaz', name: 'Topaz 16', kind: 'catamaran',
      length: 4.72, beam: 2.25, lwl: 4.5, mass: 290, crew: 150,
      mainArea: 11.6, jibArea: 2.7, rmMax: 3000, speed: 1.35, zpHeight: 2.9,
      foil: { name: 'scheg', area: 0.5, ar: 0.6, movable: false }, hullLatArea: 0.2,
      ballast: null, trapeze: true, cat: true, crewLp: 0.4, tack: 8,
      slender: true,    // smalle rompen, bijna geen golf: op halve wind sneller dan de wind
    },
  };

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- Wind ---------- */

  // Apparent wind from true wind speed tws, true wind angle twa (deg) and boat speed bs.
  function apparent(tws, twa, bs) {
    const x = tws * Math.cos(twa * RAD) + bs;   // component coming from ahead
    const y = tws * Math.sin(twa * RAD);
    return { aws: Math.hypot(x, y), awa: Math.atan2(y, x) / RAD };
  }

  /* ---------- Foils: sail, zwaard, rudder ---------- */

  /*
   * Lift and drag coefficients of a sail.
   * alpha: angle of attack in degrees (angle between apparent wind and the chord).
   * camber: depth / chord, 0 (flat) .. 0.2 (very full).
   * pos: position of the deepest point as a fraction of the chord from the luff (default 0.45).
   *   Further forward gives a rounder luff (larger intreehoek): the sail luffs sooner but keeps
   *   its flow longer. Further aft gives a flat luff and a hooked leech: you can point higher,
   *   but the flow lets go sooner.
   * Returns { cl, cd, state } with state 'klappert' (luffing), 'goed' or 'overtrokken' (stalled).
   */
  function sailCoeffs(alpha, camber = 0.1, pos = 0.45) {
    const a = Math.abs(alpha);
    // Luffing: below this angle the sail cannot hold its shape. A fuller sail luffs sooner,
    // so with a flat sail you can point higher. So does a flatter luff (deepest point aft).
    const entry = (p) => Math.atan(2 * camber / p) / RAD;
    const luffAt = 7 + 30 * camber + 0.35 * (entry(pos) - entry(0.45));
    const fill = alpha <= 0 ? 0 : smooth((alpha - (luffAt - 5)) / 5);
    const stallAt = 18 + 60 * camber - 40 * (pos - 0.45);   // fuller keeps the flow longer, a hooked leech less
    const lin = (x) => 0.45 * 2 * Math.PI * Math.sin(Math.max(0, x - 3) * RAD) + 6 * camber;
    const clFlat = 1.15 * Math.sin(2 * a * RAD) + 2 * camber * Math.cos(a * RAD);
    const w = smooth((a - stallAt) / 8);         // 0 attached, 1 fully stalled
    let cl = lin(Math.min(a, stallAt)) * (1 - w) + clFlat * w;
    let cd = (0.04 + 0.5 * camber * camber + 0.11 * cl * cl) * (1 - w) + (0.1 + 1.2 * Math.pow(Math.sin(a * RAD), 2)) * w;
    cl *= fill;
    cd = cd * fill + 0.12 * (1 - fill);
    const state = fill < 0.6 ? 'klappert' : w > 0.35 ? 'overtrokken' : 'goed';
    return { cl, cd, state, stallAt, luffAt };
  }

  // Symmetric foil under water (zwaard, kiel, roer). alpha in degrees, aspect ratio ar.
  function foilCoeffs(alpha, ar = 3) {
    const a = Math.abs(alpha), sgn = Math.sign(alpha);
    const slope = 2 * Math.PI * ar / (ar + 2);   // per radian, finite wing
    const stallAt = 14;
    const w = smooth((a - stallAt) / 6);
    const clAtt = slope * a * RAD;
    const clPost = 1.1 * Math.sin(2 * a * RAD);
    const cl = sgn * ((a < stallAt ? clAtt : slope * stallAt * RAD) * (1 - w) + clPost * w);
    const cd = (0.012 + cl * cl / (Math.PI * ar * 0.9)) * (1 - w) + (0.05 + 1.2 * Math.pow(Math.sin(a * RAD), 2)) * w;
    return { cl, cd, stalled: w > 0.35 };
  }

  /*
   * Sail force in any 2D frame, as vectors.
   * aw: apparent-wind vector (air velocity, m/s). chord: vector from luff to leech.
   * Returns { lift, drag, total, alpha, cl, cd, state } (forces in N, vectors).
   */
  function sailForceVec(aw, chord, { camber = 0.1, pos = 0.45, area = P.mainArea + P.jibArea, lee = null } = {}) {
    const V = Math.hypot(aw[0], aw[1]);
    if (V < 1e-6) return { lift: [0, 0], drag: [0, 0], total: [0, 0], alpha: 0, cl: 0, cd: 0, state: 'klappert' };
    const w = [aw[0] / V, aw[1] / V];
    const cL = Math.hypot(chord[0], chord[1]) || 1;
    const c = [chord[0] / cL, chord[1] / cL];
    const cosA = clamp(w[0] * c[0] + w[1] * c[1], -1, 1);
    const alpha = Math.acos(cosA) / RAD;
    // Lift is perpendicular to the wind, to the side the sail pushes the air away from:
    // opposite to where the leech points relative to the wind.
    let n = [-(c[0] - cosA * w[0]), -(c[1] - cosA * w[1])];
    const nL = Math.hypot(n[0], n[1]);
    n = nL > 1e-6 ? [n[0] / nL, n[1] / nL] : [0, 0];
    // lee: optional vector to the side where the sail bulges (leeward). If the wind blows
    // onto that side of the chord, the sail is back-winded and luffs.
    let backed = false;
    if (lee) {
      let m = [-c[1], c[0]];
      if (m[0] * lee[0] + m[1] * lee[1] < 0) m = [c[1], -c[0]];
      backed = w[0] * m[0] + w[1] * m[1] < 0;
    }
    const k = sailCoeffs(backed ? -alpha : alpha, camber, pos);
    const q = 0.5 * RHO_AIR * V * V * area;
    const lift = [n[0] * k.cl * q, n[1] * k.cl * q];
    const drag = [w[0] * k.cd * q, w[1] * k.cd * q];
    return { lift, drag, total: [lift[0] + drag[0], lift[1] + drag[1]], alpha: backed ? -alpha : alpha, cl: k.cl, cd: k.cd, state: k.state };
  }

  /*
   * Sail force in the boat frame.
   * awa: apparent wind angle (deg, 0..180), aws in m/s, boom: boom angle out to leeward (deg).
   * Returns { drive, side, total, angle, alpha, state, lift, drag } — drive forward, side to leeward (N).
   */
  function sailForce(aws, awa, boom, { camber = 0.1, pos = 0.45, area = P.mainArea + P.jibArea } = {}) {
    const aw = [-Math.cos(awa * RAD) * aws, Math.sin(awa * RAD) * aws];   // air moves aft and to leeward
    const chord = [-Math.cos(boom * RAD), Math.sin(boom * RAD)];
    const f = sailForceVec(aw, chord, { camber, pos, area, lee: [0, 1] });
    return {
      drive: f.total[0], side: f.total[1],
      total: Math.hypot(f.total[0], f.total[1]),
      lift: f.lift, drag: f.drag,
      alpha: awa - boom, state: f.state, cl: f.cl, cd: f.cd,
    };
  }

  // Boom angle (deg) that gives the most drive for this apparent wind angle.
  function bestBoom(awa, camber = 0.1) {
    let best = P.minBoom, bestDrive = -Infinity;
    for (let b = Math.max(P.minBoom, awa - 90); b <= Math.max(P.minBoom, Math.min(90, awa)); b += 0.5) {
      const d = sailForce(1, awa, b, { camber }).drive;
      if (d > bestDrive) { bestDrive = d; best = b; }
    }
    return best;
  }

  /*
   * Lateral resistance from zwaard (or kiel) plus hull at boat speed v (m/s) and leeway (deg).
   * zwaard: 0 (up) .. 1 (down). Returns { side, drag, stalled }.
   */
  function lateral(v, leeway, zwaard = 1, boat = null) {
    const q = 0.5 * RHO_WATER * v * v;
    const fA = boat ? boat.foil.area : P.zwaardArea, hA = boat ? boat.hullLatArea : P.hullLatArea;
    const z = foilCoeffs(leeway, boat ? boat.foil.ar : 3);
    const h = foilCoeffs(leeway, 0.5);
    const side = q * (fA * zwaard * z.cl + hA * h.cl);
    const drag = q * (fA * zwaard * (z.cd - 0.012) + hA * (h.cd - 0.012));
    return { side, drag, stalled: zwaard > 0.1 ? z.stalled : h.stalled };
  }

  // Leeway (deg) needed to carry a side force at speed v. Returns 90 when it cannot (boat slides).
  function leewayFor(side, v, zwaard = 1, boat = null) {
    if (side <= 0) return 0;
    let lo = 0, hi = 14;
    if (lateral(v, hi, zwaard, boat).side < side) return v < 0.05 ? 90 : Math.min(90, 14 + 76 * (1 - lateral(v, hi, zwaard, boat).side / side));
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (lateral(v, mid, zwaard, boat).side < side) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /*
   * Rudder at speed v (m/s), rudder angle in deg (magnitude is what matters).
   * The water flows along the boat, so lift is the steering part (across the boat) and drag
   * the braking part (along the boat). Returns { steer, brake, total, stalled } in N.
   */
  function rudderForce(v, angle, area = P.rudderArea) {
    const q = 0.5 * RHO_WATER * v * v * area;
    const k = foilCoeffs(Math.abs(angle), 2.5);
    const steer = q * k.cl, brake = q * k.cd;
    return { steer, brake, total: Math.hypot(steer, brake), stalled: k.stalled };
  }

  /* ---------- Hull ---------- */

  // Length of the waves a boat makes at speed v (m/s).
  const waveLength = (v) => 2 * Math.PI * v * v / G;
  // Speed (m/s) at which the bow wave is as long as the waterline.
  const hullSpeed = (lwl = P.lwl) => Math.sqrt(G * lwl / (2 * Math.PI));

  /*
   * Hull resistance at speed v (m/s).
   * Options: lwl, mass, wetted (m²), planing (true for a light planing hull), trim (deg, + = bow down),
   * slender (the narrow hulls of a cat: a much smaller bow wave, so no wall; an estimate).
   * Returns { friction, wave, total } in N.
   */
  function hullResistance(v, { lwl = P.lwl, mass = P.mass, wetted = P.wetted, planing = true, trim = 0, slender = false } = {}) {
    const Re = Math.max(1e5, v * lwl / 1.19e-6);
    const cf = 0.075 / Math.pow(Math.log10(Re) - 2, 2);
    const friction = 0.5 * RHO_WATER * v * v * wetted * cf * 1.15;
    const fn = v / Math.sqrt(G * lwl);
    let rw;
    if (!planing || fn < 0.45) {
      // Displacement: grows very fast as the bow wave becomes as long as the hull.
      rw = 0.0125 * Math.pow(fn / 0.4, 5) * (fn > 0.35 ? 1 + 6 * Math.pow(fn - 0.35, 2) * 40 : 1);
    } else {
      // Planing: past the hump the hull lifts out and wave resistance levels off.
      const at45 = 0.0125 * Math.pow(0.45 / 0.4, 5) * (1 + 6 * Math.pow(0.1, 2) * 40);
      const hump = Math.max(at45, 0.12);
      rw = at45 + (hump - at45) * smooth((fn - 0.45) / 0.1) - 0.02 * smooth((fn - 0.6) / 0.4) + 0.08 * Math.max(0, fn - 0.8);
    }
    // Trim off its best: bow down digs in (more wave), stern down drags the transom.
    const trimFactor = 1 + 0.004 * trim * trim + (trim < 0 ? 0.015 * -trim : 0);
    const wave = rw * mass * G * trimFactor * (slender ? 0.35 : 1);
    return { friction, wave, total: friction + wave, fn };
  }

  /*
   * Equilibrium speed on a course: drive = resistance, side force = lateral resistance.
   * opts: tws (m/s), twa (deg), boom (deg, or 'best'), camber, zwaard, rmMax, planing, and
   * boat (a key of BOATS; default the Vago of P). The Polyvalk and the Topaz use the
   * resistance of the Vago, scaled to their sail area and their speed factor, as chapter 9
   * does: at the same trim they are speed × as fast.
   * Returns { bs, awa, aws, boom, drive, side, leeway, heelMoment, depower, state, possible }.
   */
  function equilibrium({ tws, twa, boom = 'best', camber = 0.1, zwaard = 1, rmMax = null, planing = true, steps = 400, boat = 'vago' }) {
    const B = BOATS[boat] || BOATS.vago;
    const area = B.mainArea + B.jibArea, k = area / (P.mainArea + P.jibArea), f = B.speed;
    const rm = rmMax === null ? B.rmMax : rmMax;
    // Start fast and let the boat settle: from rest it would first have to bear away to get going.
    let v = Math.min(tws * 0.7, hullSpeed() * f);
    let out = null;
    for (let i = 0; i < steps; i++) {
      const aw = apparent(tws, twa, v);
      const b = boom === 'best' ? bestBoom(aw.awa, camber) : boom;
      const fs = sailForce(aw.aws, aw.awa, b, { camber, area });
      // When the crew cannot hold the boat upright, the sail must be eased: less force.
      const hm = fs.side * (B.zpHeight + P.lpDepth);
      const depower = rm && hm > rm ? rm / hm : 1;
      const drive = fs.drive * depower, side = fs.side * depower;
      const v0 = v / f;
      const leeway = leewayFor(side / k, v0, zwaard);
      const lat = lateral(v0, Math.min(leeway, 30), zwaard);
      // Windage of hull and crew, along the apparent wind; its backward part slows the boat.
      const air = 0.5 * RHO_AIR * aw.aws * aw.aws * P.windage * Math.cos(aw.awa * RAD);
      const res = k * (hullResistance(v0, { planing: planing && B.planing !== false, slender: !!B.slender }).total + lat.drag) + air;
      const net = drive - res;
      out = { bs: v, awa: aw.awa, aws: aw.aws, boom: b, drive, side, leeway, heelMoment: hm * depower, depower, state: fs.state, resistance: res };
      const dv = clamp(net / (P.mass * k * 4), -0.3, 0.3);
      v = Math.max(0, v + dv * 0.25);
      if (Math.abs(dv) < 1e-5 && i > 20) break;
    }
    out.possible = out.bs > 0.15 && out.drive > 0;
    return out;
  }

  /* ---------- Floating cross-sections (stability) ---------- */

  function polyArea(poly) {
    let a = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
      a += x1 * y2 - x2 * y1;
    }
    return a / 2;
  }

  function polyCentroid(poly) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
      const k = x1 * y2 - x2 * y1;
      a += k; cx += (x1 + x2) * k; cy += (y1 + y2) * k;
    }
    if (Math.abs(a) < 1e-12) return [0, 0];
    return [cx / (3 * a), cy / (3 * a)];
  }

  // Part of a polygon with y >= y0 (y down, so: below the line y = y0). Sutherland–Hodgman.
  function clipBelow(poly, y0) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const pin = p[1] >= y0, qin = q[1] >= y0;
      if (pin) out.push(p);
      if (pin !== qin) {
        const t = (y0 - p[1]) / (q[1] - p[1]);
        out.push([p[0] + (q[0] - p[0]) * t, y0]);
      }
    }
    return out;
  }

  const rotPt = (p, deg) => {
    const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  };

  /*
   * Floats one or more cross-sections (boat frame, metres, y down, origin = design waterline
   * centre) at a heel angle (deg, + = clockwise on screen = mast to the right in a rear view).
   * area: the submerged area that carries the weight (m², = displaced volume per metre length).
   * zw: centre of gravity in the boat frame. Returns, in the earth frame (rotated about the origin,
   * then shifted so the waterline is y = 0):
   *   { shift, D, Zw, gz, submerged: [polys], rotated: [polys] }
   * gz > 0 means a righting arm (it pushes the mast back up).
   */
  function floatSections(sections, heel, area, zw) {
    const rotated = sections.map((poly) => poly.map((p) => rotPt(p, heel)));
    const subArea = (y0) => rotated.reduce((s, poly) => s + Math.abs(polyArea(clipBelow(poly, y0))), 0);
    let lo = -10, hi = 10;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (subArea(mid) > area) lo = mid; else hi = mid;   // raising y0 lowers submerged area
    }
    const wl = (lo + hi) / 2;
    const parts = rotated.map((poly) => clipBelow(poly, wl)).filter((p) => p.length >= 3);
    let A = 0, cx = 0, cy = 0;
    for (const p of parts) {
      const a = Math.abs(polyArea(p));
      const c = polyCentroid(p);
      A += a; cx += c[0] * a; cy += c[1] * a;
    }
    const D = A > 0 ? [cx / A, cy / A - wl] : [0, 0];
    const Z = rotPt(zw, heel);
    const Zw = [Z[0], Z[1] - wl];
    // Weight acts down through Zw, buoyancy up through D. Heel > 0 leans right: righting if D is right of Zw.
    const gz = heel >= 0 ? D[0] - Zw[0] : Zw[0] - D[0];
    return {
      waterline: wl, D, Zw, gz,
      submerged: parts.map((p) => p.map(([x, y]) => [x, y - wl])),
      rotated: rotated.map((poly) => poly.map(([x, y]) => [x, y - wl])),
      area: A,
    };
  }

  window.AHM = {
    KN, G, RHO_AIR, RHO_WATER, P, BOATS,
    apparent, sailCoeffs, foilCoeffs, sailForceVec, sailForce, bestBoom,
    lateral, leewayFor, rudderForce,
    waveLength, hullSpeed, hullResistance, equilibrium,
    polyArea, polyCentroid, clipBelow, rotPt, floatSections,
  };
})();
