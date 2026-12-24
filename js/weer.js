/*
 * Shared parts of the module Weer (window.AHWE): the Beaufort scale in knots, how hard the
 * wind pushes the boat of the site over, the boat in rear view, the clouds, a few map
 * helpers and the thunder sound.
 *
 * Wind is in knots everywhere in this module, with Beaufort beside it (the CWO presentation:
 * knots say more than Beaufort). Sources: docs/zeilnerd-weer-voorstel.md.
 */
(() => {
  'use strict';

  const { C, V } = AH;
  const KN = AHM.KN;                       // m/s per knot

  /* ---------- Beaufort ---------- */

  // Knots per windkracht (KNMI, as in the presentation), with what you see on land and water.
  const BFT = [
    { bft: 0, min: 0, max: 0, name: 'stil', land: 'Rook gaat recht omhoog.', water: 'Spiegelglad.' },
    { bft: 1, min: 1, max: 3, name: 'zwak', land: 'Rook drijft af, de vlag hangt.', water: 'Een spiegel met kleine rimpels.' },
    { bft: 2, min: 4, max: 6, name: 'zwak', land: 'Bladeren ritselen.', water: 'Kleine golfjes, nog glad.' },
    { bft: 3, min: 7, max: 10, name: 'matig', land: 'Bladeren bewegen voortdurend.', water: 'Kleine korte golfjes.' },
    { bft: 4, min: 11, max: 16, name: 'matig', land: 'Papier waait weg, takken bewegen.', water: 'Golven, hier en daar een witte kop.' },
    { bft: 5, min: 17, max: 21, name: 'vrij krachtig', land: 'Kleine bomen bewegen.', water: 'Gekuifde golven, overal schuimkoppen.' },
    { bft: 6, min: 22, max: 27, name: 'krachtig', land: 'Grote takken bewegen.', water: 'Grotere golven, veel schuim.' },
    { bft: 7, min: 28, max: 33, name: 'hard', land: 'Hele bomen bewegen.', water: 'Overal schuimstrepen.' },
    { bft: 8, min: 34, max: 40, name: 'stormachtig', land: 'Takken breken af, lopen gaat moeilijk.', water: 'Schuimstrepen, de golfkammen breken.' },
    { bft: 9, min: 41, max: 47, name: 'storm', land: 'Dakpannen waaien weg.', water: 'Hoge golven.' },
    { bft: 10, min: 48, max: 55, name: 'zware storm', land: 'Bomen kunnen omwaaien.', water: 'Zeer hoge golven.' },
    { bft: 11, min: 56, max: 63, name: 'zeer zware storm', land: 'Veel schade.', water: 'Buitengewoon hoge golven.' },
    { bft: 12, min: 64, max: 80, name: 'orkaan', land: 'Zeer zware schade mogelijk.', water: 'Alles wit van het schuim.' },
  ];
  // Windkracht for a wind in knots (rounded to whole knots, as in the table).
  const bftOf = (kn) => {
    const k = Math.round(kn);
    for (let i = BFT.length - 1; i >= 0; i--) if (k >= BFT[i].min) return BFT[i];
    return BFT[0];
  };
  // The rule of thumb of the presentation: knopen = windkracht × 5 − 5.
  const ruleKn = (bft) => Math.max(0, bft * 5 - 5);
  const kmh = (kn) => kn * 1.852;
  const knTxt = (kn) => `${Math.round(kn)} kn`;
  const bftTxt = (kn) => `${bftOf(kn).bft} Bft`;

  // Colors of the Beaufort bands: calm blue to storm red.
  const BFT_COLOR = ['#cfe8f6', '#b9def2', '#9fd3ea', '#7fc4df', '#7ccf9a', '#b9d76a', '#f2c94c', '#f2994a', '#eb5757', '#c0392b', '#962d22', '#6e1f19', '#4a1410'];

  /* ---------- How hard the wind pushes the boat over ---------- */

  /*
   * The heeling moment close-hauled (aan de wind, 45°) from the shared model, compared with
   * the most the crew can hold (rmMax, hiking or on the trapeze). 1 = the crew is at its limit;
   * above 1 the boat heels too far unless you ease the sheets or reef. Table per knot.
   */
  const BT = AHM.BOATS[AH.boatKey] || AHM.BOATS.vago;
  const LOAD = [0];
  for (let kn = 1; kn <= 60; kn++) {
    const eq = AHM.equilibrium({ tws: kn * KN, twa: 45, rmMax: 0, boat: BT.key, steps: 200 });
    LOAD.push(eq.heelMoment / BT.rmMax);
  }
  const load = (kn) => {
    const k = AH.clamp(kn, 0, 59.999), i = Math.floor(k);
    return AH.lerp(LOAD[i], LOAD[i + 1], k - i);
  };
  // A heel angle for the drawing: the crew hikes and keeps the boat fairly flat up to its
  // limit; beyond it the sheets are eased and the boat heels a little more.
  const heelFor = (r) => (r <= 1 ? 3 + 15 * r * r : Math.min(32, 18 + 5 * (r - 1)));

  /*
   * The boat of the site in rear view, with its crew. Wind from the left. set(heel, r) heels it
   * and puts the crew further out as the load r grows.
   */
  function rearBoat(parent, { s = 40 } = {}) {
    const g = AH.el('g', {}, parent);
    const round = (B, F, D, p, cx) => {
      const out = [];
      for (let i = 0; i <= 16; i++) {
        const a = i / 16 * Math.PI / 2;
        out.push([B * Math.cos(a) * (1 - 0.05 * i / 16), -F + (F + D) * Math.pow(Math.sin(a), p)]);
      }
      return out.concat(out.slice(0, -1).reverse().map(([x, y]) => [-x, y])).map(([x, y]) => [x + cx, y]);
    };
    const opts = {
      vago: { sections: null, keel: null, deck: null, rail: 0.85 },
      polyvalk: { sections: [AH.hullSection().map(([x, y]) => [x * 1.11, y * 1.1])], keel: [[-0.08, 0.18], [0.08, 0.18], [0.05, 0.8], [-0.05, 0.8]], deck: -AH.BOAT.freeboard * 1.1, rail: 0.95 },
      topaz: { sections: [round(0.22, 0.45, 0.42, 1.1, -1.0), round(0.22, 0.45, 0.42, 1.1, 1.0)], keel: null, deck: -0.45, rail: 1.1 },
    }[BT.key];
    const b = AH.boatRear(g, { s, sections: opts.sections, keel: opts.keel, deck: opts.deck });
    const crewG = AH.el('g', {}, b.inner);
    const crew = [0, 1].map(() => ({
      body: AH.el('line', { stroke: '#1d2747', 'stroke-width': 0.22 * s, 'stroke-linecap': 'round' }, crewG),
      head: AH.el('circle', { r: 0.13 * s, fill: '#f2c29b', stroke: C.hullLine, 'stroke-width': 1.5 }, crewG),
    }));
    return {
      el: g,
      set(heel, r, pos = [0, 0]) {
        b.set({ heel, pos, zwaard: 1, sailOut: 0.5 });
        // Crew on the windward side (left): sitting in, on the rail, then leaning out.
        const out = AH.clamp(r, 0, 1);
        crew.forEach((c, i) => {
          const hip = [-(0.25 + (opts.rail - 0.25) * Math.min(1, out * 1.6)) - i * 0.15, -0.55];
          const lean = out > 0.6 ? (out - 0.6) / 0.4 : 0;
          const sh = V.add(hip, [-0.7 * lean, -0.6 + 0.45 * lean]);
          AH.attr(c.body, { x1: hip[0] * s, y1: hip[1] * s, x2: sh[0] * s, y2: sh[1] * s });
          const hd = V.add(sh, V.mul(V.norm(V.sub(sh, hip)), 0.22));
          AH.attr(c.head, { cx: hd[0] * s, cy: hd[1] * s });
        });
        return this;
      },
    };
  }

  /* ---------- Clouds ---------- */

  // A puffy outline: bumps along a base line from x0 to x1 with height h (y up is negative).
  function puff(x0, x1, base, h, n = 5, seed = 1) {
    const w = (x1 - x0) / n;
    let d = `M${x0} ${base}`;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w, b = a + w;
      const hh = h * (0.55 + 0.45 * Math.abs(Math.sin((i + 1) * 1.7 * seed)));
      d += `C${a} ${base - hh} ${b} ${base - hh} ${b} ${base}`;
    }
    return d + 'Z';
  }

  /*
   * Draws one cloud with its base centre at (x, y). kind: 'cumulus', 'cumulonimbus', 'shelf',
   * 'nimbostratus'. k scales it. Returns the group.
   */
  function cloud(parent, kind, x, y, k = 1, { rain = true } = {}) {
    const g = AH.el('g', { transform: `translate(${x} ${y}) scale(${k})` }, parent);
    const blob = (list, fill, stroke = null) => {
      const gg = AH.el('g', { fill }, g);
      for (const [cx, cy, r] of list) AH.el('circle', { cx, cy, r, stroke, 'stroke-width': stroke ? 1.5 : null }, gg);
      return gg;
    };
    if (kind === 'cumulus') {
      // A cauliflower with a flat base.
      const C1 = [[-48, -16, 18], [-26, -30, 26], [4, -40, 30], [34, -28, 25], [56, -14, 16], [-8, -18, 22], [22, -14, 20]];
      blob(C1, '#c9d6e3').setAttribute('transform', 'translate(0 2)');
      blob(C1, '#ffffff');
      AH.el('rect', { x: -64, y: -12, width: 136, height: 12, fill: '#ffffff' }, g);
      AH.el('rect', { x: -64, y: -4, width: 136, height: 4, fill: '#dfe7ef' }, g);
    } else if (kind === 'cumulonimbus') {
      if (rain) for (let i = -4; i <= 4; i++) AH.el('line', { x1: i * 12, y1: 4, x2: i * 12 - 8, y2: 70, stroke: '#7b8aa3', 'stroke-width': 3, opacity: 0.6 }, g);
      // Het aambeeld: breed uitwaaierend bovenin, met zachte randen.
      AH.el('path', { d: 'M-70 -186 C-120 -188 -165 -194 -178 -204 C-150 -222 -60 -232 30 -232 C120 -232 185 -222 200 -208 C180 -196 120 -190 70 -186 Z', fill: '#eef1f5', stroke: '#c3ccd8', 'stroke-width': 1.5 }, g);
      AH.el('path', { d: 'M-178 -204 C-150 -214 -60 -220 30 -220 C120 -220 180 -214 200 -208 C180 -202 120 -198 70 -196 L-70 -196 C-120 -197 -160 -200 -178 -204 Z', fill: '#dde3ea' }, g);
      // De toren: bolle koppen zoals bij een cumulus, die naar boven toe opstapelen.
      const T = [];
      const rnd = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1;
      for (let row = 0; row < 8; row++) {
        const y = -22 - row * 22;
        const half = 70 - row * 5;
        const n = 4;
        for (let j = 0; j < n; j++) {
          const t = j / (n - 1);
          const x = -half + t * 2 * half + rnd(row * 7 + j) * 8;
          const r = 24 + Math.abs(rnd(row * 3 + j * 5)) * 12 - row * 0.8 + (j === 0 || j === n - 1 ? 3 : 0);
          T.push([x, y - Math.abs(rnd(row + j)) * 8, r]);
        }
      }
      // Bovenste koppen die in het aambeeld uitlopen.
      T.push([-30, -196, 26], [10, -204, 30], [46, -194, 24]);
      blob(T, '#c3ccd8').setAttribute('transform', 'translate(6 5)');
      blob(T, '#f6f8fb');
      // Zachte schaduwboogjes onder een deel van de koppen: de bloemkoolvorm van een stapelwolk.
      const arcs = AH.el('g', { fill: 'none', stroke: '#d3dae3', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
      T.forEach(([x, y, r], i) => {
        if (i % 3 !== 1 || y < -200) return;
        AH.el('path', { d: `M${x - r * 0.6} ${y + r * 0.35} Q ${x} ${y + r * 0.75} ${x + r * 0.6} ${y + r * 0.35}` }, arcs);
      });
      // Licht van linksboven: een paar heldere koppen.
      blob(T.filter((_, i) => i % 4 === 0).map(([x, y, r]) => [x - r * 0.25, y - r * 0.25, r * 0.55]), '#ffffff');
      // Donkere, vlakke onderkant.
      AH.el('path', { d: 'M-104 0 C-108 -16 -84 -28 -46 -30 C0 -34 72 -32 100 -16 L106 0 Z', fill: '#5b6785' }, g);
      AH.el('path', { d: 'M-8 4 L-18 32 L-6 30 L-14 58', fill: 'none', stroke: '#ffd23f', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, g);
    } else if (kind === 'shelf') {
      if (rain) for (let i = 0; i <= 8; i++) AH.el('line', { x1: -20 - i * 12, y1: 0, x2: -28 - i * 12, y2: 60, stroke: '#7b8aa3', 'stroke-width': 3, opacity: 0.55 }, g);
      // A low wedge with its sharp edge to the right (the side it moves to).
      AH.el('path', { d: 'M-140 -40 L60 -40 C85 -38 100 -30 110 -14 C96 -8 70 -4 40 -2 L-140 0 Z', fill: '#4d5a72' }, g);
      AH.el('path', { d: 'M-140 -40 L60 -40 C85 -38 100 -30 110 -14 C80 -22 40 -26 -140 -26 Z', fill: '#69768f' }, g);
      AH.el('path', { d: 'M-140 -40 C-80 -70 0 -80 70 -42 Z', fill: '#8d99ad' }, g);
    } else if (kind === 'nimbostratus') {
      if (rain) for (let i = -9; i <= 9; i++) AH.el('line', { x1: i * 10, y1: 4, x2: i * 10 - 4, y2: 50, stroke: '#7b8aa3', 'stroke-width': 2, opacity: 0.55 }, g);
      AH.el('path', { d: 'M-110 0 C-115 -20 -90 -36 -60 -34 C-20 -44 30 -44 70 -36 C100 -34 118 -18 110 0 Z', fill: '#9ba7b8' }, g);
      AH.el('path', { d: 'M-110 0 C-90 -10 80 -12 110 0 Z', fill: '#7f8ca0' }, g);
    }
    return g;
  }

  // Short texts about the four clouds of the presentation.
  const CLOUDS = {
    cumulus: { name: 'Cumulus', means: 'Mooi weer', text: 'Losse witte stapelwolken met een vlakke onderkant. Geen neerslag. Onder elke wolk kan de wind wat aantrekken.' },
    cumulonimbus: { name: 'Cumulonimbus', means: 'Onweer', text: 'Een buienwolk die als een toren van stapelwolken hoog de lucht in groeit, vaak met een aambeeld bovenop. Onweer, hagel en zware windstoten. Lage bewolking kan hem verbergen: zie de foto hieronder.' },
    shelf: { name: 'Shelfcloud (arcus)', means: 'Windstoten', text: 'Een lage, donkere plank aan de voorkant van een bui. Onder de rand komen zware windstoten, vlak erachter de regen.' },
    nimbostratus: { name: 'Nimbostratus', means: 'Regen', text: 'Een lage, brede grijze laag. Hoeft niet donker te zijn. Geeft lang regen, zonder harde windstoten.' },
  };

  /* ---------- Maps ---------- */

  // Is point p inside polygon poly (list of [x, y])?
  function inside(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  // Index of the polygon edge nearest to p.
  function nearestEdge(p, poly) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const ab = V.sub(b, a), t = AH.clamp(V.dot(V.sub(p, a), ab) / V.dot(ab, ab), 0, 1);
      const d = V.len(V.sub(p, V.add(a, V.mul(ab, t))));
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  /*
   * Walks from p against the wind (upwind direction u, unit vector) until it leaves the lake.
   * Returns { d, at }: the distance over open water and the point where it left (null when it
   * did not leave within max).
   */
  function upwind(p, u, poly, { step = 10, max = 30000 } = {}) {
    let d = 0, q = p;
    while (d < max) {
      const n = V.add(q, V.mul(u, step));
      if (!inside(n, poly)) return { d: d + step / 2, at: n };
      q = n; d += step;
    }
    return { d: max, at: null };
  }
  // Smooth closed path through points (Catmull-Rom), for lake shores.
  function smoothPath(list) {
    const n = list.length;
    let d = `M${list[0][0].toFixed(1)} ${list[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p0 = list[(i - 1 + n) % n], p1 = list[i], p2 = list[(i + 1) % n], p3 = list[(i + 2) % n];
      const c1 = V.add(p1, V.mul(V.sub(p2, p0), 1 / 6)), c2 = V.sub(p2, V.mul(V.sub(p3, p1), 1 / 6));
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }

  // The eight wind directions: where the wind comes FROM, as a bearing.
  const DIRS = [['N', 0], ['NO', 45], ['O', 90], ['ZO', 135], ['Z', 180], ['ZW', 225], ['W', 270], ['NW', 315]];
  const dirName = (deg) => DIRS[Math.round(((deg % 360) + 360) % 360 / 45) % 8][0];

  /* ---------- Sound ---------- */

  // A rumble of thunder (filtered noise). Silent when audio is not allowed.
  let ctx = null;
  function thunder(strength = 1) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const len = 2.8, n = Math.floor(ctx.sampleRate * len);
      const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate;
        const env = Math.min(1, t * 6) * Math.exp(-t * 1.3) * (0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 3.3));
        last = 0.97 * last + 0.03 * (Math.random() * 2 - 1);
        d[i] = last * env * 6;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 160 + 300 * strength;
      const gain = ctx.createGain();
      gain.gain.value = 0.4 + 0.6 * strength;
      src.connect(f).connect(gain).connect(ctx.destination);
      src.start();
    } catch (e) { /* no sound */ }
  }

  /*
   * Twee indelingen: fn(smal) draait nu en telkens als de tekening smaller of breder wordt dan een
   * telefoon (560 px). De class 'smal' op de stage zet de letters op maat (css/weer.css).
   */
  function indeling(stage, fn) {
    let nu = null;
    const kijk = () => {
      const smal = !!(stage.clientWidth && stage.clientWidth < 560);
      if (smal === nu) return;
      nu = smal;
      stage.classList.toggle('smal', smal);
      fn(smal);
    };
    kijk();
    new ResizeObserver(kijk).observe(stage);
  }

  window.AHWE = {
    indeling,
    KN, BFT, bftOf, ruleKn, kmh, knTxt, bftTxt, BFT_COLOR, BT,
    load, heelFor, rearBoat,
    puff, cloud, CLOUDS,
    inside, nearestEdge, upwind, smoothPath, DIRS, dirName,
    thunder,
  };
})();
