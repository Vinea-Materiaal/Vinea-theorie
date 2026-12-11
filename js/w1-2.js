/*
 * 1.2 Gemiddelde wind en windstoten. Ten minutes of wind run past in a graph (about 20× faster
 * than real). A line shows the mean over those ten minutes, a dot the highest gust. Next to
 * it the boat of the site heels with the wind of the moment.
 *
 * The wind is made up, not measured: a steady part, a little turbulence, and gusts that
 * arrive at random. "rustig", "normaal" and "buiig" differ in how big and how frequent the
 * gusts are.
 */
AH.viz('w1-2', ({ root, stage, controls }) => {
  const { C } = AH;
  const W = 760, H = 330, SPAN = 600, SPEED = 20;   // seconds in the graph; real time × SPEED
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Grafiek van de wind over tien minuten, met het gemiddelde en de hoogste windstoot, en jouw boot die meehelt' });

  // The boat on a strip of water.
  AH.el('rect', { x: 0, y: 0, width: 220, height: H, fill: C.sky }, s);
  AH.el('rect', { x: 0, y: 230, width: 220, height: H - 230, fill: C.water }, s);
  const boat = AHWE.rearBoat(AH.el('g', {}, s), { s: 24 });
  const nowArrow = AH.arrow(s, { color: C.werkelijk, width: 5 });
  const nowTxt = AH.text(s, 110, 40, '', { cls: 'lbl big', fill: C.werkelijk });
  AH.text(s, 110, 62, 'nu', { cls: 'lbl small', fill: C.muted });

  // The graph; made again with a new scale when the wind or the kind of day changes.
  const CH = { x: 270, y: 36, w: 470, h: 230 };
  let ch, line, meanLine, gustDot, gustTxt, meanTxt, gustBand;
  function makeChart(top) {
    if (ch) s.removeChild(ch.el);
    ch = AH.chart(s, { ...CH, xr: [-SPAN, 0], yr: [0, top], xticks: [-600, -480, -360, -240, -120, 0], yticks: Array.from({ length: top / 10 + 1 }, (_, i) => i * 10), xlabel: 'seconden geleden (10 minuten)', ylabel: 'wind (kn)' });
    gustBand = AH.el('rect', { fill: C.kracht, opacity: 0.08 }, ch.el);
    line = ch.line(C.werkelijk, { width: 2.5 });
    meanLine = ch.line(C.accent, { width: 2.5, dash: '8 6' });
    gustDot = ch.dot(C.kracht, 6);
    gustTxt = AH.text(ch.el, 0, 0, '', { cls: 'lbl', fill: C.kracht });
    meanTxt = AH.text(ch.el, 0, 0, '', { cls: 'lbl', fill: C.accent, anchor: 'start' });
  }

  /* ---------- Controls ---------- */
  const mean = AH.slider(controls, { label: 'Gemiddelde wind', min: 2, max: 25, step: 1, value: 12, fmt: (v) => `${v} kn · ${AHWE.bftOf(v).bft} Bft` });
  const kind = AH.choice(controls, { label: 'Soort dag', value: 'normaal', options: [
    { value: 'rustig', label: 'rustig' }, { value: 'normaal', label: 'normaal' }, { value: 'buiig', label: 'buiig' },
  ] });
  const out = AH.readouts(controls);
  const rMean = out.add('Gemiddeld (10 min)', C.accent);
  const rGust = out.add('Hoogste windstoot', C.kracht);
  const report = AH.htmlEl('p', { class: 'wat-zie-je' }, controls);
  const verdict = AH.verdict(controls);

  // Gust size (part of the mean) and gusts per minute for each kind of day.
  const KIND = {
    rustig: { gust: 0.22, rate: 1.2, turb: 0.05 },
    normaal: { gust: 0.45, rate: 1.6, turb: 0.08 },
    buiig: { gust: 0.95, rate: 0.9, turb: 0.1 },
  };

  // The wind as a list of samples, one per second; gusts are smooth bumps.
  const series = [];
  let gusts = [], clock = 0, turb = 0;
  function windAt(t) {
    const k = KIND[kind.value], m = mean.value;
    let g = 0;
    for (const q of gusts) {
      const x = (t - q.t) / q.d;
      if (x > -1 && x < 1) g += q.a * Math.pow(Math.cos(x * Math.PI / 2), 2);
    }
    // A gust brings more than it takes away: subtract the average so the mean stays m.
    const avgG = k.gust * 0.55 * k.rate / 60 * 30;
    return Math.max(0, m * (1 + turb + g - avgG));
  }
  function addGusts(upTo) {
    const k = KIND[kind.value];
    while (!gusts.length || gusts[gusts.length - 1].t < upTo + 60) {
      const last = gusts.length ? gusts[gusts.length - 1].t : clock - SPAN;
      gusts.push({ t: last - Math.log(1 - Math.random()) * 60 / k.rate, d: 12 + Math.random() * 22, a: k.gust * (0.3 + 0.7 * Math.random()) * (Math.random() < 0.15 ? 1.6 : 1) });
    }
    gusts = gusts.filter((q) => q.t > upTo - SPAN - 60);
  }
  function step() {
    const k = KIND[kind.value];
    turb = 0.85 * turb + k.turb * (Math.random() * 2 - 1) * 0.55;
    addGusts(clock);
    series.push(windAt(clock));
    if (series.length > SPAN + 1) series.shift();
    clock += 1;
  }
  function refill() {
    const k = KIND[kind.value];
    makeChart(Math.max(30, Math.ceil(mean.value * (1 + k.gust * 1.8) / 10) * 10));
    series.length = 0; gusts = [];
    clock = 0;
    for (let i = 0; i <= SPAN; i++) step();
  }

  let shown = 0;
  function draw() {
    const n = series.length;
    line.set(series.map((v, i) => [i - (n - 1), v]));
    const avg = series.reduce((a, v) => a + v, 0) / n;
    let mi = 0;
    series.forEach((v, i) => { if (v > series[mi]) mi = i; });
    const gust = series[mi];
    const X = ch.X, Y = ch.Y;
    AH.attr(meanLine.el, { d: `M${X(-SPAN)} ${Y(avg)}H${X(0)}` });
    AH.attr(gustBand, { x: 0, y: Y(gust), height: Math.max(0, Y(avg) - Y(gust)) });
    AH.attr(gustBand, { width: CH.w });
    AH.attr(gustDot.el, { cx: X(mi - (n - 1)), cy: Y(gust) });
    AH.attr(gustTxt, { x: AH.clamp(X(mi - (n - 1)), 40, 430), y: Y(gust) - 14, text: `windstoot ${Math.round(gust)} kn` });
    AH.attr(meanTxt, { x: 6, y: Y(avg) + 14, text: `gemiddeld ${Math.round(avg)} kn` });
    const now = series[n - 1];
    shown += (now - shown) * 0.3;
    const r = AHWE.load(shown);
    boat.set(AHWE.heelFor(r), r, [110, 255]);
    nowArrow.set([40, 100], [40 + Math.min(150, 20 + shown * 4), 100]);
    AH.attr(nowTxt, { text: `${Math.round(now)} kn` });
    return { avg, gust };
  }

  let lastText = 0;
  function texts(avg, gust) {
    rMean.set(`${Math.round(avg)} kn · ${AHWE.bftOf(avg).bft} Bft`);
    rGust.set(`${Math.round(gust)} kn · ${AHWE.bftOf(gust).bft} Bft`);
    const diff = gust - avg;
    report.innerHTML = `<b>In het weerbericht:</b> ${AHWE.bftOf(avg).bft} Bft, ${Math.round(avg)} knopen, ${diff > 10 ? `windstoten ${Math.round(gust)} knopen` : 'geen windstoten genoemd'}.`;
    const f = Math.pow(gust / Math.max(avg, 1), 2);
    verdict.set(`In de hardste windstoot is de kracht van de wind ${AH.fmt(f, 1)} keer zo groot als bij het gemiddelde.`, f > 2 ? 'bad' : f > 1.5 ? '' : 'good');
  }

  mean.on(() => { refill(); const r = draw(); texts(r.avg, r.gust); });
  kind.on(() => { refill(); const r = draw(); texts(r.avg, r.gust); });
  refill();
  const first = draw();
  texts(first.avg, first.gust);

  if (!AH.reduceMotion) {
    let acc = 0;
    AH.loop(root, (dt, t) => {
      acc += dt * SPEED;
      while (acc >= 1) { step(); acc -= 1; }
      const r = draw();
      if (t - lastText > 0.5) { texts(r.avg, r.gust); lastText = t; }
    });
  }
});
