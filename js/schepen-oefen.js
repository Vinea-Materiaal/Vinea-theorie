/*
 * Grote schepen: twee oefeningen.
 *
 *  - Herken het schip (data-schepen="herken"): een getekend schip van opzij (AHS.side). Eerst kies je
 *    beladen, onbeladen of "dat zie je niet", daarna welk gevaar het grootst is. Feedback na elke stap.
 *  - Wat doe je? (data-schepen="watdoeje"): een situatie met een groot schip en je groep; je kiest wat je
 *    doet en leest waarom. Zelfde opbouw als Wat doe je? bij jachtetiquette.
 *
 * Volgorde wordt gehusseld; het eerste antwoord in elke lijst is het goede.
 */
(() => {
  'use strict';
  const hussel = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const KIES = ['beladen', 'onbeladen', 'dat zie je niet'];

  // [soort, lading, goed antwoord, waaraan zie je het, [goed gevaar, fout, fout], uitleg gevaar]
  const SCHEPEN = [
    ['vracht', 1, 'beladen', 'Er steekt weinig romp boven het water uit: de luikenkap ligt vlak boven de waterlijn.',
      ['Zuiging, diepgang en remweg', 'Dode hoek en luwte', 'Geen: een vol schip ligt stabiel'],
      'Een diep en zwaar schip duwt veel water weg (zuiging), kan alleen in de vaargeul (diepgang) en remt slecht (remweg).'],
    ['vracht', 0, 'onbeladen', 'De romp steekt hoog boven het water uit en je ziet de rode onderkant.',
      ['Dode hoek, luwte en wegglijden in bochten', 'Zuiging en remweg', 'Geen: een leeg schip is licht'],
      'Een hoog schip: de schipper ziet ver voor de boeg niets, het maakt een grote luwte en het glijdt in bochten en bij wind weg.'],
    ['container', 1, 'beladen', 'Het ligt diep, er staan vier lagen containers op en de stuurhut staat helemaal omhoog om eroverheen te kijken.',
      ['Alles: diep én hoog, dus zuiging en remweg, maar ook dode hoek en luwte', 'Alleen zuiging en remweg', 'Alleen de dode hoek'],
      'Met containers is het schip zwaar en diep, en tegelijk hoog. De dode hoek is dan juist groter, ook met de stuurhut omhoog.'],
    ['container', 0, 'onbeladen', 'Er staan geen containers op, de romp steekt hoog uit en je ziet de rode onderkant.',
      ['Dode hoek, luwte en wegglijden in bochten', 'Zuiging en remweg', 'Geen: zonder containers ziet de schipper alles'],
      'Zonder lading ligt ook een containerschip hoog. De boeg steekt ver uit: een grote dode hoek, veel luwte en veel wind op de romp.'],
    ['passagier', 1, 'dat zie je niet', 'Een passagiersschip ligt vol of leeg ongeveer even diep. Aan de romp zie je het niet.',
      ['Luwte: het schip is hoog en vangt veel wind', 'De dode hoek: de schipper zit achterin', 'Geen: passagiersschepen varen langzaam'],
      'De stuurhut zit voorin, dus de dode hoek is klein. Maar met twee dekken is het schip hoog: grote luwte en veel wind op de romp. Remweg en zuiging blijven gewoon gevaren.'],
  ];

  function herken(box) {
    const W = 560, H = 190, WL = 132, SX = 4.3, SY = 7;
    const fig = box.querySelector('.schip-fig');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    fig.appendChild(svg);
    const v1 = box.querySelector('.vraag1 .keuzes'), v2 = box.querySelector('.vraag2'), k2 = v2.querySelector('.keuzes');
    const u1 = box.querySelector('.uitleg1'), u2 = box.querySelector('.uitleg2');
    const teller = box.querySelector('.info'), nieuw = box.querySelector('[data-casus="nieuw"]');
    let stapel = [], gehad = 0, score = 0;

    function teken(sch, flip) {
      svg.textContent = '';
      AH.el('rect', { x: 0, y: 0, width: W, height: WL, fill: '#eef8fd' }, svg);
      const g = AH.el('g', { transform: flip ? `translate(${W} 0) scale(-1 1)` : '' }, svg);
      const side = AHS.side(g, { sx: SX, sy: SY });
      const lift = sch[0] === 'container' && sch[1] ? AHS.TYPES.container.lift : 0;
      side.set({ kind: sch[0], load: sch[1], lift }).pose([(W - 110 * SX) / 2, WL]);
      AH.el('rect', { x: 0, y: WL, width: W, height: H - WL, fill: AH.C.water, opacity: 0.75 }, svg);
      AH.el('line', { x1: 0, x2: W, y1: WL, y2: WL, stroke: AH.C.waterDeep, 'stroke-width': 2 }, svg);
      svg.setAttribute('aria-label', `Een ${AHS.TYPES[sch[0]].name} van opzij. Ligt het beladen of onbeladen?`);
    }
    function knoppen(el, lijst, goed, klaar) {
      el.innerHTML = lijst.map((t) => `<button type="button" data-t="${t}">${t}</button>`).join('');
      el.onclick = (e) => {
        const b = e.target.closest('button[data-t]');
        if (!b || b.disabled) return;
        el.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        const ok = b.dataset.t === goed;
        b.classList.add(ok ? 'goed' : 'fout');
        if (!ok) el.querySelector(`button[data-t="${goed}"]`).classList.add('goed');
        klaar(ok);
      };
    }
    function volgende() {
      if (!stapel.length) stapel = hussel(SCHEPEN);
      const sch = stapel.pop();
      teken(sch, Math.random() < 0.5);
      u1.hidden = true; u2.hidden = true; v2.hidden = true; nieuw.hidden = true;
      knoppen(v1, KIES, sch[2], (ok1) => {
        u1.innerHTML = `${ok1 ? 'Goed. ' : `Het is <b>${sch[2] === 'dat zie je niet' ? 'niet te zien' : sch[2]}</b>. `}${sch[3]}`;
        u1.hidden = false; v2.hidden = false;
        knoppen(k2, hussel(sch[4]), sch[4][0], (ok2) => {
          gehad += 1; if (ok1 && ok2) score += 1;
          u2.innerHTML = `${ok2 ? 'Goed. ' : 'Niet helemaal. '}${sch[5]}`;
          u2.hidden = false; nieuw.hidden = false; nieuw.focus();
          teller.textContent = `${score} van ${gehad} schepen helemaal goed`;
        });
        k2.querySelector('button').focus();
      });
    }
    nieuw.addEventListener('click', () => { volgende(); v1.querySelector('button').focus(); });
    volgende();
  }

  // [situatie, [goed, fout, fout], uitleg]
  const SITUATIES = [
    ['Je groep zeilt op het Prinses Margrietkanaal in de geul voor de pleziervaart. Achter je komt een beladen vrachtschip aan. Twee cursisten varen op de rand van de vaargeul.',
      ['Roep ze nu terug naar de pleziervaartgeul, ruim voordat het schip er is.', 'Laat ze: de schipper ziet hun zeilen wel.', 'Laat ze snel voor het schip langs naar de overkant.'],
      'Een beladen schip geeft de meeste zuiging, en je cursisten zijn in een kanaal niet snel weg. Begin op tijd. Voor het schip langs naar de overkant is het gevaarlijkst: dode hoek, remweg en zuiging tegelijk.'],
    ['Je wilt met vier boten het kanaal oversteken. Links nadert een beladen schip, nog zo’n 500 m weg. Er staat weinig wind.',
      ['Wachten tot het schip en de hekgolf voorbij zijn, dan met de hele groep tegelijk haaks oversteken.', 'Nu snel oversteken: 500 m is ver genoeg.', 'De boten één voor één laten oversteken zodra er een gat is.'],
      'Met 13 km/u is het schip er al in ruim twee minuten. Met weinig wind doe je er met een groep langer over dan je denkt. Eén voor één oversteken splitst je groep aan twee kanten van de vaargeul.'],
    ['Een onbeladen schip vaart voorbij, met de wind van opzij. Een cursist zeilt aan de lijkant, zo’n 20 m van het schip.',
      ['Laat hem nu wegsturen, weg van het schip, zolang hij nog wind heeft.', 'Laat hem doorzeilen: aan de lijkant heeft hij geen last van de wind.', 'Laat hem stilliggen tot het schip voorbij is.'],
      'Aan de lijkant valt zijn wind weg: hij gaat langzamer en kan slecht sturen, en juist daar trekt de zuiging. Stilliggen is het slechtst: zonder vaart kun je niet wegsturen. Zie <a href="#s2-2">Luwte</a>.'],
    ['Je wilt even stilliggen om uitleg te geven. De plek waar het rustigst is, ligt net in een bocht van het kanaal.',
      ['Een andere plek zoeken: buiten de vaargeul en niet in een bocht of bij een havenmond.', 'Aan de binnenkant van de bocht gaan liggen: daar komt het achterschip niet.', 'Aan de buitenkant gaan liggen: daar is het breedst.'],
      'In een bocht veegt een schip een baan die veel breder is dan het schip zelf. Een onbeladen schip glijdt daarbij nog verder weg. Geen plek in de bocht is zeker vrij. Probeer het in <a href="#s3-1">Bochten en uitzwaaien</a>.'],
    ['Op het Veerse Meer gaat de sluis open. Een vrachtschip en een stel motorjachten komen tegelijk naar buiten.',
      ['Je groep bij elkaar houden, ruim weg van de sluismond, tot alles voorbij is.', 'Naar de sluismond varen, dan zien je cursisten het goed.', 'Je groep laten uitwaaieren, dan kunnen ze er makkelijk omheen.'],
      'Uit een sluis komen veel boten tegelijk, en het vrachtschip heeft bij de sluismond alle ruimte nodig. Een compacte groep op afstand is voor iedereen overzichtelijk.'],
    ['Een onbeladen vrachtschip vaart recht op je groep af. De achterste boot ligt 100 m voor de boeg in de vaargeul. De cursisten kunnen de stuurhut niet zien.',
      ['Die boot direct de vaargeul uit laten varen.', 'Zwaaien naar de schipper, dan weet hij dat jullie er zijn.', 'De boot stil laten liggen, dan kan het schip er beter omheen.'],
      'Zie jij de stuurhut niet, dan ziet de schipper jou ook niet. Bij een onbeladen schip loopt de dode hoek ruim 100 m door. Zie <a href="#s1-2">Dode hoek</a>.'],
    ['Een cursist is zijn roer kwijt en ligt in de vaargeul, ongeveer 200 m voor een beladen schip dat aankomt.',
      ['Hem direct de vaargeul uit helpen, slepend of duwend, en niet wachten op het schip.', 'Naast hem blijven liggen: het schip ziet jullie en stopt wel.', 'Een geluidssein geven, dan stopt het schip op tijd.'],
      'Ook als de schipper jullie ziet en meteen vol achteruit slaat, vaart een beladen schip nog zo’n 240 m door. Op 200 m haalt het dat niet. Zie <a href="#s3-2">Remweg</a>.'],
    ['Er komt een schip aan, en je groep is verspreid over beide kanten van de vaargeul.',
      ['Iedereen aan zijn eigen kant laten blijven tot het schip voorbij is, en daarna de groep samenbrengen.', 'Iedereen snel naar jouw kant roepen.', 'Iedereen naar het midden laten komen, zodat je ze goed ziet.'],
      'Oversteken vlak voor een schip is het gevaarlijkst. Wacht tot het voorbij is en de hekgolf weg is. Daarna steek je samen over.'],
  ];

  function watDoeJe(box) {
    const verhaal = box.querySelector('.verhaal'), k = box.querySelector('.vraag1 .keuzes');
    const uitleg = box.querySelector('.uitleg'), teller = box.querySelector('.info'), nieuw = box.querySelector('[data-casus="nieuw"]');
    let stapel = [], gehad = 0, score = 0;
    function volgende() {
      if (!stapel.length) stapel = hussel(SITUATIES);
      const sit = stapel.pop();
      verhaal.textContent = sit[0];
      uitleg.hidden = true; nieuw.hidden = true;
      k.innerHTML = hussel(sit[1].map((t, i) => [String(i), t])).map(([id, t]) => `<button type="button" data-id="${id}">${t}</button>`).join('');
      k.onclick = (e) => {
        const b = e.target.closest('button[data-id]');
        if (!b || b.disabled) return;
        k.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        const goed = b.dataset.id === '0';
        b.classList.add(goed ? 'goed' : 'fout');
        if (!goed) k.querySelector('button[data-id="0"]').classList.add('goed');
        gehad += 1; if (goed) score += 1;
        uitleg.innerHTML = `${goed ? 'Goed. ' : 'Niet de beste keuze. '}${sit[2]}`;
        uitleg.hidden = false; nieuw.hidden = false; nieuw.focus();
        teller.textContent = `${score} van ${gehad} goed`;
      };
    }
    nieuw.addEventListener('click', () => { volgende(); k.querySelector('button').focus(); });
    volgende();
  }

  const start = () => {
    document.querySelectorAll('[data-schepen="herken"]').forEach(herken);
    document.querySelectorAll('[data-schepen="watdoeje"]').forEach(watDoeJe);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
