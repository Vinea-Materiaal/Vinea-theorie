/* Surf · Materiaal 1. Doorsneden, boven- en zijaanzicht en drijfvermogen bij stilstand. */
(() => {
  'use strict';
  const lijn = '#1d2747', teal = '#00848e', licht = '#d6f1f3', paars = '#6c2888';
  const svg = (host, w, h, label, inhoud) => {
    host.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"
      font-family="Poppins, system-ui, sans-serif" font-weight="600" font-size="15"
      fill="${lijn}" stroke-linecap="round" stroke-linejoin="round">${inhoud}</svg>`;
  };
  const tekst = (x, y, t, kleur = lijn, anker = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anker}" fill="${kleur}">${t}</text>`;
  const wijs = (x, y, tx, ty, t, anker, kleur = lijn) =>
    `<path d="M${x} ${y} L${tx} ${ty}" stroke="#5b6785" stroke-width="1.3"/>
     <circle cx="${x}" cy="${y}" r="2.6" fill="#5b6785"/>` +
     tekst(tx, ty + (ty < y ? -5 : 15), t, kleur, anker);

  function tekeningen() {
    const vak = (naam) => document.querySelector(`[data-board="${naam}"]`);
    svg(vak('opbouw'), 380, 165, 'Doorsnede van een dek met twee lagen vezels en epoxy rondom hard schuim. Onder het dek ligt een dikke schuimkern.', `
      <defs>
        <pattern id="vezels" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="${teal}"/>
          <path d="M0 0 L8 8 M0 8 L8 0" stroke="${licht}" stroke-width="1.2"/>
        </pattern>
        <pattern id="kern" width="14" height="12" patternUnits="userSpaceOnUse">
          <rect width="14" height="12" fill="#f4f6fb"/>
          <circle cx="4" cy="3" r="1.4" fill="#b9c9dc"/><circle cx="11" cy="9" r="1.4" fill="#b9c9dc"/>
        </pattern>
      </defs>
      <g stroke="${lijn}" stroke-width="1.5">
        <path d="M10 19 L44 5 H200 L166 19 Z" fill="${licht}"/>
        <path d="M10 19 H166 V32 H10 Z M166 19 L200 5 V18 L166 32 Z" fill="url(#vezels)"/>
        <path d="M10 32 H166 V70 H10 Z" fill="#e9d9b4"/>
        <path d="M166 32 L200 18 V56 L166 70 Z" fill="#c9b27f"/>
        <path d="M10 70 H166 V83 H10 Z M166 70 L200 56 V69 L166 83 Z" fill="url(#vezels)"/>
        <path d="M10 83 H166 V150 H10 Z" fill="url(#kern)"/>
        <path d="M166 83 L200 69 V136 L166 150 Z" fill="#dbe4ed"/>
      </g>
      <path d="M201 13 H218 M201 37 H218 M201 63 H218 M201 106 H218" stroke="#5b6785" stroke-width="1.5"/>
      ${tekst(224, 18, 'Vezels + epoxy', teal, 'start')}
      ${tekst(224, 43, 'Hard schuim', lijn, 'start')}
      ${tekst(224, 69, 'Vezels + epoxy', teal, 'start')}
      ${tekst(224, 112, 'Schuimkern', lijn, 'start')}
    `);

    svg(vak('boven'), 400, 180, 'Lesboard van boven. De mastrail ligt vóór de zwaardkast, de voetbanden zitten bij de tail.', `
      <path d="M16 90 C16 55 95 39 184 39 Q310 39 372 60 Q387 66 387 90 Q387 114 372 120 Q310 141 184 141 C95 141 16 125 16 90 Z"
        stroke="${lijn}" stroke-width="2.4" fill="${licht}"/>
      <path d="M27 90 C27 65 104 48 184 48 Q278 48 346 65 V115 Q278 132 184 132 C104 132 27 115 27 90 Z" fill="white"/>
      <path d="M130 90 H175 M202 90 H259" stroke="${lijn}" stroke-width="10"/>
      <path d="M130 90 H175 M202 90 H259" stroke="#9aa6bb" stroke-width="4"/>
      <path d="M267 67 l25 -6 M267 113 l25 6 M321 76 V104" stroke="${teal}" stroke-width="12"/>
      <path d="M267 67 l25 -6 M267 113 l25 6 M321 76 V104" stroke="${licht}" stroke-width="5"/>
      ${wijs(19, 90, 29, 43, 'Nose')}
      ${wijs(158, 39, 139, 25, 'Rail')}
      ${wijs(282, 64, 265, 26, 'Voetbanden')}
      ${wijs(384, 90, 371, 43, 'Tail')}
      ${wijs(153, 90, 118, 150, 'Mastrail')}
      ${wijs(231, 90, 256, 150, 'Zwaardkast')}
    `);
    svg(vak('opzij'), 400, 180, 'Lesboard van opzij. De neus loopt omhoog. De rocker is de kromming van de hele onderkant.', `
      <path d="M14 78 H387" stroke="#9aa6bb" stroke-width="1.5" stroke-dasharray="5 6"/>
      <g stroke="${lijn}" stroke-width="2.2">
        <path d="M204 72 L228 72 L245 152 Q241 160 227 154 Z M342 70 L365 70 L379 139 Q370 139 360 121 Z" fill="#b9c9dc"/>
        <path d="M260 56 q14 -25 28 1 M311 57 q12 -21 24 1" stroke="${teal}" stroke-width="6" fill="none"/>
        <path d="M16 37 Q65 53 127 51 Q200 48 385 59 L385 70 Q280 78 165 78 Q69 78 16 45 Z" fill="${licht}"/>
      </g>
      <path d="M16 45 Q69 78 165 78 Q280 78 385 70" fill="none" stroke="${paars}" stroke-width="3"/>
      <path d="M31 54 V78 M26 54 H36 M26 78 H36" fill="none" stroke="${teal}" stroke-width="2"/>
      <path d="M340 72 L365 71" stroke="${lijn}" stroke-width="5"/>
      ${wijs(31, 65, 50, 25, 'Scoop', 'middle', teal)}
      ${wijs(132, 77, 114, 109, 'Rocker', 'middle', paars)}
      ${wijs(353, 69, 348, 28, 'Vinbox')}
      ${wijs(229, 134, 184, 145, 'Zwaard')}
      ${wijs(365, 118, 336, 140, 'Vin')}
    `);

    const tails = {
      square: 'L134 76 H26 L16 8',
      squash: 'L137 53 Q134 76 111 76 H49 Q26 76 23 53 L16 8',
      thumb: 'Q139 76 80 76 Q21 76 16 8',
      rounded: 'Q111 76 80 76 Q49 76 16 8',
      pin: 'Q128 54 80 76 Q32 54 16 8',
      swallow: 'L131 76 L80 47 L29 76 L16 8',
    };
    document.querySelectorAll('[data-tail]').forEach((el) => {
      svg(el, 160, 88, el.nextElementSibling.firstChild.textContent, `
        <path d="M144 8 ${tails[el.dataset.tail]}" fill="${licht}" stroke="${lijn}" stroke-width="2.5"/>
        <path d="M16 8 H144" stroke="#9aa6bb" stroke-width="1.5" stroke-dasharray="4 5"/>
        <path d="M80 9 V33" stroke="${teal}" stroke-width="6"/>
      `);
    });

    const bodems = {
      rond: 'Q80 80 11 36',
      vlak: 'H11',
      v: 'L80 57 L11 36',
      concaaf: 'Q80 6 11 36',
      dubbel: 'Q113 12 80 39 Q47 12 11 36',
      rails: 'H26 Q14 36 11 31',
    };
    document.querySelectorAll('[data-bodem]').forEach((el) => {
      const bodem = bodems[el.dataset.bodem], rand = el.dataset.bodem === 'rails';
      svg(el, 160, 67, el.nextElementSibling.firstChild.textContent, `
        <path d="M11 ${rand ? 31 : 36} Q1 9 80 9 Q149 9 149 25 L149 36 ${bodem} Z" fill="${licht}" stroke="${lijn}" stroke-width="2.2"/>
        <path d="M149 ${rand ? '28 V' : ''}36 ${bodem} ${rand ? 'Q9 28 11 24' : ''}" stroke="${teal}" fill="none" stroke-width="3"/>
      `);
    });
  }

  function boardlab(sec) {
    const stage = sec.querySelector('.stage'), oordeel = sec.querySelector('.anker-oordeel');
    const schuiven = sec.querySelectorAll('input');
    const waterlijn = 165;
    function board(x, naam, liters, gewicht) {
      // Vereenvoudigde rechthoekige doorsnede. Verticale afstanden zijn uitvergroot.
      const over = liters - gewicht;
      const dek = waterlijn - Math.max(-12, over * 0.4), bodem = dek + liters * 0.4;
      return `<g transform="translate(${x} 0)" font-size="19">
        ${tekst(0, 30, naam)}
        ${tekst(0, 56, liters + ' liter', teal)}
        <rect x="-98" y="${dek}" width="196" height="${bodem - dek}" rx="7" stroke="${lijn}" fill="white" stroke-width="2.4"/>
        <path d="M-65 ${dek} h122" stroke="${teal}" stroke-width="5"/>
        <path d="M-23 ${dek} v-8 h26 v8 M49 ${dek} q8 -17 16 0" stroke="${lijn}" stroke-width="3" fill="#b9c9dc"/>
        ${over > 0 ? `<path d="M109 ${dek} V${waterlijn} M104 ${dek} h10 M104 ${waterlijn} h10" stroke="${paars}" stroke-width="3"/>` : ''}
      </g>`;
    }
    function teken() {
      const [surfer, set, liters] = Array.from(schuiven, (v, i) => {
        const eenheid = i === 2 ? ' L' : ' kg';
        sec.querySelector(`output[for="${v.id}"]`).textContent = v.value + eenheid;
        v.setAttribute('aria-valuetext', v.value + eenheid);
        return v.valueAsNumber;
      });
      const gewicht = surfer + set, over = liters - gewicht;
      const uitkomst = over < 0 ? `${-over} L tekort` : `${over} L over`;
      svg(stage, 500, 280, `Bij ${gewicht} kg heeft jouw board ${uitkomst} en het lesboard ${200 - gewicht} L over.`, `
        <rect width="500" height="280" fill="#eef8fd"/>
        ${board(120, 'Jouw board', liters, gewicht)}
        ${board(370, 'Lesboard', 200, gewicht)}
        <rect y="${waterlijn}" width="500" height="115" fill="#8fcbe8" opacity=".42"/>
        <path d="M0 ${waterlijn} H500" stroke="#1554a8" stroke-width="1.8"/>
        <g font-size="19">
          ${tekst(120, 259, uitkomst, over > 0 ? paars : '#a02419')}
          ${tekst(370, 259, (200 - gewicht) + ' L over', paars)}
        </g>
      `);
      oordeel.className = 'anker-oordeel ' + (over <= 0 ? 'fout' : over < surfer ? 'matig' : 'goed');
      oordeel.textContent = `Samen ${gewicht} kg. ` + (over < 0
        ? `Je komt ${-over} liter tekort. Dit board kan je bij stilstand niet helemaal dragen.`
        : over === 0 ? 'Precies genoeg om te drijven. Het dek ligt op de waterlijn.'
        : over < surfer ? `Je hebt ${over} liter over. Voor een eerste les is de richtlijn ${surfer + gewicht} liter in totaal.`
        : `Je hebt ${over} liter over. Je haalt de richtlijn voor een eerste les. Kijk ook naar de breedte.`);
    }
    schuiven.forEach((v) => v.addEventListener('input', teken));
    teken();
  }

  tekeningen();
  boardlab(document.getElementById('boardlab'));
})();
