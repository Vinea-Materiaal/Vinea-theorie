/*
 * 3.1 Welke wolk? Four clouds above a lake: cumulus, cumulonimbus, shelfcloud and
 * nimbostratus (the clouds of the CWO presentation). Tap one for what it brings. "Lage
 * bewolking" slides a grey layer in front of the cumulonimbus: you no longer see it, but it
 * is still there. "Raad de wolk" shows one cloud: what is going to happen?
 */
AH.viz('w3-1', ({ stage, controls }) => {
  const { C } = AH;
  const W = 760, H = 380, WY = 322;
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Vier wolken boven een meer: cumulus, cumulonimbus, shelfcloud en nimbostratus. Tik op een wolk.' });
  const defs = AH.el('defs', {}, s);
  const grad = AH.el('linearGradient', { id: 'w31-sky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  AH.el('stop', { offset: 0, 'stop-color': '#a9cfe8' }, grad);
  AH.el('stop', { offset: 1, 'stop-color': '#eef8fd' }, grad);
  AH.el('rect', { x: 0, y: 0, width: W, height: WY, fill: 'url(#w31-sky)' }, s);
  AH.el('rect', { x: 0, y: WY, width: W, height: H - WY, fill: C.water }, s);
  AH.el('path', { d: `M0 ${WY} C150 ${WY - 8} 260 ${WY - 4} 340 ${WY} Z`, fill: '#9cc98a' }, s);

  const KINDS = ['cumulus', 'cumulonimbus', 'shelf', 'nimbostratus'];
  const PLACE = {
    cumulus: [105, 150, 0.85],
    cumulonimbus: [290, 296, 0.8],
    shelf: [530, 296, 0.75],
    nimbostratus: [655, 150, 0.8],
  };
  const scene = AH.el('g', {}, s);
  const parts = {};
  for (const k of KINDS) {
    const [x, y, sc] = PLACE[k];
    const g = AH.el('g', { class: 'wolk', tabindex: 0, role: 'button', 'aria-label': AHWE.CLOUDS[k].name }, scene);
    const ring = AH.el('ellipse', { cx: x, cy: y - (k === 'cumulonimbus' ? 90 : 25), rx: k === 'cumulonimbus' ? 115 : 100, ry: k === 'cumulonimbus' ? 120 : 55, fill: 'none', stroke: C.title, 'stroke-width': 3, 'stroke-dasharray': '8 6', opacity: 0 }, g);
    AHWE.cloud(g, k, x, y, sc);
    const lbl = AH.text(g, x, k === 'cumulonimbus' || k === 'shelf' ? WY + 30 : y + 26, AHWE.CLOUDS[k].name, { cls: 'lbl', fill: C.fg });
    parts[k] = { g, ring, lbl };
    g.addEventListener('click', () => pick(k));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); } });
  }
  // Low clouds in front of the cumulonimbus.
  const low = AH.el('g', { opacity: 0 }, s);
  AH.el('path', { d: `${AHWE.puff(170, 420, 250, 40, 6, 0.9)}`, fill: '#b7c1cf' }, low);
  AH.el('rect', { x: 170, y: 120, width: 250, height: 130, fill: '#b7c1cf' }, low);
  AH.el('path', { d: AHWE.puff(150, 440, 140, 30, 7, 1.4), fill: '#c4cdd9' }, low);
  AH.text(low, 295, 190, 'lage bewolking', { cls: 'lbl', fill: C.fg });
  const tapHint = AH.text(s, W / 2, 22, 'tik op een wolk', { cls: 'lbl hint', fill: C.accent });

  // The quiz: one big cloud.
  const quiz = AH.el('g', { display: 'none' }, s);

  /* ---------- Controls ---------- */
  const info = AH.htmlEl('div', { class: 'wolk-info' }, controls);
  const lowT = AH.toggle(controls, { label: 'Lage bewolking ervoor', value: false });
  const guessBtn = AH.button(controls, { label: 'Raad de wolk', secondary: true });
  const quizBox = AH.htmlEl('div', { class: 'raad', hidden: '' }, controls);
  const answer = AH.choice(quizBox, { label: 'Wat gaat er gebeuren?', value: null, options: KINDS.map((k) => ({ value: k, label: AHWE.CLOUDS[k].means.toLowerCase() })) });
  const quizVerdict = AH.verdict(quizBox);
  const nextBtn = AH.button(quizBox, { label: 'Nog een', secondary: true });

  function pick(k) {
    tapHint.style.display = 'none';
    for (const q of KINDS) AH.attr(parts[q].ring, { opacity: q === k ? 1 : 0 });
    const c = AHWE.CLOUDS[k];
    info.innerHTML = `<h3>${c.name}: ${c.means.toLowerCase()}</h3><p>${c.text}</p>`;
  }
  info.innerHTML = '<p>Tik op een wolk om te zien wat hij brengt.</p>';

  lowT.on((on) => {
    low.setAttribute('opacity', on ? 0.97 : 0);
    if (on) info.innerHTML = '<h3>Verstopt</h3><p>Lage bewolking kan een cumulonimbus verbergen. Je ziet alleen een donkere onderkant en regen. Twijfel je bij een donkere wolk? Kijk op de onweerradar en bij het KNMI.</p>';
  });

  let quizKind = null;
  function newQuiz() {
    const prev = quizKind;
    do quizKind = KINDS[Math.floor(Math.random() * KINDS.length)]; while (quizKind === prev);
    quiz.textContent = '';
    AH.el('rect', { x: 0, y: 0, width: W, height: WY, fill: 'url(#w31-sky)' }, quiz);
    AH.el('rect', { x: 0, y: WY, width: W, height: H - WY, fill: C.water }, quiz);
    const big = { cumulus: [380, 210, 1.6], cumulonimbus: [380, 300, 1.15], shelf: [420, 300, 1.4], nimbostratus: [380, 200, 1.5] }[quizKind];
    AHWE.cloud(quiz, quizKind, ...big);
    answer.value = null;
    quizVerdict.set('');
    nextBtn.hidden = true;
  }
  guessBtn.addEventListener('click', () => {
    const on = quizBox.hidden;
    quizBox.hidden = !on;
    quiz.setAttribute('display', on ? '' : 'none');
    guessBtn.textContent = on ? 'Stop met raden' : 'Raad de wolk';
    info.hidden = on;
    lowT.el.hidden = on;
    if (on) newQuiz();
  });
  nextBtn.addEventListener('click', newQuiz);
  answer.on((k) => {
    const c = AHWE.CLOUDS[quizKind];
    if (k === quizKind) quizVerdict.set(`Goed: een ${c.name.toLowerCase()}. ${c.text}`, 'good');
    else quizVerdict.set(`Dit is een ${c.name.toLowerCase()}: ${c.means.toLowerCase()}. ${c.text}`, 'bad');
    nextBtn.hidden = false;
  });
  nextBtn.hidden = true;
});
