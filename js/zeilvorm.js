/*
 * Het zeilvormmodel (chapter 9, zeiltrim). From the setting of the ropes of one boat it
 * computes the shape of each sail, and from that shape and the wind the flow and forces.
 *
 *   lijn → zeilvorm → stroming → resultaat
 *
 * Height z runs from 0 at the foot to 1 at the head of a sail. Per height a sail section has:
 *   angle  angle of the chord with the centreline (deg), the twist is angle(top) - angle(foot)
 *   depth  diepte: deepest distance from the chord, as a fraction of the chord
 *   pos    diepste punt: where that deepest point is, as a fraction of the chord from the luff
 *   entry  intreehoek: angle of the luff with the chord (deg), follows from depth and pos
 *
 * The rules per rope are estimates: the direction of every effect follows the trim
 * presentation (IV+ Theorie zeil trim) and the boat, the size is chosen to be clearly visible.
 * The table of rules is RULES below, one function per boat. It can be adjusted there.
 *
 * Boat frame: x forward, y to leeward, z up (metres). Mast foot at x = y = 0.
 */
(() => {
  'use strict';

  const RAD = Math.PI / 180;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- Section shape ---------- */

  // Mean line of a sail section with depth d at position p (both fractions of the chord):
  // two parabolas that meet at the deepest point. u from 0 (luff) to 1 (leech).
  function camberAt(u, d, p) {
    return u < p ? d * (2 * p * u - u * u) / (p * p) : d * ((1 - 2 * p) + 2 * p * u - u * u) / ((1 - p) * (1 - p));
  }
  const entryAngle = (d, p) => Math.atan(2 * d / p) / RAD;
  const exitAngle = (d, p) => Math.atan(2 * d / (1 - p)) / RAD;

  /* ---------- Boats ---------- */

  /*
   * Per boat:
   *   rig    geometry of the sails (metres). main.foot and main.head: heights of the lowest
   *          and highest point of the mainsail; chord(z): length of a section; lead(z): how
   *          far aft of the mast a section starts (only for a gaff); mast: top of the mast.
   *   hull   for the drawing: length, beam, mast from the bow, freeboard, cat (two hulls).
   *   P      sail areas, rmMax (the heeling moment the crew can hold, Nm), lpDepth, and speed
   *          (boat speed compared with the site's boat model).
   *   ropes  value 0 = los (eased), 1 = strak (pulled in). start: the setting the drawing
   *          starts in; windStart: the start in 9.3. words(v): text next to the slider.
   *   note   extra text next to a slider, per rope.
   *   shape(s, load): the RULES. s: rope settings (0..1). load: how hard the wind pushes on
   *          the sail, 1 = about 10 knopen. Wind pushes a loose leech further open, so twist
   *          from a loose leech grows with load.
   */
  const words = (v) => (v < 0.12 ? 'los' : v < 0.37 ? 'iets aan' : v < 0.63 ? 'half' : v < 0.88 ? 'strak' : 'heel strak');

  /* Laser Vago: the complete dinghy. The boat model of the site (AHM.P) is also the Vago. */
  const B = AH.BOAT;
  const VAGO = {
    key: 'vago',
    name: 'Laser Vago',
    rig: {
      main: {
        foot: B.boomHeight, head: B.mastHeight, mast: B.mastHeight, boom: true,
        // A triangular mainsail: from the full boom length at the foot to a point at the head.
        chord: (z) => Math.max(0.05, B.boom * (1 - z)),
      },
      jib: {
        tack: [B.mastY - B.jibTackY, 0, B.freeboard + 0.15],   // at the bow
        head: [0, 0, 4.9],                                      // forestay meets the mast
        chord: (z) => 1.75 * (1 - z),
      },
    },
    hull: { length: B.length, beam: B.beam, mastFromBow: B.length / 2 + B.mastY, freeboard: B.freeboard },
    // A standard Vago: grootzeil 7.6 m², fok 2.8 m². Hull 106 kg, with two people and the rig
    // about 280 kg; the waterline (3.9 m, the boat is 4.2 m long) is an estimate.
    P: { mainArea: 7.6, jibArea: 2.8, rmMax: 1600, lpDepth: AHM.P.lpDepth, speed: 1, hull: { lwl: 3.9, mass: 280 } },
    ropes: [
      { key: 'grootschoot', label: 'Grootschoot', start: 0.75, windStart: 0.95 },
      { key: 'neerhouder', label: 'Neerhouder', start: 0.3, windStart: 0.3 },
      { key: 'cunningham', label: 'Cunningham', start: 0.2, windStart: 0.3 },
      { key: 'onderlijk', label: 'Onderlijkstrekker', start: 0.3, windStart: 0.3 },
      { key: 'fokkeschoot', label: 'Fokkeschoot', start: 0.7, windStart: 0.9 },
    ],
    // Boom angle of the mainsail for a grootschoot setting (deg from the centreline).
    // The sheet runs to a bridle at the transom: pulled in hard the boom is almost amidships.
    // Eased a little from there, the boom first rises (twist) and only then goes out.
    boom: (g) => 5 + 75 * Math.pow(1 - g, 1.3),
    // Jib chord at the foot (deg from the centreline). The lei-ogen are fixed.
    jibAngle: (f) => lerp(42, 11, f),
    note: {
      grootschoot: (v) => `giek ${Math.round(VAGO.boom(v))}°`,
      fokkeschoot: (v) => `fok ${Math.round(VAGO.jibAngle(v))}°`,
    },
    shape(s, load = 1) {
      const g = s.grootschoot, n = s.neerhouder, c = s.cunningham, o = s.onderlijk, f = s.fokkeschoot;
      // Grootschoot: near the centreline the sheet pulls the boom down as well as in.
      const sheetDown = smooth((g - 0.65) / 0.35);
      // The leech is held by whichever pulls the boom down hardest: sheet or neerhouder.
      const leech = Math.max(sheetDown, n);
      const loose = 1 - leech;
      const main = {
        angle0: VAGO.boom(g),
        // Twist in degrees from foot to head. Cunningham: the top opens a little (Vago, fixed rig).
        twist: 5 + 34 * loose * Math.sqrt(load) + 2 * c,
        // Diepte. Onderlijkstrekker flattens the bottom; neerhouder bends the mast, which
        // flattens the middle; cunningham flattens the top a little.
        depth: (z) => 0.15 - 0.065 * o * Math.pow(1 - z, 2) - 0.025 * n * Math.sin(Math.PI * clamp(z, 0, 1) * 0.85) - 0.035 * c * z,
        // Diepste punt. Cunningham pulls it forward; mast bend lets it drift aft.
        pos: (z) => 0.5 - 0.13 * c * (0.6 + 0.4 * z) + 0.03 * n * z - 0.02 * o * (1 - z),
      };
      // Fokkeschoot through fixed lei-ogen: pulling in moves the jib in, closes its leech
      // and stretches the foot, all at once.
      const jib = {
        angle0: VAGO.jibAngle(f),
        twist: 4 + 20 * (1 - f) * Math.sqrt(load),
        depth: (z) => 0.14 - 0.04 * f * (1 - z),
        pos: () => 0.42,
      };
      return { main, jib };
    },
  };

  /*
   * Polyvalk: gaffeltuig. The mainsail hangs between the boom, the mast and the gaffel. The
   * klauwval hoists the throat (where the gaffel meets the mast), the halstalie pulls the tack
   * down: both stretch the luff, so here they are one slider. The piekeval holds the end of
   * the gaffel up. No neerhouder, no onderlijkstrekker. The lacing on boom and gaffel is left
   * out: it is hardly ever changed.
   */
  const PV_FOOT = 1.0, PV_THROAT = 4.4, PV_PEAK = 6.6, PV_BOOM = 3.2, PV_GAFF = 2.2;
  const pvH = (z) => lerp(PV_FOOT, PV_PEAK, z);
  const pvLead = (z) => Math.max(0, pvH(z) - PV_THROAT) * PV_GAFF / (PV_PEAK - PV_THROAT);
  const leiWords = (v) => (v < 0.2 ? 'ver achter' : v < 0.4 ? 'achter' : v < 0.6 ? 'midden' : v < 0.8 ? 'voor' : 'ver voor');
  const POLYVALK = {
    key: 'polyvalk',
    name: 'Polyvalk',
    rig: {
      main: {
        foot: PV_FOOT, head: PV_PEAK, throat: PV_THROAT, mast: PV_THROAT + 0.35, boom: true, gaff: true,
        // Above the throat a section starts at the gaffel, aft of the mast; the leech runs
        // straight from the end of the boom to the end of the gaffel.
        lead: pvLead,
        chord: (z) => Math.max(0.05, lerp(PV_BOOM, PV_GAFF, z) - pvLead(z)),
      },
      jib: {
        tack: [2.2, 0, 0.75],
        head: [0, 0, 4.5],
        chord: (z) => 1.9 * (1 - z),
      },
    },
    hull: { length: 6.65, beam: 2.0, mastFromBow: 2.4, freeboard: 0.6 },
    P: { mainArea: 13, jibArea: 4, rmMax: 2500, lpDepth: 0.5, speed: 0.9 },
    ropes: [
      { key: 'grootschoot', label: 'Grootschoot', start: 0.75, windStart: 0.95 },
      { key: 'voorlijk', label: 'Klauwval en halstalie', start: 0.4, windStart: 0.3 },
      { key: 'piekeval', label: 'Piekeval', start: 0.6, windStart: 0.8 },
      { key: 'fokkeschoot', label: 'Fokkeschoot', start: 0.7, windStart: 0.8 },
      { key: 'leioog', label: 'Lei-oog fok', start: 0.5, windStart: 0.5, words: leiWords },
    ],
    boom: (g) => lerp(80, 10, g),
    jibAngle: (f) => lerp(42, 12, f),
    note: {
      grootschoot: (v) => `giek ${Math.round(POLYVALK.boom(v))}°`,
      fokkeschoot: (v) => `fok ${Math.round(POLYVALK.jibAngle(v))}°`,
    },
    shape(s, load = 1) {
      const g = s.grootschoot, v = s.voorlijk, p = s.piekeval, f = s.fokkeschoot, l = s.leioog;
      // No neerhouder: only the sheet holds the boom down. It runs to the stern, so it pulls
      // down earlier than on the Vago, but eased the boom rises and the sail twists open.
      const loose = 1 - smooth((g - 0.45) / 0.55);
      // Upper part (the gaffel), 0 at the throat and 1 at the peak.
      const up = (z) => smooth((pvH(z) - PV_THROAT) / (PV_PEAK - PV_THROAT) + 0.25);
      const main = {
        angle0: POLYVALK.boom(g),
        // Piekeval: a gaffel that sags falls off to leeward, so the top opens.
        twist: 6 + 26 * loose * Math.sqrt(load) + 22 * (1 - p),
        // Voorlijk tight: flatter, mostly low along the mast. A sagging gaffel makes the top
        // fuller; a tight piekeval flattens it.
        depth: (z) => 0.155 - 0.035 * v * (1 - 0.6 * z) + 0.035 * (1 - p) * up(z) - 0.02 * p * up(z),
        // Voorlijk tight: the deepest point forward. A sagging gaffel lets it drift aft at the top.
        pos: (z) => 0.52 - 0.14 * v * (1 - 0.5 * up(z)) + 0.05 * (1 - p) * up(z),
      };
      // Lei-oog forward: the sheet pulls more down than aft, so the leech closes (less twist)
      // and the foot gets fuller. Aft: more twist and a flatter foot.
      const jib = {
        angle0: POLYVALK.jibAngle(f),
        twist: Math.max(1, 4 + 20 * (1 - f) * Math.sqrt(load) + 16 * (0.5 - l)),
        depth: (z) => 0.14 - 0.04 * f * (1 - z) + 0.05 * (l - 0.5) * (1 - z),
        pos: () => 0.42,
      };
      return { main, jib };
    },
  };

  /*
   * Topaz 16: a catamaran without a boom. Battens over the full width hold the shape, and the
   * mast turns along with the sail by itself (not a rope you trim), so the luff stays smooth.
   * The sheet pulls straight on the clew, so the grootschoot
   * mostly sets the twist and the overloop (traveller) the angle. Cunningham: flatter, the
   * deepest point forward, and the top of the mast bends so the top opens. No
   * onderlijkstrekker.
   */
  const TOPAZ = {
    key: 'topaz',
    name: 'Topaz 16',
    rig: {
      main: {
        foot: 1.0, head: 8.0, mast: 8.0, boom: false,
        battens: [0.13, 0.28, 0.43, 0.58, 0.73, 0.87],
        // Full roach, a nearly square top.
        chord: (z) => 2.6 * (1 - 0.5 * Math.pow(z, 1.6)),
      },
      jib: {
        tack: [1.9, 0, 0.6],
        head: [0, 0, 6.0],
        chord: (z) => 1.25 * (1 - z),
      },
    },
    hull: { length: 4.72, beam: 2.25, mastFromBow: 1.9, freeboard: 0.5, cat: true },
    P: { mainArea: 11.6, jibArea: 2.7, rmMax: 3000, lpDepth: 0.4, speed: 1.35 },
    ropes: [
      { key: 'grootschoot', label: 'Grootschoot', start: 0.75, windStart: 0.9 },
      { key: 'overloop', label: 'Overloop', start: 0.7, windStart: 0.8, words: (v) => (v < 0.12 ? 'helemaal uit' : v < 0.45 ? 'uit' : v < 0.88 ? 'bijna midden' : 'midden') },
      { key: 'cunningham', label: 'Cunningham', start: 0.2, windStart: 0.2 },
      { key: 'fokkeschoot', label: 'Fokkeschoot', start: 0.7, windStart: 1 },
    ],
    // Angle of the foot of the mainsail: the overloop sets it, an eased sheet lets the clew out.
    boom: (g, o = 1) => lerp(24, 3, o) + 40 * Math.pow(1 - g, 1.5),
    jibAngle: (f) => lerp(40, 12, f),
    note: {
      overloop: (v) => `schoothoek ${Math.round(lerp(24, 3, v))}°`,
      fokkeschoot: (v) => `fok ${Math.round(TOPAZ.jibAngle(v))}°`,
    },
    shape(s, load = 1) {
      const g = s.grootschoot, o = s.overloop, c = s.cunningham, f = s.fokkeschoot;
      const main = {
        angle0: TOPAZ.boom(g, o),
        // The battens keep the leech stiff, so twist comes from the sheet (and a bent top).
        twist: 3 + 30 * (1 - g) * Math.sqrt(load) + 8 * c,
        // The battens hold the depth; the cunningham bends the mast and flattens the sail.
        depth: (z) => 0.12 - 0.04 * c * (0.4 + 0.6 * z),
        pos: (z) => 0.42 - 0.08 * c * (0.5 + 0.5 * z) + 0.02 * z,
      };
      const jib = {
        angle0: TOPAZ.jibAngle(f),
        twist: 4 + 18 * (1 - f) * Math.sqrt(load),
        depth: (z) => 0.12 - 0.03 * f * (1 - z),
        pos: () => 0.42,
      };
      return { main, jib };
    },
  };

  const BOATS = { vago: VAGO, polyvalk: POLYVALK, topaz: TOPAZ };
  // The boat of the site (AH.boatKey in core.js); the Vago when there is none (scripts).
  const boat = BOATS[AH.boatKey] || VAGO;

  /* ---------- Reading a shape ---------- */

  const LEVELS = [
    { key: 'boven', name: 'boven', z: 0.82 },
    { key: 'midden', name: 'midden', z: 0.5 },
    { key: 'onder', name: 'onder', z: 0.18 },
  ];

  // Section of sail `sl` (main or jib shape) at height z.
  function at(sl, z) {
    const depth = clamp(sl.depth(z), 0.02, 0.25);
    const pos = clamp(sl.pos(z), 0.25, 0.65);
    return {
      angle: sl.angle0 + sl.twist * Math.pow(z, 1.25),
      depth, pos,
      entry: entryAngle(depth, pos),
      exit: exitAngle(depth, pos),
    };
  }

  // Height above the water and luff point of a sail at z (boat frame, metres).
  function luffAt(rig, which, z) {
    if (which === 'main') return [0, 0, lerp(rig.main.foot, rig.main.head, z)];
    const t = rig.jib.tack, h = rig.jib.head;
    return [lerp(t[0], h[0], z), 0, lerp(t[2], h[2], z)];
  }

  // Points of a section in the boat frame: luff + chord + camber to leeward. On a gaff the
  // section starts at the gaffel, `lead` metres aft of the mast along its own chord.
  function sectionPts(rig, which, z, sec, n = 16, flutter = 0) {
    const len = rig[which].chord(z);
    const a = sec.angle * RAD;
    const c = [-Math.cos(a), Math.sin(a)];       // aft and to leeward
    const m = luffAt(rig, which, z), lead = rig[which].lead ? rig[which].lead(z) : 0;
    const L = [m[0] + c[0] * lead, m[1] + c[1] * lead, m[2]];
    const nrm = [Math.sin(a), Math.cos(a)];      // to leeward
    const out = [];
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      let b = camberAt(u, sec.depth, sec.pos);
      if (flutter) b = b * 0.3 + flutter * Math.sin(Math.PI * u) * 0.08;
      out.push([L[0] + (c[0] * u + nrm[0] * b) * len, L[1] + (c[1] * u + nrm[1] * b) * len, L[2]]);
    }
    return out;
  }

  // Which of the four properties does each rope change? Measured, not typed in: move the
  // rope from los to strak and see what changes.
  function affects(boat) {
    const base = {};
    boat.ropes.forEach((r) => { base[r.key] = 0.5; });
    const read = (s) => {
      const sh = boat.shape(s);
      const out = { hoek: 0, diepte: 0, punt: 0, twist: 0 };
      for (const k of ['main', 'jib']) {
        const lo = at(sh[k], 0), hi = at(sh[k], 1), mid = at(sh[k], 0.5);
        out[k] = { hoek: lo.angle, twist: hi.angle - lo.angle, diepte: (at(sh[k], 0.18).depth + mid.depth + at(sh[k], 0.82).depth) / 3, punt: (at(sh[k], 0.18).pos + mid.pos + at(sh[k], 0.82).pos) / 3 };
      }
      return out;
    };
    const res = {};
    boat.ropes.forEach((r) => {
      const a = read({ ...base, [r.key]: 0 }), b = read({ ...base, [r.key]: 1 });
      const ch = { hoek: false, diepte: false, punt: false, twist: false };
      for (const k of ['main', 'jib']) {
        if (Math.abs(b[k].hoek - a[k].hoek) > 3) ch.hoek = true;
        if (Math.abs(b[k].twist - a[k].twist) > 3) ch.twist = true;
        if (Math.abs(b[k].diepte - a[k].diepte) > 0.01) ch.diepte = true;
        if (Math.abs(b[k].punt - a[k].punt) > 0.03) ch.punt = true;
      }
      res[r.key] = ch;
    });
    return res;
  }

  /* ---------- Wind and forces ---------- */

  /*
   * Wind conditions: three, each asking for its own trim. tws10: werkelijke wind at 10 m
   * (knots); exp: how much stronger it blows higher up (wind gradient, strongest in light
   * air). Licht: underpowered, all the power you can get. Matig: just what the crew can
   * hold. Hard: overpowered, lose pressure. Gusts (vlagen) come on top, see evaluate().
   */
  const WINDS = {
    licht: { name: 'Licht', tws10: 6, exp: 0.24 },
    matig: { name: 'Matig', tws10: 12, exp: 0.17 },
    hard: { name: 'Hard', tws10: 17, exp: 0.13 },
  };
  const GUST = 6;                              // knots extra in a vlaag
  const STRIPS = 12;
  const COURSES = {
    // Aan de wind the helmsman steers on the tell-tales of the jib, so the angle to the wind
    // (twa) follows from the trim; 45 is only where the search starts. Halve and ruime wind
    // are fixed courses: you sail to the next buoy and trim for it.
    aandewind: { name: 'Aan de wind', twa: 45, steer: true },
    halvewind: { name: 'Halve wind', twa: 90 },
    ruim: { name: 'Ruime wind', twa: 130 },
  };
  const TWA_MIN = 26, TWA_MAX = 75;

  const twsAt = (w, h, gust = 0) => (w.tws10 + gust) * Math.pow(Math.max(h, 0.3) / 10, w.exp);

  /*
   * A section of a sail, in two dimensions: lift and profile drag at the effective angle of
   * attack alpha (deg), for depth d and deepest point p. Like AHM.sailCoeffs, but without
   * the effects of the finite height of the sail (less lift, induced drag): the lifting line
   * in evaluate() adds those, per height. Klappert below luffAt, overtrokken above stallAt.
   * Behind a stalled sail the drag grows with the depth: a full sail catches more wind on a
   * ruime koers.
   */
  const SEC = { slope: 0.6 * 2 * Math.PI, camber: 4, luff0: 8, luffDepth: 20, stall0: 12, stallPos: 10 };
  function section(alpha, d, p) {
    const a = Math.abs(alpha);
    const entry = (q) => Math.atan(2 * d / q) / RAD;
    const luffAt = SEC.luff0 + SEC.luffDepth * d + 0.35 * (entry(p) - entry(0.45));
    const fill = alpha <= 0 ? 0 : smooth((alpha - (luffAt - 5)) / 5);
    const stallAt = SEC.stall0 + 60 * d - SEC.stallPos * (p - 0.45);
    const lin = (x) => SEC.slope * Math.sin(Math.max(0, x - 3) * RAD) + SEC.camber * d;
    const clFlat = 1.15 * Math.sin(2 * a * RAD) + 2 * d * Math.cos(a * RAD);
    const w = smooth((a - stallAt) / 8);
    let cl = lin(Math.min(a, stallAt)) * (1 - w) + clFlat * w;
    const s2 = Math.pow(Math.sin(a * RAD), 2);
    let cd = (0.03 + 0.5 * d * d + 0.03 * cl * cl) * (1 - w) + (0.1 + 1.2 * s2 * (1 + 3 * (d - 0.1))) * w;
    cl *= fill;
    cd = cd * fill + 0.12 * (1 - fill);
    const state = fill < 0.6 ? 'klappert' : w > 0.35 ? 'overtrokken' : 'goed';
    return { cl, cd, state, luffAt, stallAt };
  }

  /*
   * Fixed geometry per boat: the strips of both sails (height, span, area) and the lifting
   * line. Each strip carries a horseshoe vortex; its two trailing vortices make a downwash at
   * every strip of both sails (K, per unit circulation). The deck works as a mirror, so a
   * sail that starts low (the fok) loses less than one with a gap below it (the grootzeil
   * above the boom). With a triangular sail the top gets the least downwash: without twist
   * the top stalls first.
   */
  const geoCache = {};
  function geometry(boat) {
    if (geoCache[boat.key]) return geoCache[boat.key];
    const rig = boat.rig, P = boat.P, deck = boat.hull.freeboard;
    const strips = [];
    for (const which of ['main', 'jib']) {
      const area = which === 'main' ? P.mainArea : P.jibArea;
      let tot = 0;
      for (let i = 0; i < STRIPS; i++) tot += rig[which].chord((i + 0.5) / STRIPS);
      for (let i = 0; i < STRIPS; i++) {
        const z = (i + 0.5) / STRIPS;
        // Heights above the deck, the mirror.
        const a = luffAt(rig, which, i / STRIPS)[2] - deck, b = luffAt(rig, which, (i + 1) / STRIPS)[2] - deck;
        const A = area * rig[which].chord(z) / tot;
        // x: the quarter chord, where the bound vortex sits.
        const m = luffAt(rig, which, z), c = A / (b - a);
        strips.push({ which, i, z, h: m[2], y: m[2] - deck, x: m[0] - 0.25 * c, a, b, A, c });
      }
    }
    // Downwash (m/s per m²/s of circulation) at strip i from the horseshoe of strip j, and
    // from its mirror image below the deck.
    const n = strips.length;
    const K = strips.map((si) => strips.map((sj) => downwash(si.y, si.x, sj)));
    // For each strip: where the other sail is at the same height (for the turn of the flow).
    strips.forEach((S) => { S.other = otherAt(strips, S.which === 'main' ? 'jib' : 'main', S.h); if (S.other) S.other.which = S.which === 'main' ? 'jib' : 'main'; });
    return (geoCache[boat.key] = { strips, K, n });
  }

  // Downwash at height y and x (forward) from a horseshoe of unit circulation over strip sj,
  // and from its mirror image. The trailing vortices run aft from the sail: ahead of a sail
  // (the fok ahead of the grootzeil) they push less, behind it more. They get a small core,
  // so a vortex of the one sail never passes right through the other.
  const CORE2 = 0.3 * 0.3;
  const leg = (d, dx) => (d / (d * d + CORE2)) * (1 - dx / Math.sqrt(dx * dx + d * d + CORE2));
  const downwash = (y, x, sj) => {
    const dx = x - sj.x;
    return (leg(y - sj.a, dx) - leg(y - sj.b, dx) + leg(y + sj.b, dx) - leg(y + sj.a, dx)) / (4 * Math.PI);
  };

  // Plan view (x forward, y to leeward) of a section of `which` at height h: its luff and the
  // unit vector along the chord. Null when the sail does not reach that height.
  function planAt(boat, sh, which, h) {
    const rig = boat.rig;
    const z0 = luffAt(rig, which, 0)[2], z1 = luffAt(rig, which, 1)[2];
    const z = (h - z0) / (z1 - z0);
    if (z < 0 || z > 1) return null;
    const sec = at(sh[which], z);
    const a = sec.angle * RAD;
    const dir = [-Math.cos(a), Math.sin(a)];
    const m = luffAt(rig, which, z), lead = rig[which].lead ? rig[which].lead(z) : 0;
    return { z, sec, dir, L: [m[0] + dir[0] * lead, m[1] + dir[1] * lead] };
  }

  /*
   * Fok and grootzeil together, per height: the bound vortex of each sail turns the flow at
   * the other. Ahead of the grootzeil the flow comes more from the side (the fok gets more
   * angle of attack: it can be sheeted closer and points higher); behind the fok it comes more
   * from ahead (the grootzeil gets less, and less still when you sheet the fok in). Both
   * sails as a few point vortices along the chord, the flow read at three points of the
   * other sail. Returns the turn of the flow in degrees, + = more from the side.
   */
  const SRC = [[0.1, 0.4], [0.3, 0.3], [0.5, 0.2], [0.7, 0.1]];
  const TGT = [0.25, 0.5, 0.75];
  function turnBy(src, gamma, tgt, chordS, chordT, V, awa) {
    if (!src || !tgt || !gamma) return 0;
    const s = awa * RAD;
    let sum = 0;
    for (const u of TGT) {
      const P = [tgt.L[0] + tgt.dir[0] * u * chordT, tgt.L[1] + tgt.dir[1] * u * chordT];
      let vx = 0, vy = 0;
      for (const [w, f] of SRC) {
        const Q = [src.L[0] + src.dir[0] * w * chordS, src.L[1] + src.dir[1] * w * chordS];
        const rx = P[0] - Q[0], ry = P[1] - Q[1];
        const r2 = Math.max(rx * rx + ry * ry, 0.04 * chordS * chordS);
        const g = gamma * f / (2 * Math.PI * r2);
        vx += -ry * g; vy += rx * g;
      }
      sum += (vx * Math.sin(s) + vy * Math.cos(s)) / V;
    }
    return sum / TGT.length / RAD;
  }
  // The point vortices overdo the push close to the other sail (the fok ends right at the
  // grootzeil). The factor for the fok is an estimate: it gets a few degrees more.
  const SLOT = { jib: 0.25, main: 1 };

  /*
   * Resistance of the hull (N) at boat speed v (m/s) with side force `side` (N): hull, the
   * leeway of zwaard and hull, windage, and a rudder that is turned. The Vago has its own hull
   * data. The Polyvalk and the Topaz use the resistance of the Vago, scaled to their sail
   * area and their speed factor: at the same trim they are speed × as fast.
   */
  const REF_AREA = 7.6 + 2.8;
  function resistance(boat, v, side, aws, awa, rudder) {
    const P = boat.P, f = P.speed, k = (P.mainArea + P.jibArea) / REF_AREA;
    const v0 = v / f, side0 = Math.max(0, side) / k;
    const hull = AHM.hullResistance(v0, P.hull || VAGO_HULL).total;
    const leeway = AHM.leewayFor(side0, v0);
    const lat = AHM.lateral(v0, Math.min(leeway, 30)).drag;
    const air = 0.5 * AHM.RHO_AIR * aws * aws * WINDAGE * Math.cos(awa * RAD);
    const rud = AHM.rudderForce(v0, Math.abs(rudder)).brake - AHM.rudderForce(v0, 0).brake;
    return { total: k * (hull + lat + rud + air), leeway };
  }
  // Speed (m/s) where the resistance equals the drive D, for this side force and wind: the
  // balance nearest to the current speed v. A boat that sails slowly drifts sideways (the
  // zwaard stalls), so there can be a second, slow balance; a boat underway stays near its own.
  function speedAt(boat, D, side, aws, awa, rudder, v) {
    const R = (u) => resistance(boat, u, side, aws, awa, rudder).total - D;
    let lo, hi;
    const u0 = Math.max(v, 0.1);
    if (R(u0) > 0) {
      hi = u0; lo = u0;
      do { hi = lo; lo *= 0.85; } while (lo > 0.05 && R(lo) > 0);
      if (lo <= 0.05) return 0.05;
    } else {
      lo = u0; hi = u0;
      do { lo = hi; hi *= 1.15; } while (hi < 20 && R(hi) < 0);
    }
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (R(mid) < 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  const VAGO_HULL = { lwl: 3.9, mass: 280 };
  // Drag area (Cd·A, m²) of hull, rig and two people in the air.
  const WINDAGE = 1.0;

  /*
   * Everything at once for one boat, rope setting and wind: shape, per sail and level the
   * wind and flow, the boat speed, and aan de wind the course the helmsman steers.
   * opts: { wind, course, gust (knots extra, for vlagen), twa (a fixed course instead of the
   * helmsman, for tests) }
   *
   * One loop finds three things together, each a little closer every round:
   *   - the circulation per strip (lifting line: the downwash per height),
   *   - the boat speed where drive = resistance (it changes the apparent wind),
   *   - aan de wind the twa: the helmsman steers so the tell-tales at the luff of the fok,
   *     halfway up, just stream (angle of attack at the edge of klapperen).
   */
  // Rounds: at least MIN_IT, at most MAX_IT, and stop when speed and course stand still.
  const MIN_IT = 8, MAX_IT = 150;
  function evaluate(boat, s, { wind = 'matig', course = 'aandewind', gust = 0, twa: fixed = null } = {}) {
    const w = WINDS[wind], C = COURSES[course], P = boat.P;
    const G = geometry(boat), st = G.strips, n = G.n;
    const KN = AHM.KN;
    const steer = C.steer && fixed == null;
    let twa = fixed == null ? C.twa : fixed;
    let v = 0.5 * twsAt(w, 3.5, gust) * KN * P.speed;
    let gam = new Float64Array(n);
    const windAt = (h) => {
      const tws = twsAt(w, h, gust);
      const a = AHM.apparent(tws, twa, v / KN);
      return { tws, aws: a.aws, awa: a.awa };
    };
    const A = new Float64Array(n * n), r = new Float64Array(n);
    const wa = new Array(n), Vs = new Float64Array(n), a0 = new Float64Array(n), turns = new Float64Array(n), secs = new Array(n);
    // Step sizes for speed and course: halved each time a step overshoots (changes sign),
    // a little larger while the steps keep the same direction.
    let gv = 0.7, gt = 0.8, dvPrev = 0, dtPrev = 0;
    let res = null, calm = 0, last = false, it = 0;
    for (; it < MAX_IT; it++) {
      if (it === MAX_IT - 1) last = true;
      const load = clamp(Math.pow(windAt(3.5).aws / 13, 2), 0.25, 2.2);
      const sh = boat.shape(s, load);
      // Per strip: wind, shape and the turn of the flow by the other sail.
      for (let i = 0; i < n; i++) {
        const S = st[i];
        wa[i] = windAt(S.h);
        Vs[i] = Math.max(wa[i].aws * KN, 0.3);
        const me = planAt(boat, sh, S.which, S.h);
        const O = S.other;
        const them = O ? planAt(boat, sh, O.which, S.h) : null;
        const gO = O ? lerp(gam[O.i0], gam[O.i1], O.t) : 0;
        // The turn feeds back (fok ↔ grootzeil), so it follows in small steps.
        const tn = them ? SLOT[S.which] * turnBy(them, gO, me, O.c, S.c, Vs[i], wa[i].awa) : 0;
        turns[i] = it === 0 ? tn : turns[i] + 0.35 * (tn - turns[i]);
        secs[i] = me.sec;
        a0[i] = wa[i].awa + turns[i] - me.sec.angle;
      }
      // Lifting line: the circulation per strip, with the section lift linearised around
      // the current angle of attack, solved for all strips at once.
      for (let i = 0; i < n; i++) {
        let wd = 0;
        for (let j = 0; j < n; j++) wd += G.K[i][j] * gam[j];
        const al = a0[i] - Math.atan(wd / Vs[i]) / RAD;
        const k1 = section(al, secs[i].depth, secs[i].pos), k2 = section(al + 0.5, secs[i].depth, secs[i].pos);
        const slope = Math.max(0, (k2.cl - k1.cl) / (0.5 * RAD));
        const b = k1.cl - slope * al * RAD;
        const f = 0.5 * st[i].c * slope;
        for (let j = 0; j < n; j++) A[i * n + j] = f * G.K[i][j];
        A[i * n + i] += 1;
        r[i] = 0.5 * Vs[i] * st[i].c * (b + slope * a0[i] * RAD);
      }
      const g1 = solve(A, r, n);
      for (let i = 0; i < n; i++) gam[i] += 0.6 * (g1[i] - gam[i]);
      // Forces with this circulation.
      let drive = 0, side = 0, heel = 0, mainSide = 0, jibSide = 0, posSum = 0, posW = 0;
      const out = last ? { main: [], jib: [] } : null;
      for (let i = 0; i < n; i++) {
        const S = st[i], sec = secs[i];
        let wd = 0;
        for (let j = 0; j < n; j++) wd += G.K[i][j] * gam[j];
        const ind = Math.atan(wd / Vs[i]) / RAD;
        const flow = wa[i].awa + turns[i] - ind;
        const alpha = flow - sec.angle;
        const k = section(alpha, sec.depth, sec.pos);
        const q = 0.5 * AHM.RHO_AIR * Vs[i] * Vs[i] * S.A, f = flow * RAD;
        const dr = q * (k.cl * Math.sin(f) - k.cd * Math.cos(f));
        const sd = q * (k.cl * Math.cos(f) + k.cd * Math.sin(f));
        drive += dr; side += sd;
        heel += sd * (S.h + P.lpDepth);
        if (S.which === 'main') { mainSide += sd; posSum += sec.pos * sd; posW += sd; } else jibSide += sd;
        if (last) out[S.which].push({ z: S.z, h: S.h, sec, wa: { ...wa[i], awa: flow }, ind, turn: turns[i], alpha, state: k.state, f: { drive: dr, side: sd, cl: k.cl, cd: k.cd } });
      }
      // The crew can hold rmMax. Above that the boat heels over: less sail to the wind, more
      // drift and a braking rudder. That costs more than the extra force brings.
      const depower = heel > P.rmMax ? Math.pow(P.rmMax / heel, 2.5) : 1;
      const heelRatio = heel / P.rmMax;
      // Roeruitslag (estimate): heeling pushes the sail force out to leeward, so the boat wants
      // to luff up; a deepest point further aft and more mainsail than jib do the same.
      const mainShare = mainSide / Math.max(1, mainSide + jibSide);
      const posMain = posW > 0 ? posSum / posW : 0.45;
      const share0 = P.mainArea / (P.mainArea + P.jibArea) - 0.02;
      const rudder = clamp(2 + 9 * Math.max(0, heelRatio - 0.6) + 25 * (posMain - 0.45) + 12 * (mainShare - share0), -6, 20);
      const wSail = windAt(3.5);
      const R = resistance(boat, v, side * Math.min(1, P.rmMax / Math.max(heel, 1)), wSail.aws * KN, wSail.awa, rudder);
      const D = drive * depower;
      res = { sh, out, drive: D, rawDrive: drive, side, heel, heelRatio, depower, rudder, load, R };
      if (last) break;
      // Speed: where the resistance equals this drive (the drive itself changes a little
      // with the speed, through the apparent wind: the next round takes that along).
      const vEq = speedAt(boat, D, side * Math.min(1, P.rmMax / Math.max(heel, 1)), wSail.aws * KN, wSail.awa, rudder, v);
      // The first rounds only settle the flow (circulation and turn) at the start speed.
      const dv = it < 4 ? 0 : vEq - v;
      gv = dv * dvPrev < 0 ? Math.max(0.04, gv * 0.5) : Math.min(0.8, gv * 1.2);
      dvPrev = dv;
      const v1 = v + gv * dv;
      let t1 = twa;
      if (steer && it >= 8) {
        // The helmsman: tell-tales at the luff of the fok, halfway up, at the edge. First the
        // boat gets going on the start course, then he steers, a little at a time: a helmsman
        // who luffs up hard before the boat sails, stops it.
        const jm = levelAt(boat, sh, 'jib', 0.5, windAt, gam);
        const dt = clamp(jm.luffAt - jm.alpha, -2, 2);
        gt = dt * dtPrev < 0 ? Math.max(0.05, gt * 0.5) : Math.min(1, gt * 1.2);
        dtPrev = dt;
        t1 = clamp(twa + gt * dt, TWA_MIN, TWA_MAX);
      }
      calm = Math.abs(v1 - v) < 2e-4 && Math.abs(t1 - twa) < 0.02 ? calm + 1 : 0;
      v = v1; twa = t1;
      if (it >= MIN_IT && calm >= 2 && (!steer || it >= 12)) last = true;   // one more round, to collect the results
    }
    const levels = {};
    for (const which of ['main', 'jib']) levels[which] = LEVELS.map((L) => ({ ...L, ...levelAt(boat, res.sh, which, L.z, windAt, gam) }));
    const bs = v / KN;
    const vmg = bs * Math.cos(twa * RAD);
    return {
      shape: res.sh, strips: res.out, levels, bs, twa, vmg, perf: C.steer ? vmg : bs,
      load: res.load, drive: res.drive, rawDrive: res.rawDrive, side: res.side, heel: res.heel,
      heelRatio: res.heelRatio, depower: res.depower, rudder: res.rudder,
      resistance: res.R.total, leeway: res.R.leeway, wind: w, gust, rounds: it + 1,
    };
  }

  // Gaussian elimination with partial pivoting, in place: A (n·n, row by row) and b are
  // overwritten, the answer ends up in b.
  function solve(A, b, n) {
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let i = c + 1; i < n; i++) if (Math.abs(A[i * n + c]) > Math.abs(A[p * n + c])) p = i;
      if (p !== c) {
        for (let j = 0; j < n; j++) { const t = A[c * n + j]; A[c * n + j] = A[p * n + j]; A[p * n + j] = t; }
        const t = b[c]; b[c] = b[p]; b[p] = t;
      }
      const d = A[c * n + c] || 1e-12;
      for (let i = c + 1; i < n; i++) {
        const f = A[i * n + c] / d;
        if (!f) continue;
        for (let j = c; j < n; j++) A[i * n + j] -= f * A[c * n + j];
        b[i] -= f * b[c];
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      let t = b[i];
      for (let j = i + 1; j < n; j++) t -= A[i * n + j] * b[j];
      b[i] = t / (A[i * n + i] || 1e-12);
    }
    return b;
  }

  // Flow at a level (z) of one sail: the same downwash and turn as its strips.
  function levelAt(boat, sh, which, z, windAt, gam) {
    const G = geometry(boat);
    const h = luffAt(boat.rig, which, z)[2];
    const wa = windAt(h);
    const V = Math.max(wa.aws * AHM.KN, 0.3);
    const x = luffAt(boat.rig, which, z)[0] - 0.25 * chordOf(G.strips, which, h);
    let wdown = 0;
    for (let j = 0; j < G.n; j++) wdown += gam[j] * downwash(h - boat.hull.freeboard, x, G.strips[j]);
    const ind = Math.atan(wdown / V) / RAD;
    const other = which === 'main' ? 'jib' : 'main';
    const me = planAt(boat, sh, which, h), them = planAt(boat, sh, other, h);
    const O = them ? otherAt(G.strips, other, h) : null;
    const turn = O ? SLOT[which] * turnBy(them, lerp(gam[O.i0], gam[O.i1], O.t), me, O.c, chordOf(G.strips, which, h), V, wa.awa) : 0;
    const flow = wa.awa - ind + turn;
    const sec = me.sec;
    const alpha = flow - sec.angle;
    const k = section(alpha, sec.depth, sec.pos);
    return { sec, h, wa: { ...wa, awa: flow }, alpha, ind, turn, state: k.state, luffAt: k.luffAt, stallAt: k.stallAt };
  }

  // The strips of sail `which` around height h: two indices, a weight and the chord there.
  // Null when the sail does not reach that height.
  function otherAt(strips, which, h) {
    const list = strips.map((S, i) => ({ S, i })).filter((x) => x.S.which === which);
    if (h < list[0].S.a || h > list[list.length - 1].S.b) return null;
    if (h <= list[0].S.h) return { i0: list[0].i, i1: list[0].i, t: 0, c: list[0].S.c };
    for (let k = 1; k < list.length; k++) {
      const p = list[k - 1], q = list[k];
      if (h <= q.S.h) { const t = (h - p.S.h) / (q.S.h - p.S.h); return { i0: p.i, i1: q.i, t, c: lerp(p.S.c, q.S.c, t) }; }
    }
    const e = list[list.length - 1];
    return { i0: e.i, i1: e.i, t: 0, c: e.S.c };
  }
  const chordOf = (strips, which, h) => { const o = otherAt(strips, which, h); return o ? o.c : strips.find((S) => S.which === which).c; };

  /*
   * The best setting for a wind and course: the most speed, aan de wind the most speed
   * towards the wind (VMG). A coarse search over all ropes; the best few points of it are
   * then fine-tuned, down to the slider step of 1%. With a gust (whole knots): fine-tuned
   * from the best setting of one knot less. The search takes a while, so the results are
   * computed once (scripts/aerohydro-best.js) and stored in zeilvorm-best.js; best() reads
   * them from there and only searches when a result is missing.
   */
  const bestCache = {};
  let TABLE = {};
  function refine(boat, s0, opts) {
    const keys = boat.ropes.map((r) => r.key);
    // Moves: one rope, or two ropes at once. With the crew at its limit the best settings
    // lie on a narrow ridge, and there one rope alone gets stuck.
    const dirs = [];
    keys.forEach((k, i) => {
      dirs.push({ [k]: 1 }, { [k]: -1 });
      keys.slice(i + 1).forEach((q) => { for (const a of [-1, 1]) for (const b of [-1, 1]) dirs.push({ [k]: a, [q]: b }); });
    });
    let s = { ...s0 }, v = evaluate(boat, s, opts).perf;
    for (const step of [0.1, 0.05, 0.02, 0.01]) {
      for (let more = true; more;) {
        more = false;
        for (const dir of dirs) {
          // Keep going in this direction while it helps.
          for (;;) {
            const t = { ...s };
            for (const k in dir) t[k] = Math.round(clamp(s[k] + dir[k] * step, 0, 1) * 100) / 100;
            if (keys.every((k) => t[k] === s[k])) break;
            const tv = evaluate(boat, t, opts).perf;
            if (tv <= v + 1e-9) break;
            s = t; v = tv; more = true;
          }
        }
      }
    }
    return { s, perf: v };
  }
  function search(boat, wind, course, gust = 0) {
    const opts = { wind, course, gust };
    if (gust > 0) return refine(boat, best(boat, wind, course, gust - 1).s, opts);
    const keys = boat.ropes.map((r) => r.key);
    const grid = [0, 0.25, 0.5, 0.75, 1];
    const top = [];                            // the best few grid points
    const s = {};
    const rec = (i) => {
      if (i === keys.length) {
        top.push({ s: { ...s }, perf: evaluate(boat, s, opts).perf });
        if (top.length > 24) { top.sort((a, b) => b.perf - a.perf); top.length = 6; }
        return;
      }
      for (const g of grid) { s[keys[i]] = g; rec(i + 1); }
    };
    rec(0);
    // And random points between the grid (always the same ones): the ridge where the crew
    // just holds the boat can run between grid points.
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const extra = [];
    for (let k = 0; k < 600; k++) {
      const r = Object.fromEntries(keys.map((key) => [key, Math.round(rnd() * 100) / 100]));
      extra.push({ s: r, perf: evaluate(boat, r, opts).perf });
    }
    top.sort((a, b) => b.perf - a.perf);
    extra.sort((a, b) => b.perf - a.perf);
    let out = null;
    for (const t of top.slice(0, 6).concat(extra.slice(0, 6))) {
      const r = refine(boat, t.s, opts);
      if (!out || r.perf > out.perf) out = r;
    }
    return out;
  }
  const bestId = (boat, wind, course, gust) => `${boat.key} ${wind} ${course} ${gust}`;
  function best(boat, wind, course, gust = 0) {
    const id = bestId(boat, wind, course, gust);
    if (bestCache[id]) return bestCache[id];
    const opts = { wind, course, gust };
    let r;
    if (TABLE[id]) {
      const e = evaluate(boat, TABLE[id], opts);
      r = { s: { ...TABLE[id] }, perf: e.perf, ev: e, fromTable: true };
    } else {
      r = search(boat, wind, course, gust);
      r.ev = evaluate(boat, r.s, opts);
    }
    return (bestCache[id] = r);
  }
  // The stored best settings (zeilvorm-best.js).
  function setBest(t) { TABLE = t || {}; for (const k in bestCache) delete bestCache[k]; }

  // Boat speed (knots) with the best trim for this wind and course.
  const boatSpeed = (windKey, courseKey, b = VAGO) => best(b, windKey, courseKey).ev.bs;

  window.AHZ = {
    // De boot van dit moment: met een bootknop (bootknop.js) volgt hij de gekozen boot.
    get boat() { return BOATS[AH.boatKey] || boat; },
    BOATS, LEVELS, WINDS, COURSES, GUST,
    camberAt, entryAngle, exitAngle, at, luffAt, sectionPts, affects,
    words, twsAt, boatSpeed, evaluate, best, search, setBest, section, bestId,
  };
})();
