/*
 * Vinea-theorie: kopie van Zeilnerd schip.js. Nieuw: mooiere zijaanzichten (side): opbouw met stuurhut op
 * een kolom, luikenkap, containers met ribbels, een riviercruiseschip met dekken, zonnedek en patrijspoorten.
 *
 * The big ship of the module Grote schepen (window.AHS): sizes, loading, the physics that
 * all its visualizations share, and the drawings (side, top, section).
 *
 * Ship frame: x from the stern (0) to the bow (L), heights above the water (m, up positive).
 * Three kinds of ship, all 110 × 11.4 m (class Va, as on the Prinses Margrietkanaal):
 *   vracht      dry cargo: low when loaded; empty the bow sticks out high.
 *   container   loaded it carries up to four layers of containers, higher than the wheelhouse;
 *               the wheelhouse can rise 11 m, so that even full the dode hoek stays under 350 m.
 *   passagier   a river cruise ship: high decks, the wheelhouse at the front, the draught
 *               hardly changes.
 * Numbers that are estimates are marked as such. Sources: docs/zeilnerd-grote-schepen-voorstel.md.
 */
(() => {
  'use strict';

  const G = 9.81, RHO = 1000, KMH = 1 / 3.6;

  const TYPES = {
    vracht: {
      name: 'vrachtschip', L: 110, B: 11.4, H: 3.6, Tleeg: 0.9, Tvol: 3.2, Cb: 0.85,
      eyeX: 7, eye: 3.2, lift: 4,       // eye of the skipper above the deck; the wheelhouse can rise 4 m
      bowRise: 1.1,                     // the bow (with its anchor deck) above the deck
    },
    container: {
      name: 'containerschip', L: 110, B: 11.4, H: 3.6, Tleeg: 1.2, Tvol: 3.0, Cb: 0.85,
      eyeX: 7, eye: 3.2, lift: 11, bowRise: 1.1,  // the wheelhouse rises above the containers
      tiers: 4,                         // layers of containers when full (2.6 m each)
    },
    passagier: {
      name: 'passagiersschip', L: 110, B: 11.4, H: 3.2, Tleeg: 1.5, Tvol: 1.7, Cb: 0.75,
      eyeX: 96, eye: 0, lift: 0, bowRise: 0.4,
      decks: 2,                         // decks above the hull, 2.7 m each; the wheelhouse on top, at the front
    },
  };
  const CONT = 2.6, HATCH = 1.2, DECK = 2.7;

  /*
   * The ship of a kind and a loading (0 empty .. 1 full), and how high the wheelhouse is
   * raised (m). Returns sizes, mass, the outline above the water and where the skipper looks
   * from.
   */
  function ship(kind = 'vracht', load = 1, lift = 0) {
    const k = TYPES[kind];
    const T = k.Tleeg + (k.Tvol - k.Tleeg) * load;
    const fb = k.H - T;                                   // freeboard: deck above the water
    const mass = k.L * k.B * T * k.Cb * RHO;              // kg (fresh water)
    const holdA = 16, holdB = k.L - 9;                    // the cargo hold, from the stern
    // The outline above the water as boxes [x0, x1, top], from stern to bow.
    const boxes = [[0, k.L, fb]];
    let tiers = 0;
    if (kind === 'vracht') boxes.push([holdA, holdB, fb + HATCH]);
    if (kind === 'container') {
      tiers = Math.round(load * k.tiers);
      boxes.push([holdA, holdB, fb + HATCH * 0.4 + tiers * CONT]);
    }
    if (kind === 'passagier') boxes.push([6, k.L - 6, fb + k.decks * DECK]);
    boxes.push([k.L - 7, k.L, fb + k.bowRise]);           // the bow
    // The wheelhouse and the eye of the skipper.
    const deckTop = kind === 'passagier' ? fb + k.decks * DECK : fb;
    const eyeH = deckTop + (kind === 'passagier' ? 1.8 : k.eye + Math.min(lift, k.lift));
    const wheel = kind === 'passagier' ? [k.eyeX - 4, k.eyeX + 3, eyeH + 0.9] : [k.eyeX - 4, k.eyeX + 4, eyeH + 0.9];
    const top = Math.max(wheel[2], ...boxes.map((b) => b[2]));
    // Side area above the water (m²): for the wind.
    const xs = [];
    for (let x = 0; x <= k.L; x += 1) xs.push(Math.max(...boxes.filter((b) => x >= b[0] && x <= b[1]).map((b) => b[2]), x >= wheel[0] && x <= wheel[1] ? wheel[2] : 0));
    const windArea = xs.reduce((a, h) => a + h, 0);
    return { kind, k, load, lift, T, fb, mass, boxes, tiers, eyeX: k.eyeX, eyeH, wheel, top, windArea, L: k.L, B: k.B };
  }

  /*
   * Dode hoek: how far in front of the bow (m) the skipper cannot see a thing of height h
   * (m above the water). The sight line runs from his eye over the highest edge ahead of him.
   * Infinity when something ahead is higher than his eye (high containers).
   */
  function blindAhead(s, h) {
    let far = s.L - s.eyeX;                               // at least to the bow
    for (const [x0, x1, top] of s.boxes) {
      for (const x of [x0, x1]) {
        if (x <= s.eyeX + 1) continue;
        if (top >= s.eyeH - 0.05) return Infinity;
        if (top <= h) continue;
        far = Math.max(far, (x - s.eyeX) * (s.eyeH - h) / (s.eyeH - top));
      }
    }
    return Math.max(0, far - (s.L - s.eyeX));
  }
  // The edge that sets the sight line (for the drawing): [x, top] or null.
  function sightEdge(s, h) {
    let best = null, far = -1;
    for (const [x0, x1, top] of s.boxes) {
      for (const x of [x0, x1]) {
        if (x <= s.eyeX + 1 || top <= h) continue;
        const d = top >= s.eyeH - 0.05 ? Infinity : (x - s.eyeX) * (s.eyeH - h) / (s.eyeH - top);
        if (d > far) { far = d; best = [x, top]; }
      }
    }
    return best;
  }

  /*
   * Zuiging: a ship at speed V (m/s) in a channel W wide and D deep pushes water away. It
   * flows back along the ship (return current u) and the water beside it drops (z). Two rules
   * (Schijf): no water is lost, A_c·V = (A_c − A_s − W·z)(V + u), and faster water stands
   * lower, z = ((V + u)² − V²) / 2g. Returns { u, z, ok }; ok is false when the ship is too
   * fast for the channel (no calm solution: it would have to climb its own bow wave).
   */
  function schijf(V, W, D, T, B) {
    const Ac = W * D, As = B * T;
    const F = (z) => {
      const free = Ac - As - W * z;
      if (free <= 0) return -1;
      const u = V * Ac / free - V;
      return ((V + u) ** 2 - V ** 2) / (2 * G) - z;
    };
    // F(0) > 0; the calm solution is the first z where F crosses zero.
    const zMax = (Ac - As) / W;
    let lo = 0, hi = null;
    const n = 400;
    for (let i = 1; i <= n; i++) {
      const z = zMax * i / n;
      if (F(z) <= 0) { hi = z; break; }
      lo = z;
    }
    if (hi === null) return { u: NaN, z: NaN, ok: false };
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (F(m) > 0) lo = m; else hi = m; }
    const z = (lo + hi) / 2;
    const u = V * Ac / (Ac - As - W * z) - V;
    // Past the minimum of F the solution is the unstable (supercritical) one.
    return { u, z, ok: z < zMax * 0.6 && u < 3 * V };
  }

  /*
   * Inzinking (squat, m): a fast ship sinks deeper, more so in a narrow channel. Barrass:
   * δ = Cb · S^0.81 · V^2.08 / 20, with V in knots and S = A_s / A_c the blockage.
   */
  function squat(s, V, W, D) {
    const S = Math.min(0.5, s.B * s.T / (W * D));
    return s.k.Cb * Math.pow(S, 0.81) * Math.pow(V / 0.5144, 2.08) / 20;
  }

  /*
   * Noodstop: full astern from speed V (m/s). The water resists more at speed (R = R0·(v/Vs)²,
   * R0 the resistance at service speed Vs) and the screw pulls back with Frev. Both are
   * estimates for a 110 m ship of about 1500 kW. Returns { dist, time, path: [[t, x, v]] }.
   */
  function stop(s, V, { Frev = 70e3 } = {}) {
    const Vs = 15 * KMH;
    const R0 = 95e3 * Math.pow(s.T / 3.2, 0.6);           // N at 15 km/h (estimate)
    const m = s.mass * 1.08;                             // plus the water that moves along
    let v = V, x = 0, t = 0;
    const dt = 0.25, path = [[0, 0, v]];
    while (v > 0.02 && t < 3600) {
      const a = (Frev + R0 * (v / Vs) ** 2) / m;
      v = Math.max(0, v - a * dt);
      x += v * dt; t += dt;
      path.push([t, x, v]);
    }
    return { dist: x, time: t, path };
  }

  // The fastest a ship goes (m/s): a modern empty ship over 20 km/h (Rijkswaterstaat).
  const vMax = (s) => (15 + 6 * (1 - s.load)) * KMH;

  /* ---------- Drawings ---------- */

  const C = () => AH.C;
  const HULL = '#2b3550', BOTTOM = '#8a3b33', WHEEL = '#ffffff';
  const CONT_COLORS = ['#d9534f', '#2f80ed', '#e8a33d', '#2e9e4f', '#7b3fbf', '#5b6785'];

  /*
   * Side view: stern left, bow right, the water at y = 0. sx and sy are pixels per metre
   * (sy may be larger: heights drawn larger than lengths). set({ kind, load, lift }).
   */
  function side(parent, { sx = 4, sy = sx } = {}) {
    const g = AH.el('g', {}, parent);
    const back = AH.el('g', {}, g);                   // accommodation and the wheelhouse column, behind the hull line
    const under = AH.el('path', { fill: BOTTOM, stroke: C().hullLine, 'stroke-width': 1.2 }, g);
    const hull = AH.el('path', { fill: HULL, stroke: C().hullLine, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g);
    const deco = AH.el('g', {}, g);                   // stripe, portholes, anchor
    const cargo = AH.el('g', {}, g);
    const wheel = AH.el('g', {}, g);
    const P = (x, h) => [x * sx, -h * sy];
    const R = (x0, x1, h0, h1, a, p) => AH.el('rect', { x: Math.min(x0, x1) * sx, y: -Math.max(h0, h1) * sy, width: Math.abs(x1 - x0) * sx, height: Math.abs(h1 - h0) * sy, ...a }, p);
    const line = (pts, a, p) => AH.el('path', { d: AH.pathD(pts.map(([x, h]) => P(x, h))), fill: 'none', ...a }, p);
    const lw = Math.max(0.6, Math.min(1.2, sx / 3));  // thin lines scale a little with the drawing
    const api = {
      el: g, sx, sy, s: null,
      set({ kind = 'vracht', load = 1, lift = 0 } = {}) {
        const s = ship(kind, load, lift);
        api.s = s;
        const L = s.L, fb = s.fb, T = s.T, br = s.k.bowRise;
        const pas = kind === 'passagier';
        // Hull: a rounded stern, a raised bow deck and a raked stem. The physics only uses the boxes.
        const stern = [P(0, fb), P(-0.6, fb * 0.55), P(0.4, fb * 0.15), P(1.4, 0)];
        const bow = [P(L - 7, fb), P(L - 6.4, fb + br), P(L, fb + br), P(L - 1.2, fb * 0.45), P(L - 2.6, 0)];
        AH.attr(hull, { d: AH.pathD([...stern.reverse(), ...bow], true), fill: pas ? '#ffffff' : HULL });
        AH.attr(under, { d: AH.pathD([P(1.4, 0), P(L - 2.6, 0), P(L - 3.6, -T * 0.55), P(L - 5.5, -T), P(4, -T), P(1.2, -T * 0.5)], true) });
        deco.textContent = '';
        if (pas) {
          // Dark band at the waterline and a row of cabin windows in the white hull.
          AH.el('path', { d: AH.pathD([P(1.2, 0), P(L - 2.6, 0), P(L - 2.1, fb * 0.3), P(0.6, fb * 0.3)], true), fill: '#2b3a67' }, deco);
          for (let x = 8; x < L - 12; x += 4.2) R(x, x + 2.4, fb * 0.5, fb * 0.8, { fill: '#9cc3e6', stroke: C().hullLine, 'stroke-width': lw * 0.6, rx: 0.3 * sx }, deco);
          AH.el('path', { d: AH.pathD([P(0, fb), P(L, fb + br)]), stroke: C().hullLine, 'stroke-width': lw, fill: 'none' }, deco);
        } else {
          // Onbeladen komt de rode onderkant boven water: van de waterlijn tot waar die beladen ligt.
          const red = Math.min(s.k.Tvol - T, fb * 0.45);
          if (red > 0.15) AH.el('path', { d: AH.pathD([P(1.4, 0), P(L - 2.6, 0), P(L - 1.2 - 1.4 * red / fb, red), P(0.4 + 0.4 * red / fb, red)], true), fill: BOTTOM, stroke: C().hullLine, 'stroke-width': lw * 0.6 }, deco);
          // A light stripe under the deck edge and the anchor at the bow.
          line([[0.2, fb - 0.35], [L - 7, fb - 0.35], [L - 6.6, fb + br - 0.35], [L - 0.4, fb + br - 0.35]], { stroke: '#c9d3e6', 'stroke-width': Math.max(1, 0.25 * sy) }, deco);
          AH.el('circle', { cx: (L - 3.2) * sx, cy: -(fb * 0.55) * sy, r: Math.max(1.5, 0.45 * sy), fill: '#5b6785', stroke: C().hullLine, 'stroke-width': lw * 0.6 }, deco);
          // A mast with a light on the bow deck.
          line([[L - 3, fb + br], [L - 3, fb + br + 2.4]], { stroke: C().hullLine, 'stroke-width': lw * 1.4 }, deco);
        }
        cargo.textContent = '';
        if (kind === 'vracht' || (kind === 'container' && s.tiers === 0)) {
          // Hatch covers: a coaming with panels, a slightly curved top.
          const [a, b] = [16, L - 9], top = kind === 'vracht' ? s.boxes[1][2] : fb + HATCH;
          R(a, b, fb, top - 0.25, { fill: '#55607a', stroke: C().hullLine, 'stroke-width': lw }, cargo);
          const n = Math.round((b - a) / 6.5);
          for (let i = 0; i < n; i++) {
            const x0 = a + i * (b - a) / n, x1 = a + (i + 1) * (b - a) / n;
            AH.el('path', { d: AH.pathD([P(x0 + 0.15, top - 0.25), P(x0 + 0.5, top), P(x1 - 0.5, top), P(x1 - 0.15, top - 0.25)], true), fill: '#7d889f', stroke: C().hullLine, 'stroke-width': lw * 0.7 }, cargo);
          }
        }
        if (kind === 'container' && s.tiers > 0) {
          const [a, b] = s.boxes[1];
          const n = Math.floor((b - a) / 12.2);
          R(a, b, fb, fb + HATCH * 0.4, { fill: '#55607a', stroke: C().hullLine, 'stroke-width': lw }, cargo);
          for (let t = 0; t < s.tiers; t++) {
            for (let i = 0; i < n; i++) {
              const x0 = a + 0.3 + i * 12.2, y0 = fb + HATCH * 0.4 + t * CONT;
              const col = CONT_COLORS[(i * 3 + t * 2) % CONT_COLORS.length];
              cargo.appendChild(R(x0, x0 + 12, y0, y0 + CONT, { fill: col, stroke: C().hullLine, 'stroke-width': lw * 0.8 }));
              // Ribs of the corrugated sides.
              for (let r = 1; r < 8; r++) line([[x0 + r * 1.5, y0 + 0.25], [x0 + r * 1.5, y0 + CONT - 0.25]], { stroke: '#000', 'stroke-opacity': 0.18, 'stroke-width': lw * 0.6 }, cargo);
            }
          }
        }
        if (pas) {
          const [a, b] = s.boxes[1];
          for (let d = 0; d < s.k.decks; d++) {
            const y0 = fb + d * DECK;
            // The front of each deck steps back a little and is rounded: a river cruise ship.
            const front = b - d * 1.5;
            cargo.appendChild(AH.el('path', { d: AH.pathD([P(a, y0), P(front + 1.2, y0), P(front + 0.4, y0 + DECK), P(a + 0.8, y0 + DECK)], true), fill: '#f7f8fb', stroke: C().hullLine, 'stroke-width': lw }));
            cargo.appendChild(R(a + 2, front - 1, y0 + DECK * 0.3, y0 + DECK * 0.78, { fill: '#7fb0dc', stroke: C().hullLine, 'stroke-width': lw * 0.6 }));
            for (let x = a + 6; x < front - 2; x += 5) line([[x, y0 + DECK * 0.3], [x, y0 + DECK * 0.78]], { stroke: '#f7f8fb', 'stroke-width': lw * 1.2 }, cargo);
          }
          // Sun deck: railing and two awnings.
          const sd = fb + s.k.decks * DECK;
          line([[a + 1, sd + 1], [b - 4, sd + 1]], { stroke: C().hullLine, 'stroke-width': lw * 0.8 }, cargo);
          for (let x = a + 1; x <= b - 4; x += 3) line([[x, sd], [x, sd + 1]], { stroke: C().hullLine, 'stroke-width': lw * 0.6 }, cargo);
          for (const [x0, x1] of [[a + 14, a + 26], [a + 40, a + 52]]) {
            cargo.appendChild(R(x0, x1, sd + 1.8, sd + 2.2, { fill: '#e8a33d', stroke: C().hullLine, 'stroke-width': lw * 0.6 }));
            line([[x0 + 0.5, sd], [x0 + 0.5, sd + 1.8]], { stroke: C().hullLine, 'stroke-width': lw * 0.6 }, cargo);
            line([[x1 - 0.5, sd], [x1 - 0.5, sd + 1.8]], { stroke: C().hullLine, 'stroke-width': lw * 0.6 }, cargo);
          }
        }
        // Accommodation at the stern (cargo ships), and the wheelhouse on top: on a column when raised.
        back.textContent = '';
        wheel.textContent = '';
        const [w0, w1, wt] = s.wheel;
        const wb = wt - 2.3;                             // wheelhouse: 2.3 m high
        if (!pas) {
          const q = fb + 1.8;
          back.appendChild(R(0.6, 11, fb - 0.2, q, { fill: '#e9edf5', stroke: C().hullLine, 'stroke-width': lw }));
          for (let x = 2; x < 10; x += 2.6) back.appendChild(R(x, x + 1.4, fb + 0.6, fb + 1.3, { fill: '#4f6d8f' }));
          if (wb > q + 0.05) back.appendChild(R(w0 + 2.6, w1 - 2.6, q, wb, { fill: '#c3cad8', stroke: C().hullLine, 'stroke-width': lw }));
        }
        AH.el('path', { d: AH.pathD([P(w0, wb), P(w1 - 0.4, wb), P(w1 + 0.4, wt - 0.6), P(w1, wt), P(w0, wt)], true), fill: WHEEL, stroke: C().hullLine, 'stroke-width': 1.2 }, wheel);
        AH.el('path', { d: AH.pathD([P(w0 + 0.6, wt - 0.55), P(w1 + 0.1, wt - 0.55), P(w1 + 0.3, wt - 1.3), P(w0 + 0.6, wt - 1.3)], true), fill: '#4f6d8f' }, wheel);
        line([[w0 - 0.3, wt + 0.05], [w1 + 0.3, wt + 0.05]], { stroke: C().hullLine, 'stroke-width': lw * 1.6 }, wheel);
        return api;
      },
      // Ship metres to coordinates of the group's parent (before any transform of g).
      at(x, h) { return P(x, h); },
      pose(p) { AH.attr(g, { transform: `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})` }); return api; },
    };
    return api;
  }

  /*
   * Top view: the bow points along the heading (a bearing, 0 = up). pose(pos, heading) with
   * pos the middle of the ship. set({ kind, load }).
   */
  function top(parent, { s = 3 } = {}) {
    const g = AH.el('g', {}, parent);
    const inner = AH.el('g', {}, g);
    const api = {
      el: g, s, ship: null,
      set({ kind = 'vracht', load = 1 } = {}) {
        const sh = ship(kind, load);
        api.ship = sh;
        inner.textContent = '';
        const L = sh.L, B = sh.B, hl = L / 2, hb = B / 2;
        const P = (x, y) => [y * s, (hl - x) * s];          // x from the stern, y to starboard
        const outline = [P(0, -hb + 0.6), P(0.5, -hb), P(L - 9, -hb), P(L - 3, -hb * 0.7), P(L, -hb * 0.25), P(L, hb * 0.25), P(L - 3, hb * 0.7), P(L - 9, hb), P(0.5, hb), P(0, hb - 0.6)];
        AH.el('path', { d: AH.pathD(outline, true), fill: HULL, stroke: C().hullLine, 'stroke-width': 1.2 }, inner);
        if (kind === 'vracht') {
          // Luikenkap: losse luiken dwars over het ruim, zodat je het schip herkent als vrachtschip.
          AH.el('path', { d: AH.pathD([P(16, -hb + 1), P(L - 9, -hb + 1), P(L - 9, hb - 1), P(16, hb - 1)], true), fill: '#7d889f', stroke: C().hullLine, 'stroke-width': 0.8 }, inner);
          const n = Math.round((L - 25) / 6.5);
          for (let i = 1; i < n; i++) {
            const x = 16 + i * (L - 25) / n;
            AH.el('path', { d: AH.pathD([P(x, -hb + 1), P(x, hb - 1)]), stroke: '#55607a', 'stroke-width': Math.max(0.6, s * 0.25), fill: 'none' }, inner);
          }
          // Opbouw achterop (woning) onder de stuurhut.
          AH.el('path', { d: AH.pathD([P(0.8, -hb + 1), P(11, -hb + 1), P(11, hb - 1), P(0.8, hb - 1)], true), fill: '#e9edf5', stroke: C().hullLine, 'stroke-width': 0.8 }, inner);
        }
        if (kind === 'container' && sh.tiers > 0) {
          for (let x = 16; x + 12 <= L - 9; x += 12.2) {
            for (let r = 0; r < 4; r++) {
              AH.el('rect', { x: (-hb + 1 + r * 2.4) * s, y: (hl - x - 12) * s, width: 2.3 * s, height: 12 * s, fill: CONT_COLORS[(Math.round(x) + r) % CONT_COLORS.length], stroke: C().hullLine, 'stroke-width': 0.5 }, inner);
            }
          }
        }
        if (kind === 'passagier') AH.el('path', { d: AH.pathD([P(6, -hb + 0.6), P(L - 6, -hb + 0.6), P(L - 6, hb - 0.6), P(6, hb - 0.6)], true), fill: '#f4f6fb', stroke: C().hullLine, 'stroke-width': 0.8 }, inner);
        const [w0, w1] = sh.wheel;
        AH.el('path', { d: AH.pathD([P(w0, -hb + 1.2), P(w1, -hb + 1.2), P(w1, hb - 1.2), P(w0, hb - 1.2)], true), fill: WHEEL, stroke: C().hullLine, 'stroke-width': 1 }, inner);
        return api;
      },
      pose(pos, heading = 0) { AH.attr(g, { transform: `translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)}) rotate(${heading.toFixed(2)})` }); return api; },
      // A point of the ship (x from the stern, y to starboard, m) in the coordinates of parent.
      toParent(x, y, pos, heading) {
        const L = api.ship.L;
        return AH.V.add(pos, AH.V.rot([y * s, (L / 2 - x) * s], heading));
      },
    };
    return api;
  }

  /*
   * Cross-section, looking from behind: the water at y = 0. set({ kind, load, sink }) where
   * sink lowers the ship (squat). Returns the drawing group.
   */
  function section(parent, { s = 10 } = {}) {
    const g = AH.el('g', {}, parent);
    const api = {
      el: g,
      set({ kind = 'vracht', load = 1, sink = 0 } = {}) {
        const sh = ship(kind, load);
        g.textContent = '';
        const hb = sh.B / 2, fb = sh.fb, T = sh.T + sink;
        const r = 0.8;
        const P = (x, h) => [x * s, -h * s];
        AH.el('path', { d: AH.pathD([P(-hb, fb), P(hb, fb), P(hb, 0), P(-hb, 0)], true), fill: HULL, stroke: C().hullLine, 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, g);
        AH.el('path', { d: AH.pathD([P(-hb, 0), P(hb, 0), P(hb, -T + r), P(hb - r, -T), P(-hb + r, -T), P(-hb, -T + r)], true), fill: BOTTOM, stroke: C().hullLine, 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, g);
        // Hatches, containers or decks on top.
        const tp = sh.boxes[1][2];
        const w = kind === 'container' ? hb - 0.6 : hb - 1;
        const ns = { stroke: C().hullLine, 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' };
        if (tp > fb && kind === 'vracht') {
          // Luikenkap in doorsnede: een opstaande rand langs het gangboord en een licht gebold dak.
          const c = fb + (tp - fb) * 0.45;
          AH.el('path', { d: AH.pathD([P(-w, fb), P(w, fb), P(w, c), P(w * 0.8, tp - 0.15), P(0, tp), P(-w * 0.8, tp - 0.15), P(-w, c)], true), fill: '#7d889f', ...ns }, g);
          AH.el('path', { d: AH.pathD([P(-w, c), P(w, c)]), fill: 'none', ...ns, stroke: '#55607a' }, g);
        } else if (tp > fb) AH.el('rect', { x: -w * s, y: -tp * s, width: 2 * w * s, height: (tp - fb) * s, fill: kind === 'container' ? '#d9534f' : kind === 'passagier' ? '#f4f6fb' : '#6f7a94', ...ns }, g);
        api.ship = sh;
        api.T = T;
        return api;
      },
      pose(p) { AH.attr(g, { transform: `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})` }); return api; },
    };
    return api;
  }

  /*
   * Masts of the small boats (m above the water, estimates): what the skipper of a big ship
   * may still see when the hull is in his dode hoek.
   */
  const MAST = { vago: 6.2, polyvalk: 8.0, topaz: 7.9 };
  // Draught of the small boats (m): the Vago with its zwaard down or up.
  const DRAFT = { vago: { down: 1.0, up: 0.2 }, polyvalk: { down: 0.8, up: 0.8 }, topaz: { down: 0.25, up: 0.25 } };

  // Waterways (m): width and depth of the part where the water flows past a ship.
  const WATERS = {
    smal: { name: 'smal kanaal', W: 40, D: 4.0 },
    pm: { name: 'kanaal', W: 75, D: 4.7 },
    meer: { name: 'Veerse Meer, vaargeul', W: 250, D: 7 },
  };

  // Highest whole speed (km/h) at which the ship can still sail in this water (Schijf).
  const vWater = (s, w) => {
    let v = 4;
    while (v < 20 && schijf((v + 1) * KMH, w.W, w.D, s.T, s.B).ok) v++;
    return v;
  };
  // Highest whole speed (km/h) of this ship in this water: what the water allows (vWater), and
  // never faster than the ship itself can go (vMax). All visualizations use this limit.
  const vTop = (s, w) => Math.min(vWater(s, w), Math.floor(vMax(s) / KMH + 1e-9));

  /*
   * A hint on a boat you can drag: "sleep mij" under its label. It goes away after the first
   * drag. at(x, y) places it; done() hides it for good.
   */
  function dragHint(parent, { text = 'sleep mij ↔' } = {}) {
    const t = AH.text(parent, 0, 0, text, { cls: 'lbl small hint', fill: AH.C.accent });
    let gone = false;
    return {
      at(x, y) { if (!gone) AH.attr(t, { x, y }); return this; },
      done() { gone = true; t.remove(); },
    };
  }

  // Calls fn(narrow) now and whenever the stage gets narrower or wider than a phone (560 px).
  function narrow(stage, fn) {
    let cur = null;
    const check = () => {
      const n = !!(stage.clientWidth && stage.clientWidth < 560);
      if (n !== cur) { cur = n; fn(n); }
    };
    new ResizeObserver(check).observe(stage);
    check();
    return () => cur;
  }

  window.AHS = { TYPES, ship, blindAhead, sightEdge, schijf, squat, stop, vMax, vWater, vTop, side, top, section, dragHint, narrow, MAST, DRAFT, WATERS, KMH, G };
})();
