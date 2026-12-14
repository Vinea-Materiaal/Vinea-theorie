/* Surf, materiaal 4. Dezelfde paren eerst met uitleg, daarna zonder namen. */
(() => {
  'use strict';
  const root = document.getElementById('sets');
  if (!root) return;
  const stage = root.querySelector('.stage');
  const lees = root.querySelector('[data-verkennen]');
  const oefen = root.querySelector('[data-oefenen]');
  const soort = ['Freestyle', 'Race/slalom'];
  const fg = '#1d2747', teal = '#00848e', licht = '#d6f1f3', paars = '#6c2888';
  const delen = [
    {
      naam: 'Board', teken: board,
      uitleg: 'Kijk naar de achterste voetband. De freestyler staat dicht bij de middenlijn. De slalomsurfer staat verder naar achteren en naar buiten om veel druk op de vin te kunnen opvangen.',
    }, {
      naam: 'Zeil', teken: zeil,
      uitleg: 'Het hoge onderlijk van het freestylezeil laat ruimte voor trucs. Het slalomzeil reikt bijna tot op het dek. In de brede mastslurf zitten de cambers die het profiel stabiel houden.',
    }, {
      naam: 'Vin', teken: vin,
      uitleg: 'De korte freestylevin laat makkelijk los als je de plank opzij draait. De langere, rechte slalomvin geeft meer grip als je er hard tegen duwt.',
    },
  ];

  function el(p, tag, attrs) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    p.appendChild(n);
    return n;
  }
  function lijn(p, d, fill = 'none', stroke = fg, breedte = 2) {
    el(p, 'path', { d, fill, stroke, 'stroke-width': breedte, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  }
  function tekst(p, x, y, label, kleur = fg, grootte = 16) {
    el(p, 'text', { x, y, fill: kleur, 'text-anchor': 'middle', 'font-size': grootte, 'font-weight': 600 }).textContent = label;
  }

  // Bovenaanzicht. De voorste voetbanden zijn gespiegeld rond de middenlijn.
  function board(g, race) {
    lijn(g, race
      ? 'M0 48 C47 48 53 130 45 255 Q44 276 32 284 Q0 290 -32 284 Q-44 276 -45 255 C-53 130 -47 48 0 48Z'
      : 'M0 56 C46 59 47 164 32 241 Q25 273 0 278 Q-25 273 -32 241 C-47 164 -46 59 0 56Z', '#fff', fg, 2.5);
    lijn(g, 'M-29 111 Q-22 66 0 65 Q19 66 25 89 Z', licht, licht);
    lijn(g, 'M-29 119 L27 96 L29 102 L-30 126Z', teal, teal);
    lijn(g, 'M0 132v29', 'none', '#5b6785', 8);
    el(g, 'circle', { cx: 0, cy: 144, r: 5, fill: fg });
    for (const k of [1, -1]) {
      const kant = el(g, 'g', { transform: 'scale(' + k + ' 1)' });
      lijn(kant, race ? 'M8 179 L41 189 L37 259 L16 275Z' : 'M1 168 L28 178 L14 253 L1 259Z', licht, licht);
      lijn(kant, race ? 'M22 193 Q35 191 36 212 M27 240 Q36 243 30 261' : 'M8 181 Q22 182 22 198', 'none', fg, 7);
    }
    if (!race) lijn(g, 'M0 226 L0 245', 'none', fg, 8);
  }

  function zeil(g, race) {
    const doek = el(g, 'g', { transform: 'translate(-58 0)' });
    lijn(doek, race ? 'M0 280 Q-2 119 22 44 L57 53 Q111 114 130 200 L109 268Z'
      : 'M0 280 Q0 125 20 57 L46 65 Q88 116 97 205 L73 232Z', '#f4f6fb', fg, 2.5);
    lijn(doek, race ? 'M28 52 L55 59 L87 111 L21 96Z' : 'M24 64 L44 71 L70 113 L17 103Z', teal, teal);
    lijn(doek, race ? 'M19 143 L104 157 L121 198 L100 237 L19 245Z'
      : 'M12 146 L81 157 L91 204 L70 221 L12 250Z', '#bfe3f5', '#8fcbe8');
    lijn(doek, race ? 'M3 275 Q-1 116 23 48 Q18 130 26 275Z' : 'M3 275 Q2 125 21 59 Q8 136 9 271Z', licht, teal);
    lijn(doek, race ? 'M17 96 L89 109 M10 130 L107 143 M5 166 L122 175 M4 227 L120 223 M3 252 L114 250'
      : 'M15 102 L70 113 M9 139 L83 150 M4 232 L74 229', 'none', fg, 1.5);
    if (race) {
      for (const [x, y] of [[10, 130], [6, 166], [4, 227], [4, 252]]) {
        lijn(doek, `M${x} ${y - 5}l12 5 -12 5z`, paars, paars);
      }
    }
    lijn(doek, race ? 'M2 195 L129 200' : 'M2 195 L96 205', 'none', fg, 5);
    lijn(doek, 'M-21 282H149', 'none', '#8fcbe8', 3);
  }

  function vin(g, race) {
    lijn(g, 'M-81 85 L-81 66 Q-3 58 81 64 L81 85Z', '#fff', fg, 2.5);
    lijn(g, 'M-76 74 H76', 'none', teal, 4);
    lijn(g, race ? 'M-26 85H28 Q25 197 -13 264 Q-21 277 -28 268 L-25 185Z'
      : 'M-24 85H26 Q10 159 -22 168 Q-32 171 -29 150Z', licht, fg, 2.5);
    lijn(g, race ? 'M-14 92 L-19 248' : 'M-14 92 L-19 151', 'none', teal, 3);
  }

  function toon(deel, links = 0, blind = false) {
    stage.replaceChildren();
    const ids = [links, 1 - links];
    const label = blind ? delen[deel].naam + ' A en B' : delen[deel].naam + ' voor freestyle en race/slalom';
    const s = el(stage, 'svg', { role: 'img', 'aria-label': label, viewBox: '0 0 440 305' });
    lijn(s, 'M220 8V296', 'none', '#d5e3ea', 1.5);
    ids.forEach((id, i) => {
      const g = el(s, 'g', { transform: 'translate(' + (110 + i * 220) + ' 0)' });
      tekst(g, 0, 27, blind ? 'AB'[i] : soort[id], fg, 18);
      delen[deel].teken(g, id === 1);
    });
  }

  const vragen = [
    [2, 0, 'Je wilt na de afzet de staart makkelijk opzij laten glijden. Welke vin past daarbij?', 'De korte vin laat bij een draai makkelijker los.'],
    [0, 1, 'Je wilt op snelheid zo veel mogelijk tegendruk geven op de vin. Op welk board kun je het verst buitenop staan?', 'De voetbanden staan buiten op de brede staart. Zo heb je een grote arm.'],
    [1, 1, 'Op een lang rak wil je dat het profiel ook in vlagen stabiel blijft. Welk zeil kies je?', 'De cambers in de brede mastslurf houden het profiel op zijn plek.'],
    [0, 0, 'Je wilt je voeten bij een sprong dicht bij de middenlijn houden. Welk board kies je?', 'Op dit board zit de achterste voetband midden op de plank.'],
    [2, 1, 'Je vaart met een groot zeil en een brede staart. Welke vin helpt je om veel zijwaartse druk op te vangen?', 'De langere vin levert bij dezelfde vaart meer grip dan de korte freestylevin.'],
    [1, 0, 'Je wilt het zeil laag over de plank draaien bij een truc. Welk zeil laat je meer ruimte?', 'Het hoge onderlijk blijft makkelijker vrij van het dek.'],
  ];
  const modus = root.querySelector('.controls > .seg').children;
  const onderdelen = lees.querySelectorAll('button');
  const antwoorden = oefen.querySelectorAll('.od-keuzes button');
  const terug = oefen.querySelector('.od-terug');
  const volgende = oefen.querySelector('.btn');
  const [stand, vraag] = oefen.querySelectorAll('p');
  let nr = 0, goed = 0, links = 0;

  function bekijk(i) {
    onderdelen.forEach((knop, j) => knop.setAttribute('aria-pressed', String(i === j)));
    lees.querySelector('p').textContent = delen[i].uitleg;
    toon(i);
  }

  function stelVraag() {
    links = Math.random() < 0.5 ? 0 : 1;
    toon(vragen[nr][0], links, true);
    stand.textContent = `Vraag ${nr + 1} van ${vragen.length}`;
    vraag.textContent = vragen[nr][2];
    terug.textContent = '';
    volgende.hidden = true;
    antwoorden.forEach(knop => { knop.disabled = false; knop.className = ''; });
  }

  antwoorden.forEach((knop, i) => knop.addEventListener('click', () => {
    const [, type, , uitleg] = vragen[nr];
    const juist = links === type ? 0 : 1;
    const raak = i === juist;
    if (raak) goed++;
    antwoorden.forEach((b, j) => {
      b.disabled = true;
      b.className = j === juist ? 'goed' : j === i ? 'fout' : '';
    });
    terug.className = 'od-terug ' + (raak ? 'goed' : 'fout');
    terug.innerHTML = `<b>${raak ? 'Klopt.' : 'Kies ' + 'AB'[juist] + '.'}</b> ${uitleg}`;
    const klaar = nr + 1 === vragen.length;
    if (klaar) terug.append(` Je hebt ${goed} van de ${vragen.length} goed.`);
    volgende.textContent = klaar ? 'Nog een keer' : 'Volgende';
    volgende.hidden = false;
    volgende.focus({ preventScroll: true });
  }));

  volgende.addEventListener('click', () => {
    nr = (nr + 1) % vragen.length;
    if (!nr) goed = 0;
    stelVraag();
    antwoorden[0].focus({ preventScroll: true });
  });
  onderdelen.forEach((knop, i) => knop.addEventListener('click', () => bekijk(i)));
  Array.from(modus).forEach((knop, i) => knop.addEventListener('click', () => {
    if (knop.getAttribute('aria-pressed') === 'true') return;
    modus[0].setAttribute('aria-pressed', String(i === 0));
    modus[1].setAttribute('aria-pressed', String(i === 1));
    lees.hidden = i !== 0;
    oefen.hidden = i === 0;
    if (i === 0) bekijk(0);
    else { nr = goed = 0; stelVraag(); }
  }));
  bekijk(0);
})();
