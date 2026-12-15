/*
 * 1.1 Beaufort op het water. A slider in knots with the Beaufort bands above it. The water,
 * the tree and the flag change with the wind; the boat of the site heels as far as the crew
 * lets it (AHWE.load). "Raad de windkracht" hides the numbers: look at the water and choose.
 */
AH.viz('w1-1', ({ root, stage, controls }) => {
  const { C } = AH;
  const W = 760, H = 430, MAXKN = 45;
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Het water, een boom, een vlag en jouw boot bij de gekozen wind, met de schaal van Beaufort erboven' });

  /* ---------- The Beaufort scale ---------- */
  const BX0 = 40, BX1 = W - 30, BY = 30, BH = 28;
  const bx = (kn) => BX0 + (BX1 - BX0) * kn / MAXKN;
  const scale = AH.el('g', {}, s);
  AH.el('rect', { x: 0, y: 0, width: W, height: 100, fill: '#fff' }, scale);
  AHWE.BFT.forEach((b, i) => {
    if (b.min > MAXKN) return;
    const x0 = bx(i === 0 ? 0 : b.min - 0.5), x1 = bx(Math.min(MAXKN, b.max + 0.5));
    AH.el('rect', { x: x0, y: BY, width: x1 - x0, height: BH, fill: AHWE.BFT_COLOR[i], stroke: '#fff', 'stroke-width': 1.5 }, scale);
    if (x1 - x0 > 14) AH.text(scale, (x0 + x1) / 2, BY + BH / 2, String(b.bft), { cls: 'lbl', fill: C.fg });
  });
  AH.text(scale, BX0 - 8, BY + BH / 2, 'Bft', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
  for (let k = 0; k <= MAXKN; k += 5) {
    AH.el('line', { x1: bx(k), x2: bx(k), y1: BY + BH, y2: BY + BH + 5, stroke: C.muted }, scale);
    AH.text(scale, bx(k), BY + BH + 15, String(k), { cls: 'lbl small', fill: C.muted });
  }
  AH.text(scale, BX1, BY + BH + 30, 'knopen', { cls: 'lbl small', fill: C.muted, anchor: 'end' });
  const marker = AH.el('g', {}, scale);
  AH.el('path', { d: 'M0 0 L-8 -11 H8 Z', fill: C.title }, marker);
  AH.el('line', { x1: 0, y1: 0, x2: 0, y2: BH + 4, stroke: C.title, 'stroke-width': 3 }, marker);
  const markTxt = AH.text(scale, 0, BY - 18, '', { cls: 'lbl', fill: C.title });

  /* ---------- The scene ---------- */
  const TOP = 100, HOR = 175;
  AH.el('rect', { x: 0, y: TOP, width: W, height: HOR - TOP, fill: C.sky }, s);
  AH.el('rect', { x: 0, y: HOR, width: W, height: H - HOR, fill: C.water }, s);
  // Far shore with a tree and a flag.
  AH.el('path', { d: `M0 ${HOR - 14} C120 ${HOR - 20} 260 ${HOR - 8} 330 ${HOR - 4} L330 ${HOR} L0 ${HOR} Z`, fill: '#9cc98a' }, s);
  const treeG = AH.el('g', { transform: `translate(120 ${HOR - 14})` }, s);
  AH.el('path', { d: 'M-4 0 L-3 -46 L3 -46 L4 0 Z', fill: '#7a5230' }, treeG);
  const crown = AH.el('g', {}, treeG);
  const crownShape = AH.el('ellipse', { cx: 0, cy: -66, rx: 30, ry: 34, fill: '#3f8f4a' }, crown);
  AH.el('ellipse', { cx: -10, cy: -76, rx: 16, ry: 14, fill: '#57a85f' }, crown);
  const leaves = AH.el('g', {}, s);
  const leafList = Array.from({ length: 14 }, () => ({ x: 0, y: 0, e: AH.el('ellipse', { rx: 3, ry: 1.6, fill: '#57a85f' }, leaves) }));
  const poleX = 230, poleTop = HOR - 70;
  AH.el('line', { x1: poleX, y1: HOR - 8, x2: poleX, y2: poleTop, stroke: '#5b6785', 'stroke-width': 3 }, s);
  const flag = AH.el('path', { fill: '#e8702a', stroke: '#b4521a', 'stroke-width': 1 }, s);

  const waves = AH.el('g', {}, s);
  const ROWS = 11;
  const rowEls = Array.from({ length: ROWS }, () => AH.el('path', { fill: 'none', stroke: '#7fb6d6', 'stroke-width': 2, 'stroke-linecap': 'round' }, waves));
  const caps = AH.el('g', { fill: '#fff' }, waves);
  const capList = Array.from({ length: 90 }, (_, i) => ({ r: Math.random(), row: i % ROWS, x: Math.random() * W, e: AH.el('ellipse', { rx: 0, ry: 0 }, caps) }));
  const streaks = AH.el('g', { stroke: '#fff', 'stroke-linecap': 'round', opacity: 0.8 }, waves);
  const streakList = Array.from({ length: 26 }, () => ({ x: Math.random() * W, y: HOR + 10 + Math.random() * (H - HOR - 10), e: AH.el('line', {}, streaks) }));

  const boatG = AH.el('g', {}, s);
  // Eigen tekening (achteraanzicht): romp, zwaard, mast en een gevierd zeil dat je van achteren als wig ziet.
  // Wind van links: de boot helt naar rechts en de bemanning hangt links uit.
  const boat = (() => {
    const S = 34;
    const g = AH.el('g', {}, boatG);
    const svgEl = (tag, attrs) => AH.el(tag, attrs, g);
    svgEl('path', { d: `M${-0.06 * S} ${0.42 * S} h${0.12 * S} l${-0.02 * S} ${1.0 * S} h${-0.08 * S} Z`, fill: '#3d4a5e' });
    svgEl('path', { d: `M${-0.85 * S} ${-0.28 * S} C ${-0.82 * S} ${0.3 * S}, ${-0.4 * S} ${0.5 * S}, 0 ${0.5 * S} C ${0.4 * S} ${0.5 * S}, ${0.82 * S} ${0.3 * S}, ${0.85 * S} ${-0.28 * S} Z`, fill: '#ffffff', stroke: '#6c2888', 'stroke-width': 3 });
    svgEl('path', { d: `M${-0.8 * S} ${-0.06 * S} C ${-0.6 * S} ${0.26 * S}, ${0.6 * S} ${0.26 * S}, ${0.8 * S} ${-0.06 * S}`, fill: 'none', stroke: '#6c2888', 'stroke-width': 4 });
    svgEl('path', { d: `M0 ${-0.28 * S} V${-4.1 * S}`, stroke: '#3d4a5e', 'stroke-width': 3.5, 'stroke-linecap': 'round' });
    const zeil = svgEl('path', { fill: '#f7f9fb', stroke: '#8a9bb0', 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
    const giek = svgEl('path', { stroke: '#3d4a5e', 'stroke-width': 3, 'stroke-linecap': 'round' });
    const crew = [0, 1].map((i) => ({
      lijf: svgEl('path', { stroke: i ? '#00848e' : '#c8202f', 'stroke-width': 0.26 * S, 'stroke-linecap': 'round', fill: 'none' }),
      hoofd: svgEl('circle', { r: 0.15 * S, fill: '#f1c7a5', stroke: '#c89a7a', 'stroke-width': 1.2 }),
      vest: svgEl('path', { stroke: '#f08a24', 'stroke-width': 0.1 * S, 'stroke-linecap': 'round', fill: 'none' }),
    }));
    return {
      set(heel, r, pos) {
        AH.attr(g, { transform: `translate(${pos[0]} ${pos[1]}) rotate(${Math.abs(heel)})` });
        // Zeil van achteren: van de mast naar het giekuiteinde aan lij, met wat bolling.
        const uit = 1.05 + 0.25 * Math.min(1, r);
        const ex = uit * S, ey = -0.9 * S;
        AH.attr(giek, { d: `M0 ${-0.9 * S} L${ex} ${ey}` });
        AH.attr(zeil, { d: `M0 ${-4.0 * S} Q ${0.85 * S} ${-2.2 * S} ${ex} ${ey} L0 ${-0.9 * S} Z` });
        const out = AH.clamp(r, 0, 1.2);
        crew.forEach((c, i) => {
          const hx = -(0.55 + 0.3 * Math.min(1, out * 1.4)) * S - i * 0.3 * S;
          const hy = -0.3 * S;
          const lean = out > 0.55 ? Math.min(1, (out - 0.55) / 0.5) : 0;
          const sx = hx - 0.75 * lean * S, sy = hy - (0.75 - 0.45 * lean) * S;
          AH.attr(c.lijf, { d: `M${hx} ${hy} L${sx} ${sy}` });
          AH.attr(c.vest, { d: `M${hx + (sx - hx) * 0.35} ${hy + (sy - hy) * 0.35} L${hx + (sx - hx) * 0.75} ${hy + (sy - hy) * 0.75}` });
          const len = Math.hypot(sx - hx, sy - hy) || 1;
          AH.attr(c.hoofd, { cx: sx + (sx - hx) / len * 0.2 * S, cy: sy + (sy - hy) / len * 0.2 * S });
        });
        return this;
      },
    };
  })();
  const windArrow = AH.arrow(s, { color: C.werkelijk, width: 5, label: 'wind', side: 1 });
  const guessCover = AH.el('g', { display: 'none' }, s);
  AH.el('rect', { x: 0, y: 0, width: W, height: 100, fill: '#fff' }, guessCover);
  AH.text(guessCover, W / 2, 50, 'Hoeveel wind is het? Kijk naar het water, de boom en de vlag.', { cls: 'lbl big', fill: C.accent });

  /* ---------- Controls ---------- */
  const wind = AH.slider(controls, { label: 'Wind', min: 0, max: MAXKN, step: 1, value: 9, fmt: (v) => `${v} kn · ${AHWE.bftOf(v).bft} Bft` });
  const out = AH.readouts(controls);
  const rBft = out.add('Windkracht');
  const rKmh = out.add('In km/u');
  const rRule = out.add('Vuistregel Bft × 5 − 5');
  const what = AH.htmlEl('p', { class: 'wat-zie-je' }, controls);
  const guessBox = AH.htmlEl('div', { class: 'raad' }, controls);
  const guessBtn = AH.button(guessBox, { label: 'Raad de windkracht', secondary: true });
  const guessChoice = AH.htmlEl('div', { class: 'raad-knoppen', hidden: '' }, guessBox);
  const guessSeg = AH.choice(guessChoice, { label: 'Welke windkracht?', value: null, options: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((b) => ({ value: b, label: String(b) })) });
  const guessVerdict = AH.verdict(guessBox);
  const guessNext = AH.button(guessBox, { label: 'Nog een', secondary: true });
  guessNext.hidden = true;

  let kn = wind.value, guessing = false, answer = null;

  function startGuess() {
    guessing = true;
    // Pick a wind that is clearly inside a band, so the answer is fair.
    const b = AHWE.BFT[1 + Math.floor(Math.random() * 8)];
    answer = b;
    kn = Math.round((b.min + b.max) / 2);
    guessSeg.value = null;
    guessChoice.hidden = false;
    guessNext.hidden = true;
    guessVerdict.set('');
    guessBtn.textContent = 'Stop met raden';
    wind.disable(true);
    out.el.style.visibility = 'hidden';
    what.style.visibility = 'hidden';
    guessCover.setAttribute('display', '');
    update();
  }
  function stopGuess() {
    guessing = false;
    guessChoice.hidden = true;
    guessNext.hidden = true;
    guessVerdict.set('');
    guessBtn.textContent = 'Raad de windkracht';
    wind.disable(false);
    out.el.style.visibility = '';
    what.style.visibility = '';
    guessCover.setAttribute('display', 'none');
    kn = wind.value;
    update();
  }
  guessBtn.addEventListener('click', () => (guessing ? stopGuess() : startGuess()));
  guessNext.addEventListener('click', startGuess);
  guessSeg.on((b) => {
    if (!guessing) return;
    const ok = b === answer.bft;
    const near = Math.abs(b - answer.bft) === 1;
    guessVerdict.set(ok ? `Goed: windkracht ${answer.bft}, ${kn} knopen.` : `Het was windkracht ${answer.bft} (${kn} kn). ${near ? 'Je zat er één naast.' : ''} ${answer.water}`, ok ? 'good' : near ? '' : 'bad');
    guessCover.setAttribute('display', 'none');
    guessNext.hidden = false;
    update();
  });
  wind.on((v) => { kn = v; update(); });

  /* ---------- Drawing per wind ---------- */
  // Wave height (px at the front row) and how short the waves are, per knot.
  const amp = (k) => (k < 1 ? 0 : Math.min(26, 0.35 * k + 0.012 * k * k));
  let phase = 0, sway = 0, t0 = 0;

  function drawWater(t) {
    const A = amp(kn), b = AHWE.bftOf(kn).bft;
    for (let r = 0; r < ROWS; r++) {
      const f = (r + 1) / ROWS;                         // 0 far, 1 near
      const y = HOR + 8 + Math.pow(f, 1.6) * (H - HOR - 16);
      const a = A * (0.15 + 0.85 * f), wl = 30 + 120 * f * (0.6 + kn / 60);
      let d = '';
      for (let x = -10; x <= W + 10; x += 6) {
        const ph = (x / wl) * Math.PI * 2 - phase * (1 + f);
        // Sharper crests with more wind: a little of the second harmonic.
        const yy = y - a * (Math.sin(ph) + 0.25 * Math.min(1, kn / 20) * Math.cos(2 * ph));
        d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${yy.toFixed(1)}`;
      }
      AH.attr(rowEls[r], { d: kn < 0.5 ? `M0 ${y}H${W}` : d, 'stroke-width': 1 + 2 * f, opacity: kn < 1.5 ? 0.35 : 0.9 });
    }
    // White caps: none below 4 Bft, a few at 4, everywhere from 5.
    const share = b < 4 ? 0 : b === 4 ? 0.12 : b === 5 ? 0.35 : b === 6 ? 0.55 : 0.8;
    capList.forEach((c) => {
      const on = c.r < share;
      c.e.style.display = on ? '' : 'none';
      if (!on) return;
      const f = (c.row + 1) / ROWS;
      const y = HOR + 8 + Math.pow(f, 1.6) * (H - HOR - 16);
      const x = (c.x + phase * 18 * (1 + f) + W) % W;
      AH.attr(c.e, { cx: x, cy: y - A * (0.15 + 0.85 * f) * 0.9, rx: (4 + 6 * f) * (0.6 + c.r), ry: 1.5 + 2 * f });
    });
    // Foam streaks along the wind from 7 Bft.
    const nStreak = b >= 7 ? Math.min(streakList.length, (b - 6) * 9) : 0;
    streakList.forEach((st, i) => {
      st.e.style.display = i < nStreak ? '' : 'none';
      if (i >= nStreak) return;
      const f = (st.y - HOR) / (H - HOR), x = (st.x + phase * 30 + W) % W;
      AH.attr(st.e, { x1: x, y1: st.y, x2: x + 20 + 40 * f, y2: st.y, 'stroke-width': 1 + 2 * f });
    });
    // Tree and flag.
    const lean = Math.min(16, kn * 0.4) + sway * Math.min(6, kn * 0.15);
    AH.attr(crown, { transform: `rotate(${lean.toFixed(1)} 0 -46)` });
    AH.attr(crownShape, { rx: 30 + Math.min(4, kn * 0.1), ry: 34 - Math.min(6, kn * 0.15) });
    const lift = AH.clamp(kn / 14, 0, 1);                // 0 hanging, 1 straight out
    const flap = Math.sin(t * (4 + kn * 0.6)) * (2 + kn * 0.12);
    const ang = (1 - lift) * 80;                         // degrees below horizontal
    const L = 46, Hh = 26, u = AH.V.dir(90 + ang), n = AH.V.perp(u);
    const p0 = [poleX, poleTop], p1 = [poleX, poleTop + Hh * Math.cos(ang * AH.RAD)];
    const tipT = AH.V.add(p0, AH.V.mul(u, L)), tipB = AH.V.add(p1, AH.V.mul(u, L));
    const mid = AH.V.add(AH.V.lerp(p0, tipT, 0.55), AH.V.mul(n, flap));
    const midB = AH.V.add(AH.V.lerp(p1, tipB, 0.55), AH.V.mul(n, flap));
    AH.attr(flag, { d: `M${p0[0]} ${p0[1]}Q${mid[0]} ${mid[1]} ${tipT[0]} ${tipT[1]}L${tipB[0]} ${tipB[1]}Q${midB[0]} ${midB[1]} ${p1[0]} ${p1[1]}Z` });
    // Leaves fly from 5 Bft.
    leafList.forEach((lf, i) => {
      const on = b >= 5 && i < (b - 4) * 4;
      lf.e.style.display = on ? '' : 'none';
      if (!on) return;
      lf.x += kn * 0.25; lf.y += Math.sin(t * 3 + i) * 0.6 + 0.2;
      if (lf.x > W || lf.y > HOR + 40) { lf.x = 100 + Math.random() * 40; lf.y = HOR - 90 + Math.random() * 40; }
      AH.attr(lf.e, { cx: lf.x, cy: lf.y, transform: `rotate(${(t * 200 + i * 40) % 360} ${lf.x} ${lf.y})` });
    });
  }

  function update() {
    const b = AHWE.bftOf(kn);
    const r = AHWE.load(kn);
    AH.attr(marker, { transform: `translate(${bx(kn)} ${BY - 2})` });
    AH.attr(markTxt, { x: AH.clamp(bx(kn), 60, W - 60), text: `${kn} kn · ${b.bft} Bft` });
    marker.style.display = guessing ? 'none' : '';
    markTxt.style.display = guessing ? 'none' : '';
    boat.set(AHWE.heelFor(r), r, [560, 360]);
    windArrow.set([380, 130], [380 + 40 + Math.min(80, kn * 2.2), 130]);
    windArrow.show(kn >= 1);
    rBft.set(`${b.bft} · ${b.name}`);
    rKmh.set(`${Math.round(AHWE.kmh(kn))} km/u`);
    rRule.set(`${AHWE.ruleKn(b.bft)} kn`);
    what.innerHTML = `<b>Land:</b> ${b.land} <b>Water:</b> ${b.water}`;
    if (AH.reduceMotion) drawWater(0);
  }

  update();
  if (!AH.reduceMotion) {
    AH.loop(root, (dt, t) => {
      phase += dt * (0.4 + kn * 0.08);
      sway = Math.sin(t * (1.5 + kn * 0.12));
      t0 = t;
      drawWater(t);
    });
  } else drawWater(0);
});
