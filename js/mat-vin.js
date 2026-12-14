/* Materiaal surf · 2. Het zwaard en de verschillende vinnen van opzij, de voetbanden van bovenaf. */
(() => {
  'use strict';
  const fg = '#1d2747', grijs = '#5b6785', paars = '#6c2888', teal = '#00848e', licht = '#d6f1f3';
  function el(p, tag, a) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in a) e.setAttribute(k, a[k]);
    p.appendChild(e);
    return e;
  }
  const svg = (p, w, h, naam) => el(p, 'svg', { viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': naam });
  const pad = (p, d, fill = 'none', stroke = fg, breedte = 2) =>
    el(p, 'path', { d, fill, stroke, 'stroke-width': breedte, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  function tekst(p, x, y, t, kleur = fg, anker = 'middle') {
    el(p, 'text', { x, y, 'text-anchor': anker, 'font-size': 16, 'font-weight': 600,
      fill: kleur, 'font-family': 'Poppins, system-ui, sans-serif', 'paint-order': 'stroke',
      stroke: '#fff', 'stroke-width': 4, 'stroke-linejoin': 'round' }).textContent = t;
  }

  function lesboard(host) {
    const s = svg(host, 434, 220, 'Lesboard met een zwaard in de zwaardkast onder het midden en een vin onder de tail.');
    el(s, 'rect', { x: 0, y: 80, width: 434, height: 140, fill: '#bfe3f5', opacity: 0.75 });
    pad(s, 'M0 80 H434', 'none', '#8fcbe8');
    pad(s, 'M20 50 Q66 70 169 66 L410 68 L408 87 Q252 94 98 86 Q31 74 20 50Z', '#fff');
    pad(s, 'M41 63 Q103 83 152 77', 'none', teal, 6);
    pad(s, 'M210 71 H326 V85 H210Z', '#f3ecf6', paars, 1.5);
    pad(s, 'M298 67 Q308 47 318 67 M361 67 Q368 51 379 67', 'none', fg, 5);
    pad(s, 'M211 86 L225 187 Q227 195 244 189 L240 86Z', '#efe4f4', paars, 2.5);
    pad(s, 'M371 88 Q382 127 402 150 Q413 159 406 139 L396 88Z', licht, teal, 2.5);
    pad(s, 'M63 40 L37 55 M366 36 L402 69 M220 30 L244 75 M199 166 L228 149 M363 162 L396 139', 'none', grijs, 1.5);
    tekst(s, 71, 33, 'nose');
    tekst(s, 218, 24, 'zwaardkast', paars);
    tekst(s, 358, 30, 'tail');
    tekst(s, 157, 176, 'zwaard', paars);
    tekst(s, 346, 174, 'vin', teal);
  }

  // Dezelfde oriëntatie en tekenschaal voor alle vinnen. De kop zit boven de horizontale lijn.
  const vinnen = {
    wave: 'M42 25 Q55 64 106 86 Q117 90 107 81 Q83 61 85 25Z',
    freestyle: 'M42 25 L52 75 Q61 81 74 74 L79 25Z',
    freestylewave: 'M42 25 Q51 67 90 91 Q112 102 106 91 Q92 63 94 25Z',
    freeride: 'M42 25 Q59 88 78 115 Q84 123 96 114 L91 25Z',
    slalom: 'M42 25 L56 137 Q63 143 73 137 L82 25Z',
    wier: 'M26 25 L106 99 Q114 104 129 98 L100 25Z',
  };
  document.querySelectorAll('[data-mat-vin]').forEach((host) => {
    const type = host.dataset.matVin;
    if (type === 'lesboard') return lesboard(host);
    const s = svg(host, 150, 150, 'Vorm van de vin van opzij, voorrand links');
    pad(s, 'M42 25 L47 9 H77 L82 25Z', grijs);
    pad(s, vinnen[type], licht, fg, 2.3);
    pad(s, 'M14 25 H136', 'none', teal, 3);
  });

  const root = document.getElementById('banden');
  if (!root) return;
  const s = svg(root.querySelector('.stage'), 460, 270, 'Stand van de voorste en achterste voetbanden op een board van bovenaf, met de neus links.');
  el(s, 'rect', { width: 460, height: 270, fill: '#eef8fd' });
  pad(s, 'M19 131 C19 51 262 36 420 75 Q442 80 442 131 Q442 182 420 187 C262 226 19 211 19 131Z', '#fff', fg, 2.5);
  pad(s, 'M32 130 Q36 81 151 68 L104 178 Q32 165 32 130Z', '#bfe3f5', 'none');
  pad(s, 'M115 183 L164 67 L178 66 L129 187Z', teal, 'none');
  // Antislip en mastvoet.
  for (const kant of [1, -1]) {
    const g = el(s, 'g', { transform: 'translate(0 131) scale(1 ' + kant + ')' });
    pad(g, 'M233 10 H432 L424 46 Q340 68 221 66Z', '#e4e9f2', 'none');
  }
  pad(s, 'M22 131 H440', 'none', grijs, 1.3).setAttribute('stroke-dasharray', '5 6');
  pad(s, 'M166 131 H216', 'none', grijs, 10);
  el(s, 'circle', { cx: 191, cy: 131, r: 8, fill: fg, stroke: '#fff', 'stroke-width': 2 });
  tekst(s, 65, 138, 'nose');
  tekst(s, 190, 163, 'mastvoet');
  tekst(s, 411, 138, 'tail');
  const banden = el(s, 'g', {});
  const ctr = root.querySelector('.controls');
  const stand = { plek: 0, rail: 0, stance: 0 };
  function keuze(naam, sleutel, opties) {
    const groep = document.createElement('div');
    groep.className = 'ctl';
    groep.innerHTML = '<span class="top"></span><div class="seg" role="group"></div>';
    groep.firstChild.textContent = naam;
    const seg = groep.lastChild;
    seg.setAttribute('aria-label', naam);
    opties.forEach((optie, i) => {
      const knop = document.createElement('button');
      knop.type = 'button';
      knop.textContent = optie;
      knop.setAttribute('aria-pressed', String(i === stand[sleutel]));
      knop.addEventListener('click', () => {
        stand[sleutel] = i;
        for (const b of seg.children) b.setAttribute('aria-pressed', String(b === knop));
        teken();
      });
      seg.appendChild(knop);
    });
    ctr.appendChild(groep);
  }
  keuze('Plaats op het board', 'plek', ['Voor', 'Midden', 'Achter']);
  keuze('Afstand tot de rail', 'rail', ['Naar binnen', 'Naar buiten']);
  keuze('Stance', 'stance', ['Smal', 'Breed']);
  const uitleg = document.createElement('p');
  uitleg.className = 'anker-oordeel';
  uitleg.setAttribute('aria-live', 'polite');
  ctr.appendChild(uitleg);

  function band(x, y, hoek, kleur) {
    const g = el(banden, 'g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + hoek + ')' });
    pad(g, 'M-17 0 Q0 -3 17 0', 'none', kleur, 13);
    for (const cx of [-17, 17]) el(g, 'circle', { cx, cy: 0, r: 3, fill: '#fff' });
  }

  function teken() {
    banden.replaceChildren();
    const midden = 306 + 21 * stand.plek;
    const helft = stand.stance ? 52 : 36;
    const voor = midden - helft, achter = midden + helft;
    const afstand = stand.rail ? 44 : 23;
    for (const kant of [-1, 1]) {
      band(voor, 131 + kant * afstand, -kant * 26, teal);
      band(achter, 131 + kant * (afstand - 5), -kant * 9, paars);
    }
    pad(banden, 'M' + voor + ' ' + (117 - afstand) + ' L244 36 M' + achter + ' ' + (122 - afstand) + ' L384 36', 'none', grijs, 1.4);
    tekst(banden, 238, 27, 'voorste', teal);
    tekst(banden, 385, 27, 'achterste', paars);
    pad(banden, 'M' + voor + ' 214 v16 m0 -8 H' + achter + ' m0 -8 v16', 'none', paars, 2.5);
    tekst(banden, midden, 252, stand.stance ? 'brede stance' : 'smalle stance', paars);
    uitleg.textContent = [
      'Je gewicht blijft naar voren. Je komt eerder in de banden.',
      'Je staat tussen de twee uiterste standen in.',
      'Je board loopt losser op snelheid. Bij weinig vaart zakt de tail eerder weg.',
    ][stand.plek] + (stand.rail ? ' Bij de rail kun je meer druk op de vin geven.' : ' Dicht bij de middellijn stap je makkelijker in.') +
      (stand.stance ? ' Je staat steviger in korte golven.' : ' Je staat ontspannen op vlak water.');
  }
  teken();
})();
