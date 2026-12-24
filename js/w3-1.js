/*
 * 3.1 Welke wolk? Four clouds above a lake: cumulus, cumulonimbus, shelfcloud and
 * nimbostratus (the clouds of the CWO presentation). Tap one for what it brings. (Lage bewolking: zie de foto onder de oefening.) "Raad de wolk" shows one cloud: what is going to happen?
 */
AH.viz('w3-1', ({ stage, controls }) => {
  const { C } = AH;
  let W = 760, H = 380, WY = 322;
  const s = AH.svg(stage, { viewBox: [0, 0, W, H], label: 'Vier wolken boven een meer: cumulus, cumulonimbus, shelfcloud en nimbostratus. Tik op een wolk.' });
  s.removeAttribute('role');   // de wolken zijn knoppen: het geheel is dus geen plaatje
  const defs = AH.el('defs', {}, s);
  const grad = AH.el('linearGradient', { id: 'w31-sky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  AH.el('stop', { offset: 0, 'stop-color': '#a9cfe8' }, grad);
  AH.el('stop', { offset: 1, 'stop-color': '#eef8fd' }, grad);

  const KINDS = ['cumulus', 'cumulonimbus', 'shelf', 'nimbostratus'];
  // Per wolk: x, y, schaal, y van de naam, en de ring eromheen [dy, rx, ry]. Smal = telefoon, twee aan twee.
  const LAYOUTS = {
    breed: {
      W: 760, H: 380, WY: 322, hint: [560, 24],
      plek: { cumulus: [82, 132, 0.85, 158, [-22, 80, 52]], cumulonimbus: [290, 296, 0.8, 356, [-90, 158, 122]], shelf: [545, 296, 0.75, 356, [-14, 118, 52]], nimbostratus: [625, 130, 0.85, 188, [0, 108, 50]] },
      groot: { cumulus: [380, 210, 1.6], cumulonimbus: [380, 300, 1.15], shelf: [420, 300, 1.4], nimbostratus: [380, 200, 1.5] },
    },
    smal: {
      W: 400, H: 400, WY: 345, hint: [200, 18],
      plek: { cumulus: [84, 104, 0.8, 124, [-20, 72, 46]], cumulonimbus: [128, 318, 0.66, 384, [-72, 126, 98]], shelf: [306, 318, 0.66, 384, [-10, 92, 44]], nimbostratus: [300, 76, 0.8, 134, [2, 96, 46]] },
      groot: { cumulus: [195, 230, 1.6], cumulonimbus: [190, 325, 1.05], shelf: [215, 325, 1.25], nimbostratus: [200, 200, 1.5] },
    },
  };
  let L = LAYOUTS.breed, gekozen = null, parts = {}, tapHint = null, quiz = null;

  function teken(smal) {
    L = LAYOUTS[smal ? 'smal' : 'breed'];
    ({ W, H, WY } = L);
    [...s.childNodes].forEach((n) => { if (n !== defs) n.remove(); });
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    AH.el('rect', { x: 0, y: 0, width: W, height: WY, fill: 'url(#w31-sky)' }, s);
    AH.el('rect', { x: 0, y: WY, width: W, height: H - WY, fill: C.water }, s);
    AH.el('path', { d: `M0 ${WY} C${W * 0.2} ${WY - 8} ${W * 0.34} ${WY - 4} ${W * 0.45} ${WY} Z`, fill: '#9cc98a' }, s);
    const scene = AH.el('g', {}, s);
    parts = {};
    for (const k of KINDS) {
      const [x, y, sc, naamY, [dy, rx, ry]] = L.plek[k];
      const g = AH.el('g', { class: 'wolk', tabindex: 0, role: 'button', 'aria-label': AHWE.CLOUDS[k].name }, scene);
      // Doorzichtig tikvlak: ook naast de wolk en op de naam raak je hem.
      AH.el('ellipse', { cx: x, cy: y + dy, rx, ry, fill: '#fff', opacity: 0 }, g);
      const ring = AH.el('ellipse', { cx: x, cy: y + dy, rx, ry, fill: 'none', stroke: C.title, 'stroke-width': 3, 'stroke-dasharray': '8 6', opacity: k === gekozen ? 1 : 0 }, g);
      AHWE.cloud(g, k, x, y, sc);
      AH.text(g, x, naamY, AHWE.CLOUDS[k].name, { cls: 'lbl', fill: C.fg });
      parts[k] = { g, ring };
      g.addEventListener('click', () => pick(k));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); } });
    }
    tapHint = AH.text(s, L.hint[0], L.hint[1], 'tik op een wolk', { cls: 'lbl hint', fill: C.accent });
    if (gekozen) tapHint.style.display = 'none';
    // The quiz: one big cloud.
    quiz = AH.el('g', { display: quizAan() ? '' : 'none' }, s);
    if (quizAan()) tekenQuiz();
  }

  /* ---------- Controls ---------- */
  const info = AH.htmlEl('div', { class: 'wolk-info' }, controls);
  const guessBtn = AH.button(controls, { label: 'Raad de wolk', secondary: true });
  const quizBox = AH.htmlEl('div', { class: 'raad', hidden: '' }, controls);
  const answer = AH.choice(quizBox, { label: 'Wat gaat er gebeuren?', value: null, options: KINDS.map((k) => ({ value: k, label: AHWE.CLOUDS[k].means.toLowerCase() })) });
  const quizVerdict = AH.verdict(quizBox);
  const nextBtn = AH.button(quizBox, { label: 'Nog een', secondary: true });

  function pick(k) {
    gekozen = k;
    tapHint.style.display = 'none';
    for (const q of KINDS) AH.attr(parts[q].ring, { opacity: q === k ? 1 : 0 });
    const c = AHWE.CLOUDS[k];
    info.innerHTML = `<h3>${c.name}: ${c.means.toLowerCase()}</h3><p>${c.text}</p>`;
  }
  info.innerHTML = '<p>Tik op een wolk om te zien wat hij brengt.</p>';


  let quizKind = null;
  function quizAan() { return !quizBox.hidden; }
  function tekenQuiz() {
    quiz.textContent = '';
    AH.el('rect', { x: 0, y: 0, width: W, height: WY, fill: 'url(#w31-sky)' }, quiz);
    AH.el('rect', { x: 0, y: WY, width: W, height: H - WY, fill: C.water }, quiz);
    AHWE.cloud(quiz, quizKind, ...L.groot[quizKind]);
  }
  function newQuiz() {
    const prev = quizKind;
    do quizKind = KINDS[Math.floor(Math.random() * KINDS.length)]; while (quizKind === prev);
    tekenQuiz();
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
  AHWE.indeling(stage, teken);
});
