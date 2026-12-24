/*
 * Shared parts of chapter 9 (zeiltrim): the drawing of the sails and the controls.
 *
 * AHZ.view(stage, { boat, mode, annotate }) draws two panels side by side:
 *  - left: the boat and its sails seen from behind and a bit above, with a section of each
 *    sail at three heights (onder, midden, boven);
 *  - right, mode 'shape': those sections seen from above, laid over each other, so diepte,
 *    diepste punt and twist are easy to compare. With annotate, the middle section is
 *    labelled with the words of 9.1.
 *  - right, mode 'flow': per height the mainsail section in the schijnbare wind, colored by
 *    its flow state, with its tell-tale, and the jib in front of it with its two tell-tales.
 *    With showAngle also the aanstroomhoek of the main.
 * jibLines: false draws the jib without sections (when only the main changes).
 * Returns { set({ shape, ghost, flow, hide, showAngle }), draw(dt), sail }.
 *
 * AHZ.ropes(controls, boat, onInput) makes one slider per rope, with chips that show what
 * the rope changes. AHZ.meter(parent, opts) is a horizontal bar.
 */
(() => {
  'use strict';

  const { C, V, RAD } = AH;
  const LEVEL_COLOR = { boven: '#7f9bdc', midden: '#4562b3', onder: '#1d2747' };
  const STATE = {
    goed: { color: C.vaart, word: 'goed' },
    overtrokken: { color: C.kracht, word: 'overtrokken' },
    klappert: { color: '#7d8799', word: 'klappert' },
  };
  const TT = '#e8178a';                       // tell-tale
  const NEUTRAL = C.fg;
  const SAIL_NAME = { main: 'grootzeil', jib: 'fok' };

  function view(stage, { boat, mode = 'shape', annotate = false, pickSail = true, jibLines = true, onSail = null }) {
    const rig = boat.rig;
    const wrap = AH.htmlEl('div', { class: 'zv' }, stage);
    // Phones show one drawing at a time (css/h9.css); this switch picks which.
    const sw = AH.choice(wrap, { value: 'boot', options: [{ value: 'boot', label: 'Zeil' }, { value: 'side', label: mode === 'shape' ? 'Van boven' : 'Per hoogte' }] });
    sw.el.classList.add('zv-switch');
    sw.on((v) => { wrap.classList.toggle('show-side', v === 'side'); AH.stickStages(); });
    const left = AH.htmlEl('div', { class: 'zv-3d' }, wrap);
    const right = AH.htmlEl('div', { class: 'zv-side' }, wrap);

    /* ---------- Left: from behind and above (same projection as 3.4) ---------- */
    // Scaled so the highest point of the rig fits.
    const tallest = Math.max(rig.main.mast, rig.main.head, rig.jib.head[2]) + (rig.main.gaff ? 1.1 : 0);   // a hoisted gaffel points higher
    const W = 540, H = 585, MX = 225, KF = 0.8, PHI = 22 * RAD;
    // De laagste hoek van de romp, in meters onder de mastvoet: zo past de hele boot in beeld, van masttop tot spiegel.
    const { length: LEN, beam: BM, mastFromBow: MFB, freeboard: FB } = boat.hull;
    const low = Math.max(...hullTop(LEN, BM).map(([xs, yf]) => -((MFB - (yf + LEN / 2)) * Math.cos(PHI) + xs * Math.sin(PHI)) * KF)) - FB;
    const SX = Math.min(64, (H - 45 - 16) / (tallest + low)), SZ = SX;
    const BASE = H - 16 - low * SX;
    const hS = (x, y) => [(y * Math.cos(PHI) - x * Math.sin(PHI)) * SX, -(x * Math.cos(PHI) + y * Math.sin(PHI)) * SX * KF];
    const pr3 = (p) => { const o = hS(p[0], p[1]); return [MX + o[0], BASE - p[2] * SZ + o[1]]; };

    const s = AH.svg(left, { viewBox: [0, 0, W, H], label: 'De boot van achteren gezien, met grootzeil en fok en op drie hoogtes een doorsnede' });
    AH.el('rect', { width: W, height: H, fill: C.sky }, s);
    AH.el('rect', { y: BASE - 40, width: W, height: H - BASE + 40, fill: C.water }, s);
    const hull = boat.hull, deck = hull.freeboard;
    const toBoat = ([xs, yf]) => pr3([hull.mastFromBow - (yf + hull.length / 2), xs, deck]);
    if (hull.cat) {
      // Two narrow hulls and the trampoline between them.
      const off = hull.beam / 2 - 0.2;
      const one = hullTop(hull.length, 0.4);
      const aft = hull.mastFromBow - hull.length + 0.35;
      AH.el('path', { d: AH.pathD([[off, 0.3], [off, aft], [-off, aft], [-off, 0.3]].map(([y, x]) => pr3([x, y, deck])), true), fill: C.hull, 'fill-opacity': 0.55, stroke: C.hullLine, 'stroke-width': 1.5 }, s);
      for (const sgn of [-1, 1]) AH.el('path', { d: AH.pathD(one.map(([xs, yf]) => toBoat([xs + sgn * off, yf])), true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, s);
    } else {
      AH.el('path', { d: AH.pathD(hullTop(hull.length, hull.beam).map(toBoat), true), fill: C.hull, stroke: C.hullLine, 'stroke-width': 2 }, s);
    }
    const ghostG = AH.el('g', { fill: 'none', stroke: C.muted, 'stroke-width': 1.6, 'stroke-dasharray': '5 5' }, s);
    const ghostJib = AH.el('path', {}, ghostG), ghostMain = AH.el('path', {}, ghostG);
    // The jib is behind the main; the main is see-through and the jib sections are drawn on
    // top, so the jib stays visible.
    const jibFill = AH.el('path', { fill: C.sail, 'fill-opacity': 0.8, stroke: C.hullLine, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, s);
    const mainFill = AH.el('path', { fill: C.sail, 'fill-opacity': 0.6, stroke: C.hullLine, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, s);
    // Battens over the full width (Topaz): thin lines that follow the shape.
    const battens = (rig.main.battens || []).map(() => AH.el('path', { fill: 'none', stroke: C.hullLine, 'stroke-width': 1.5, 'stroke-opacity': 0.6 }, s));
    const boomLine = AH.el('line', { stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
    if (!rig.main.boom) boomLine.style.display = 'none';
    const gaffLine = AH.el('line', { stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
    if (!rig.main.gaff) gaffLine.style.display = 'none';
    const mastFoot = pr3([0, 0, deck]), mastTop = pr3([0, 0, rig.main.mast]);
    AH.el('line', { x1: mastFoot[0], y1: mastFoot[1], x2: mastTop[0], y2: mastTop[1], stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
    const jibSecG = AH.el('g', {}, s);
    const mainSecG = AH.el('g', {}, s);
    // In the wind the jib sections and tell-tales lie behind the main, as you see them from
    // behind; the panel per height shows them clearly. Without jibLines (9.1, where only the
    // main changes) the jib has no sections at all.
    if (mode === 'flow') s.insertBefore(jibSecG, mainFill);
    if (!jibLines) jibSecG.style.display = 'none';
    const windG = AH.el('g', {}, s);

    const mkSec = (g, lw) => ({
      path: AH.el('path', { fill: 'none', 'stroke-width': lw, 'stroke-linecap': 'round' }, g),
      dot: AH.el('circle', { r: 4.5, stroke: '#fff', 'stroke-width': 1.5 }, g),
      thread: AH.el('path', { fill: 'none', stroke: TT, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g),
      thread2: AH.el('path', { fill: 'none', stroke: TT, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-opacity': 0.55 }, g),
      phase: Math.random() * 6,
    });
    const secs = {
      jib: AHZ.LEVELS.map(() => mkSec(jibSecG, 4)),
      main: AHZ.LEVELS.map(() => mkSec(mainSecG, 5.5)),
    };
    const lvlText = AHZ.LEVELS.map((L) => {
      const p = pr3([-(rig.main.lead ? rig.main.lead(L.z) : 0), 0, AH.lerp(rig.main.foot, rig.main.head, L.z)]);
      return AH.text(s, p[0] - 12, p[1], L.name, { cls: 'lbl', anchor: 'end', fill: LEVEL_COLOR[L.key] });
    });
    const windArrows = AHZ.LEVELS.map(() => AH.arrow(windG, { color: C.schijn, width: 3.5, head: 11 }));

    /* ---------- Right panel ---------- */
    const pick = AH.choice(right, { value: 'main', options: [{ value: 'main', label: 'Grootzeil' }, { value: 'jib', label: 'Fok' }] });
    pick.el.classList.add('zv-pick');
    if (mode !== 'shape' || !pickSail) pick.el.style.display = 'none';
    let side = null;
    if (mode === 'shape') side = shapePanel(right, { annotate });
    else side = flowPanel(right, rig);
    pick.on((v) => { update(); if (onSail) onSail(v); });

    let cur = null;
    function set(o) { cur = o; update(); }

    function surface(sl, which, n = 20) {
      const pts = [];
      const foot = AHZ.sectionPts(rig, which, 0, AHZ.at(sl, 0));
      for (const p of foot) pts.push(pr3(p));
      for (let i = 1; i <= n; i++) {
        const z = i / n;
        const sp = AHZ.sectionPts(rig, which, z, AHZ.at(sl, z));
        pts.push(pr3(sp[sp.length - 1]));
      }
      for (let i = n; i >= 0; i--) pts.push(pr3(AHZ.sectionPts(rig, which, i / n, AHZ.at(sl, i / n), 1)[0]));
      return pts;
    }

    function update() {
      if (!cur) return;
      const { shape, ghost } = cur;
      AH.attr(mainFill, { d: AH.pathD(surface(shape.main, 'main'), true) });
      AH.attr(jibFill, { d: AH.pathD(surface(shape.jib, 'jib'), true) });
      const foot = AHZ.sectionPts(rig, 'main', 0, { ...AHZ.at(shape.main, 0), depth: 0 });
      const b0 = pr3(foot[0]), b1 = pr3(foot[foot.length - 1]);
      AH.attr(boomLine, { x1: b0[0], y1: b0[1], x2: b1[0], y2: b1[1] });
      if (rig.main.gaff) {
        const g0 = pr3([0, 0, rig.main.throat]), g1 = pr3(AHZ.sectionPts(rig, 'main', 1, AHZ.at(shape.main, 1), 1)[0]);
        AH.attr(gaffLine, { x1: g0[0], y1: g0[1], x2: g1[0], y2: g1[1] });
      }
      battens.forEach((b, i) => {
        const z = rig.main.battens[i];
        AH.attr(b, { d: AH.pathD(AHZ.sectionPts(rig, 'main', z, AHZ.at(shape.main, z)).map(pr3)) });
      });
      if (ghost) {
        AH.attr(ghostMain, { d: AH.pathD(surface(ghost.main, 'main'), true) });
        AH.attr(ghostJib, { d: AH.pathD(surface(ghost.jib, 'jib'), true) });
      }
      ghostG.style.display = ghost ? '' : 'none';
      // Wind arrows only when there is wind.
      windG.style.display = cur.flow ? '' : 'none';
      if (cur.flow) {
        cur.flow.levels.main.forEach((lv, i) => {
          if (i !== 1) { windArrows[i].show(false); return; }
          const end = pr3(AHZ.luffAt(rig, 'main', lv.z));
          const a = lv.wa.awa * RAD;
          const len = Math.min(150, 30 + lv.wa.aws * 6);
          const d = V.norm(hS(-Math.cos(a), Math.sin(a)));
          windArrows[i].set(V.sub(end, V.mul(d, len)), V.sub(end, V.mul(d, 6)));
        });
      }
      side.update(cur, pick.value);
      draw(0);
    }

    let time = 0;
    function draw(dt) {
      if (!cur) return;
      time += dt;
      const t = time;
      const { shape, flow, hide } = cur;
      for (const which of ['main', 'jib']) {
        AHZ.LEVELS.forEach((L, i) => {
          const g = secs[which][i];
          const sec = AHZ.at(shape[which], L.z);
          const st = flow ? flow.levels[which][i].state : null;
          const flutter = st === 'klappert' ? Math.sin(t * 9 + g.phase) * 0.6 + Math.sin(t * 15 + g.phase * 2) * 0.3 : 0;
          const pts = AHZ.sectionPts(rig, which, L.z, sec, 16, flutter).map(pr3);
          const col = st && !hide ? STATE[st].color : flow ? NEUTRAL : LEVEL_COLOR[L.key];
          AH.attr(g.path, { d: AH.pathD(pts), stroke: col });
          const dp = pr3(AHZ.sectionPts(rig, which, L.z, sec, 100)[Math.round(sec.pos * 100)]);
          AH.attr(g.dot, { cx: dp[0], cy: dp[1], fill: col });
          g.dot.style.display = flow ? 'none' : '';
          // Tell-tales, only when there is wind: on the leech of the main, on the luff of the jib.
          if (flow) {
            if (which === 'main') AH.attr(g.thread, { d: AH.pathD(leechThread(pts, st, t, g.phase, 6)) });
            else {
              const [w, l] = luffThreads(pts, st, t, g.phase, 6);
              AH.attr(g.thread, { d: AH.pathD(l) });
              AH.attr(g.thread2, { d: AH.pathD(w) });
            }
          }
          g.thread.style.display = flow ? '' : 'none';
          g.thread2.style.display = flow && which === 'jib' ? '' : 'none';
        });
      }
      lvlText.forEach((tx) => { tx.style.display = flow ? 'none' : ''; });
      side.draw(cur, pick.value, t);
    }

    return { set, draw, get sail() { return pick.value; } };
  }

  // Outline of a hull seen from above, like AH.hullTop but for any length and beam.
  // Points [x to the side, y from the bow (-length/2) to the stern].
  function hullTop(length, beam) {
    const L = length / 2, B = beam / 2;
    const side = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const w = t < 0.62 ? B * Math.pow(1 - Math.pow(1 - t / 0.62, 2), 0.85) : B * (1 - 0.2 * Math.pow((t - 0.62) / 0.38, 1.5));
      side.push([w, -L + t * 2 * L]);
    }
    return side.concat(side.slice().reverse().map(([x, y]) => [-x, y]));
  }

  /* ---------- Tell-tales ---------- */

  // Thread at the end of a section (leech): streams aft when the flow is attached, curls
  // to leeward when it is stalled. pts: screen points of the section, luff to leech.
  function leechThread(pts, st, t, ph, seg) {
    const n = pts.length - 1;
    const along = V.norm(V.sub(pts[n], pts[n - 2]));
    let a = Math.atan2(along[1], along[0]);
    let p = pts[n];
    const out = [p];
    for (let i = 1; i <= 6; i++) {
      const k = i / 6;
      let da;
      if (st === 'overtrokken') da = 1.6 * k * Math.sin(t * 10 + i * 1.1 + ph) + 0.6 * k;
      else if (st === 'klappert') da = 0.5 * k * Math.sin(t * 6 + i + ph);
      else da = 0.08 * Math.sin(t * 7 + i * 1.3 + ph);
      p = V.add(p, V.mul([Math.cos(a + da), Math.sin(a + da)], seg));
      out.push(p);
    }
    return out;
  }

  // Two threads near the luff, on the windward and the leeward side. Te los (klappert): the
  // windward one flutters. Te strak (overtrokken): the leeward one flutters. Returns [w, l].
  function luffThreads(pts, st, t, ph, seg) {
    const i0 = 2;
    const along = V.norm(V.sub(pts[i0 + 1], pts[i0 - 1]));
    const nrm = V.perp(along);                  // one side; we fix the sign below
    const toLee = V.norm(V.sub(pts[Math.floor(pts.length / 2)], V.lerp(pts[0], pts[pts.length - 1], 0.5)));
    const lee = V.dot(nrm, toLee) > 0 ? nrm : V.mul(nrm, -1);
    const make = (sideV, bad, phase) => {
      let p = V.add(pts[i0], V.mul(sideV, 4));
      let a = Math.atan2(along[1], along[0]);
      const out = [p];
      for (let i = 1; i <= 5; i++) {
        const k = i / 5;
        const da = bad ? 1.4 * k * Math.sin(t * 11 + i * 1.2 + phase) + 0.4 * k * Math.sign(V.cross(along, sideV)) : 0.06 * Math.sin(t * 7 + i + phase);
        p = V.add(p, V.mul([Math.cos(a + da), Math.sin(a + da)], seg));
        out.push(p);
      }
      return out;
    };
    return [make(V.mul(lee, -1), st === 'klappert', ph), make(lee, st === 'overtrokken', ph + 2)];
  }

  /* ---------- Right panel, mode 'shape': sections from above ---------- */

  function shapePanel(parent, { annotate }) {
    const W = 400, H = 450;
    const O = [120, 62], L = 250;               // luff point and drawn chord length (px)
    const s = AH.svg(parent, { viewBox: [0, 0, W, H], label: 'De doorsneden van boven gezien, over elkaar gelegd' });
    AH.el('rect', { width: W, height: H, fill: '#fff' }, s);
    AH.text(s, 14, 22, 'Van boven gezien', { cls: 'lbl', anchor: 'start', fill: C.muted });
    AH.el('line', { x1: O[0], y1: O[1] - 30, x2: O[0], y2: H - 20, stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '6 6' }, s);
    AH.text(s, O[0] - 6, H - 30, 'hartlijn', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    AH.text(s, O[0] - 6, O[1] - 26, 'voor', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    const twistArc = AH.el('path', { fill: 'none', stroke: C.accent, 'stroke-width': 2.5 }, s);
    const twistExt = AH.el('path', { fill: 'none', stroke: C.accent, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, s);
    const twistTxt = AH.text(s, 0, 0, '', { cls: 'lbl', fill: C.accent });
    const hoekArc = AH.el('path', { fill: 'none', stroke: C.muted, 'stroke-width': 2 }, s);
    const hoekTxt = AH.text(s, 0, 0, '', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
    const ghostG = AH.el('g', { fill: 'none', stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, s);
    const ghosts = AHZ.LEVELS.map(() => AH.el('path', {}, ghostG));
    const annG = AH.el('g', {}, s);
    const chordLn = AH.el('line', { stroke: LEVEL_COLOR.midden, 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, annG);
    const depthLn = AH.el('line', { stroke: C.title, 'stroke-width': 2.5 }, annG);
    const depthTxt = AH.text(annG, 0, 0, '', { cls: 'lbl', fill: C.title, anchor: 'start' });
    const posTxt = AH.text(annG, 0, 0, '', { cls: 'lbl', fill: LEVEL_COLOR.midden, anchor: 'start' });
    const entryArc = AH.el('path', { fill: 'none', stroke: C.moment, 'stroke-width': 2 }, annG);
    const entryTxt = AH.text(annG, 0, 0, '', { cls: 'lbl small', fill: C.moment, anchor: 'start' });
    const koordeTxt = AH.text(annG, 0, 0, 'koorde', { cls: 'lbl small', fill: LEVEL_COLOR.midden });
    annG.style.display = annotate ? '' : 'none';
    const rows = AHZ.LEVELS.map((Lv) => ({
      Lv,
      path: AH.el('path', { fill: 'none', stroke: LEVEL_COLOR[Lv.key], 'stroke-width': Lv.key === 'midden' ? 5 : 4, 'stroke-linecap': 'round' }, s),
      dot: AH.el('circle', { r: 6, fill: LEVEL_COLOR[Lv.key], stroke: '#fff', 'stroke-width': 2 }, s),
      name: AH.text(s, 0, 0, Lv.name, { cls: 'lbl', fill: LEVEL_COLOR[Lv.key], anchor: 'end' }),
    }));
    AH.el('circle', { cx: O[0], cy: O[1], r: 5, fill: C.hullLine }, s);

    // Screen: aft = down, leeward = right. angle from the centreline.
    const dirOf = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];
    const nrmOf = (a) => [Math.cos(a * RAD), -Math.sin(a * RAD)];
    const secPts = (sec) => {
      const c = dirOf(sec.angle), n = nrmOf(sec.angle);
      const out = [];
      for (let j = 0; j <= 40; j++) {
        const u = j / 40, b = AHZ.camberAt(u, sec.depth, sec.pos);
        out.push(V.add(O, V.mul(V.add(V.mul(c, u), V.mul(n, b)), L)));
      }
      return out;
    };
    const arcPath = (a0, a1, r) => {
      const p0 = V.add(O, V.mul(dirOf(a0), r)), p1 = V.add(O, V.mul(dirOf(a1), r));
      return `M${O[0]} ${O[1]}L${p0[0].toFixed(1)} ${p0[1].toFixed(1)}A${r} ${r} 0 0 ${a1 > a0 ? 0 : 1} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}Z`;
    };

    function update(cur, which) {
      const sl = cur.shape[which];
      const secsNow = AHZ.LEVELS.map((Lv) => AHZ.at(sl, Lv.z));
      rows.forEach((r, i) => {
        const sec = secsNow[i];
        const pts = secPts(sec);
        AH.attr(r.path, { d: AH.pathD(pts) });
        const dp = V.add(O, V.mul(V.add(V.mul(dirOf(sec.angle), sec.pos), V.mul(nrmOf(sec.angle), sec.depth)), L));
        AH.attr(r.dot, { cx: dp[0], cy: dp[1] });
        r.end = pts[pts.length - 1];
      });
      // Names at the leech ends, pushed apart so they never overlap.
      const order = rows.slice().sort((a, b) => a.end[1] - b.end[1]);
      let yPrev = -Infinity;
      order.forEach((r) => {
        const y = Math.max(r.end[1] + 4, yPrev + 19);
        yPrev = y;
        AH.attr(r.name, { x: Math.min(...rows.map((q) => q.end[0])) - 10, y });
      });
      ghostG.style.display = cur.ghost ? '' : 'none';
      if (cur.ghost) ghosts.forEach((g, i) => AH.attr(g, { d: AH.pathD(secPts(AHZ.at(cur.ghost[which], AHZ.LEVELS[i].z))) }));
      // Twist between onder and boven, hoek of onder with the centreline.
      const top = secsNow[0], bot = secsNow[2];
      // Twist: the wedge between the chords of onder and boven, drawn out past the leech.
      // Twist: an arc just past the leech between the chords of onder and boven.
      const RT = L + 30;
      const q0 = V.add(O, V.mul(dirOf(bot.angle), RT)), q1 = V.add(O, V.mul(dirOf(top.angle), RT));
      AH.attr(twistArc, { d: `M${q0[0].toFixed(1)} ${q0[1].toFixed(1)}A${RT} ${RT} 0 0 ${top.angle > bot.angle ? 0 : 1} ${q1[0].toFixed(1)} ${q1[1].toFixed(1)}` });
      const ext = (a) => { const e0 = V.add(O, V.mul(dirOf(a), L + 8)), e1 = V.add(O, V.mul(dirOf(a), RT + 8)); return `M${e0[0].toFixed(1)} ${e0[1].toFixed(1)}L${e1[0].toFixed(1)} ${e1[1].toFixed(1)}`; };
      AH.attr(twistExt, { d: ext(bot.angle) + ext(top.angle) });
      const tm = V.add(O, V.mul(dirOf((bot.angle + top.angle) / 2), RT + 26));
      AH.attr(twistTxt, { x: tm[0], y: tm[1], text: `twist ${Math.round(top.angle - bot.angle)}°` });
      const hp0 = V.add(O, V.mul(dirOf(0), 56)), hp1 = V.add(O, V.mul(dirOf(bot.angle), 56));
      AH.attr(hoekArc, { d: `M${hp0[0]} ${hp0[1]}A56 56 0 0 0 ${hp1[0].toFixed(1)} ${hp1[1].toFixed(1)}` });
      const hm = V.add(O, V.mul(dirOf(bot.angle / 2), 64));
      AH.attr(hoekTxt, { x: hm[0] - 4, y: hm[1] + 10, text: `hoek ${Math.round(bot.angle)}°` });
      if (annotate) {
        const mid = secsNow[1];
        const c = dirOf(mid.angle), n = nrmOf(mid.angle);
        const e = V.add(O, V.mul(c, L));
        AH.attr(chordLn, { x1: O[0], y1: O[1], x2: e[0], y2: e[1] });
        const onChord = V.add(O, V.mul(c, mid.pos * L));
        const deep = V.add(onChord, V.mul(n, mid.depth * L));
        AH.attr(depthLn, { x1: onChord[0], y1: onChord[1], x2: deep[0], y2: deep[1] });
        AH.attr(depthTxt, { x: deep[0] + 10, y: deep[1] - 14, text: `diepte ${Math.round(mid.depth * 100)}%` });
        AH.attr(posTxt, { x: deep[0] + 10, y: deep[1] + 6, text: `diepste punt op ${Math.round(mid.pos * 100)}%` });
        const kc = V.add(O, V.mul(c, 0.78 * L));
        AH.attr(koordeTxt, { x: kc[0] - 14 * n[0], y: kc[1] - 14 * n[1] });
        // Intreehoek: between the chord and the luff of the sail.
        // The luff leaves the mast to leeward of the chord, at the intreehoek.
        const r = 44;
        const ae = mid.angle + mid.entry;
        const p0 = V.add(O, V.mul(dirOf(mid.angle), r)), p1 = V.add(O, V.mul(dirOf(ae), r));
        AH.attr(entryArc, { d: `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}A${r} ${r} 0 0 0 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}` });
        const em = V.add(O, V.mul(dirOf(ae + 6), r + 4));
        AH.attr(entryTxt, { x: em[0] + 4, y: em[1] - 4, text: `intreehoek ${Math.round(mid.entry)}°` });
      }
    }
    return { update, draw() {} };
  }

  /* ---------- Right panel, mode 'flow': per height the sections in the wind ---------- */

  function flowPanel(parent, rig) {
    const W = 400, RH = 168, H = RH * 3;
    // px per metre: from the luff of the jib to the leech of the longest main section fits,
    // with room for the tell-tale. Centred, the names on the right.
    let longest = 0;
    for (let z = 0; z <= 1; z += 0.05) longest = Math.max(longest, rig.main.chord(z) + (rig.main.lead ? rig.main.lead(z) : 0));
    const fwd = Math.max(rig.jib.tack[0], rig.jib.head[0]);
    const S = Math.min(72, (W - 90) / (fwd + longest));
    const MX = (W - 40 - (fwd + longest) * S) / 2 + fwd * S;
    const s = AH.svg(parent, { viewBox: [0, 0, W, H], label: 'Per hoogte de doorsnede van het grootzeil in de schijnbare wind' });
    AH.el('rect', { width: W, height: H, fill: '#fff' }, s);
    const rows = AHZ.LEVELS.map((Lv, i) => {
      const y0 = i * RH;
      const clipId = `zv-row-${Math.random().toString(36).slice(2)}`;
      AH.el('rect', { y: y0, width: W, height: RH }, AH.el('clipPath', { id: clipId }, s));
      const g = AH.el('g', { 'clip-path': `url(#${clipId})` }, s);
      if (i) AH.el('line', { x1: 0, x2: W, y1: y0, y2: y0, stroke: C.border || '#b9d9ea', 'stroke-width': 1.5 }, g);
      AH.text(g, W - 12, y0 + 20, Lv.name, { cls: 'lbl big', anchor: 'end', fill: C.fg });
      const M = [MX, y0 + 46];                   // mast
      const wedge = AH.el('path', { 'fill-opacity': 0.35, 'stroke-width': 1.5 }, g);
      const arrow = AH.arrow(g, { color: C.schijn, width: 3.5, head: 11 });
      const mk = (lw) => ({
        path: AH.el('path', { fill: 'none', 'stroke-width': lw, 'stroke-linecap': 'round' }, g),
        thread: AH.el('path', { fill: 'none', stroke: TT, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g),
        thread2: AH.el('path', { fill: 'none', stroke: TT, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-opacity': 0.55 }, g),
        phase: Math.random() * 6,
      });
      const main = mk(5), jib = mk(4);
      // On a gaff the upper sections start at the gaffel: a line from the mast to the luff.
      const gaff = AH.el('line', { stroke: C.hullLine, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
      AH.el('circle', { cx: M[0], cy: M[1], r: 4.5, fill: C.hullLine }, g);
      const deg = AH.text(g, 0, 0, '', { cls: 'lbl' });
      const word = AH.text(g, W - 12, y0 + 42, '', { cls: 'lbl small', anchor: 'end' });
      const jword = AH.text(g, W - 12, y0 + 60, '', { cls: 'lbl small', anchor: 'end' });
      return { Lv, y0, M, wedge, arrow, main, jib, gaff, deg, word, jword };
    });

    // Boat frame to screen: forward = left, leeward = down.
    const toS = (M, p) => [M[0] - p[0] * S, M[1] + p[1] * S];
    const secScreen = (r, which, sec, flutter) => AHZ.sectionPts(rig, which, r.Lv.z, sec, 16, flutter).map((p) => toS(r.M, p));

    function update() {}
    function draw(cur, _w, t) {
      const { shape, flow, hide, showAngle } = cur;
      rows.forEach((r, i) => {
        const lm = flow.levels.main[i], lj = flow.levels.jib[i];
        const el = r.main;
        const flutter = lm.state === 'klappert' ? Math.sin(t * 9 + el.phase) * 0.6 + Math.sin(t * 15 + el.phase * 2) * 0.3 : 0;
        const pts = secScreen(r, 'main', AHZ.at(shape.main, r.Lv.z), flutter);
        AH.attr(el.path, { d: AH.pathD(pts), stroke: hide ? NEUTRAL : STATE[lm.state].color });
        AH.attr(el.thread, { d: AH.pathD(leechThread(pts, lm.state, t, el.phase, 7)) });
        el.thread2.style.display = 'none';
        // The jib, with a tell-tale on each side of the luff.
        const je = r.jib;
        const jflutter = lj.state === 'klappert' ? Math.sin(t * 9 + je.phase) * 0.6 + Math.sin(t * 15 + je.phase * 2) * 0.3 : 0;
        const jpts = secScreen(r, 'jib', AHZ.at(shape.jib, r.Lv.z), jflutter);
        AH.attr(je.path, { d: AH.pathD(jpts), stroke: hide ? NEUTRAL : STATE[lj.state].color });
        const [jw, jl] = luffThreads(jpts, lj.state, t, je.phase, 6);
        AH.attr(je.thread, { d: AH.pathD(jl) });
        AH.attr(je.thread2, { d: AH.pathD(jw) });
        // Schijnbare wind into the mast, and the aanstroomhoek of the main.
        const a = lm.wa.awa * RAD;
        const d = [Math.cos(a), Math.sin(a)];    // air moves aft (right) and to leeward (down)
        const len = Math.min(120, 26 + lm.wa.aws * 5);
        const lp0 = pts[0];                      // luff: the mast, or the gaffel
        AH.attr(r.gaff, { x1: r.M[0], y1: r.M[1], x2: lp0[0], y2: lp0[1] });
        r.arrow.set(V.sub(lp0, V.mul(d, len)), V.sub(lp0, V.mul(d, 5)));
        const ang = AHZ.at(shape.main, r.Lv.z).angle * RAD;
        const dc = [Math.cos(ang), Math.sin(ang)];
        const R = 54;
        const p1 = V.add(lp0, V.mul(d, R)), p2 = V.add(lp0, V.mul(dc, R));
        const sweep = V.cross(d, dc) > 0 ? 1 : 0;
        const col = STATE[lm.state].color;
        AH.attr(r.wedge, { d: `M${lp0[0].toFixed(1)} ${lp0[1].toFixed(1)}L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}A${R} ${R} 0 0 ${sweep} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}Z`, fill: col, stroke: col });
        const lp = V.add(lp0, V.mul(V.norm(V.add(d, dc)), R + 16));
        AH.attr(r.deg, { x: lp[0], y: lp[1], fill: col, text: `${Math.max(0, Math.round(lm.alpha))}°` });
        r.wedge.style.display = hide || !showAngle ? 'none' : '';
        r.deg.style.display = hide || !showAngle ? 'none' : '';
        AH.attr(r.word, { fill: col, text: hide ? '' : `grootzeil ${STATE[lm.state].word}` });
        AH.attr(r.jword, { fill: STATE[lj.state].color, text: hide ? '' : `fok ${STATE[lj.state].word}` });
      });
    }
    return { update, draw };
  }

  /* ---------- Controls ---------- */

  const TAGS = [['hoek', 'hoek'], ['diepte', 'diepte'], ['punt', 'diepste punt'], ['twist', 'twist']];

  /*
   * One slider per rope. onInput(values) on every change. Returns { values(), set(values),
   * sliders }. Each slider shows chips for what the rope changes; they light up while you
   * move it.
   */
  function ropes(parent, boat, onInput, { chips = true } = {}) {
    const aff = AHZ.affects(boat);
    const box = AH.htmlEl('div', { class: 'ropes' }, parent);
    const sliders = {};
    boat.ropes.forEach((r) => {
      const word = r.words || AHZ.words, note = boat.note && boat.note[r.key];
      const fmt = (v) => (note ? `${word(v / 100)} · ${note(v / 100)}` : word(v / 100));
      const sl = AH.slider(box, { label: r.label, min: 0, max: 100, step: 1, value: Math.round(r.start * 100), fmt });
      if (chips) {
        const row = AH.htmlEl('span', { class: 'chips' }, sl.el);
        TAGS.forEach(([k, txt]) => { if (aff[r.key][k]) AH.htmlEl('span', { class: 'chip', text: txt }, row); });
        let timer = 0;
        sl.on(() => {
          row.classList.add('on');
          clearTimeout(timer);
          timer = setTimeout(() => row.classList.remove('on'), 900);
        });
      }
      sl.on(() => onInput(values()));
      sliders[r.key] = sl;
    });
    const values = () => {
      const o = {};
      boat.ropes.forEach((r) => { o[r.key] = sliders[r.key].value / 100; });
      return o;
    };
    const set = (o) => { for (const k in o) if (sliders[k]) sliders[k].value = Math.round(o[k] * 100); };
    return { values, set, sliders, el: box };
  }

  // Horizontal bar. meter(parent, { label, color, max, mark, markLabel }) -> { set(v, text, color), label(text) }
  function meter(parent, { label, color, max, mark = null, markLabel = '' }) {
    const wrap = AH.htmlEl('div', { class: 'meter' }, parent);
    const ms = AH.svg(wrap, { viewBox: [0, 0, 300, mark ? 58 : 44], label });
    ms.style.cssText = 'display:block;width:100%;height:auto;';
    const MW = 280;
    const name = AH.text(ms, 10, 12, label, { cls: 'lbl', fill: color, anchor: 'start' });
    const val = AH.text(ms, 290, 12, '', { cls: 'lbl', fill: color, anchor: 'end' });
    AH.el('rect', { x: 10, y: 22, width: MW, height: 14, rx: 7, fill: '#e6e9f0' }, ms);
    const bar = AH.el('rect', { x: 10, y: 22, height: 14, rx: 7, fill: color }, ms);
    if (mark != null) {
      const mx = 10 + MW * mark / max;
      AH.el('line', { x1: mx, x2: mx, y1: 17, y2: 41, stroke: C.fg, 'stroke-width': 2.5 }, ms);
      AH.text(ms, Math.min(mx, 290), 51, markLabel, { cls: 'lbl small', fill: C.fg, anchor: mx > 250 ? 'end' : 'middle' });
    }
    return {
      el: wrap,
      set(v, text, col = color) {
        AH.attr(bar, { width: Math.max(14, Math.min(MW, MW * v / max)), fill: col });
        val.textContent = text;
      },
      label(text) { name.textContent = text; },
    };
  }

  // Table of the three sections of one sail: hoek, diepte, diepste punt; twist below.
  function shapeTable(parent) {
    const t = AH.htmlEl('table', { class: 'zv-table' }, parent);
    const cap = AH.htmlEl('caption', {}, t);
    const head = AH.htmlEl('tr', {}, AH.htmlEl('thead', {}, t));
    ['plek', 'hoek', 'diepte', 'diepste punt'].forEach((h) => AH.htmlEl('th', { text: h }, head));
    const body = AH.htmlEl('tbody', {}, t);
    const rows = AHZ.LEVELS.map((L) => {
      const tr = AH.htmlEl('tr', {}, body);
      const th = AH.htmlEl('th', { text: L.name }, tr);
      th.style.color = AH.tekstkleur(LEVEL_COLOR[L.key]);
      return [AH.htmlEl('td', {}, tr), AH.htmlEl('td', {}, tr), AH.htmlEl('td', {}, tr)];
    });
    const tw = AH.htmlEl('tr', { class: 'twist' }, body);
    AH.htmlEl('th', { text: 'twist' }, tw);
    const twc = AH.htmlEl('td', { colspan: 3 }, tw);
    return {
      set(sl, which) {
        cap.textContent = SAIL_NAME[which];
        const secs = AHZ.LEVELS.map((L) => AHZ.at(sl, L.z));
        secs.forEach((sec, i) => {
          rows[i][0].textContent = `${Math.round(sec.angle)}°`;
          rows[i][1].textContent = `${Math.round(sec.depth * 100)}%`;
          rows[i][2].textContent = `${Math.round(sec.pos * 100)}%`;
        });
        twc.textContent = `${Math.round(secs[0].angle - secs[2].angle)}° (boven min onder)`;
      },
    };
  }

  Object.assign(window.AHZ, { view, ropes, meter, shapeTable, STATE, LEVEL_COLOR });
})();
