/* Interactieve praktijkvoorbeelden bij Materiaal. De drie boten delen de rekenregels. */
(() => {
  'use strict';
  const sectie = window.SECTIE.key;
  const valk = sectie === 'kielboot', cat = sectie === 'catamaran';
  const naam = valk ? 'Polyvalk' : cat ? 'Topaz 16' : 'Laser Vago';
  const nl = n => n.toLocaleString('nl-NL', { maximumFractionDigits: 1 });
  const inkt = '#1d2747', paars = '#6c2888', zee = '#006c76';
  const lijn = (d, kleur = inkt, dik = 2, extra = '') =>
    `<path d="${d}" stroke="${kleur}" stroke-width="${dik}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const tekst = (x, y, t, kleur = inkt, maat = 16) =>
    `<text x="${x}" y="${y}" text-anchor="middle" fill="${kleur}" font-size="${maat}" font-weight="700">${t}</text>`;
  function beeld(host, h, alt, tekening) {
    host.innerHTML = `<svg role="img" aria-label="${alt}" viewBox="0 0 360 ${h}">
      <rect width="360" height="${h}" rx="14" fill="#eef7fa"/>${tekening}</svg>`;
  }
  function knop(parent, label, fn) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.addEventListener('click', fn); parent.append(b);
    return b;
  }
  function proef(el) {
    const host = el.querySelector('.beeld'), paneel = el.querySelector('.bediening');
    const info = document.createElement('div');
    info.className = 'uitslag'; info.setAttribute('aria-live', 'polite');
    function kies(titel, opties, fn) {
      const groep = document.createElement('div');
      groep.className = 'seg'; groep.setAttribute('role', 'group'); groep.setAttribute('aria-label', titel);
      paneel.append(groep);
      opties.forEach((optie, i) => {
        const b = knop(groep, optie, () => {
          [...groep.children].forEach(k => k.setAttribute('aria-pressed', String(k === b)));
          fn(i);
        });
        b.setAttribute('aria-pressed', String(i === 0));
      });
    }
    function schuif(titel, min, max, stap, waarde, unit, fn) {
      const lab = document.createElement('label');
      lab.innerHTML = `<span>${titel} <output></output></span><input aria-label="${titel}" type="range" min="${min}" max="${max}" step="${stap}" value="${waarde}">`;
      const veld = lab.querySelector('input');
      function toon() {
        const tekst = nl(+veld.value) + ' ' + unit;
        lab.querySelector('output').textContent = tekst;
        veld.setAttribute('aria-valuetext', tekst);
        fn(+veld.value);
      }
      veld.addEventListener('input', toon); paneel.append(lab); toon();
    }

    if (el.dataset.proef === 'last') {
      // Schematische doorsnede. Alleen de extra verplaatsing is kwantitatief.
      const huid = cat
        ? 'M34 79 Q36 155 63 158 Q90 155 92 79 Z M268 79 Q270 155 297 158 Q324 155 326 79 Z'
        : valk ? 'M36 76 L60 126 L165 148 L170 191 H190 L195 148 L300 126 L324 76 H301 L291 88 H69 L59 76 Z'
        : 'M33 76 L58 113 Q84 143 171 144 H189 Q276 143 302 113 L327 76 H299 L290 88 H70 L61 76 Z';
      schuif('Extra gewicht', 0, 100, 5, 0, 'kg', kg => {
        const zak = kg * .20;
        const uitleg = cat ? 'Bij gelijke verdeling komt dat neer op ' + nl(kg / 2) + ' liter per drijver.' :
          'De afstand van de waterlijn tot de rand van de boot wordt kleiner. Die afstand heet het vrijboord.';
        beeld(host, 256, naam + ' verdringt ' + kg + ' liter extra water.', `
          ${tekst(180, 30, naam)}
          <g transform="translate(0 ${zak})">
            ${cat ? lijn('M60 75 H300', inkt, 8) + lijn('M90 73 H270', '#788da3', 4) : ''}
            ${!cat && !valk ? '<path d="M171 134 V187 Q180 193 189 187 V134" fill="#a5b6d2" stroke="#1d2747" stroke-width="2"/>' : ''}
            <path d="${huid}" fill="#fff" stroke="${inkt}" stroke-width="2.6" stroke-linejoin="round"/>
            ${kg ? lijn('M21 112 H339', paars, 2.5, 'stroke-dasharray="6 5"') : ''}
          </g>
          <path d="M0 112 H360 V242 Q360 256 346 256 H14 Q0 256 0 242Z" fill="#32b7ca" opacity=".23"/>
          ${lijn('M0 112 H360', zee, 2.5)}
          ${tekst(180, 240, '+ ' + kg + ' liter', zee, 18)}`);
        info.innerHTML = kg ? `<b>${kg} kg extra → ${kg} liter extra</b>${uitleg}` :
          '<b>De boot drijft vrij.</b>Schuif naar 60 kg. Waar komt het water nu tegen de romp?';
      });
    }
    if (el.dataset.proef === "reef") {
      const tonen = gereefd => {
        const oog = valk ? 258 : cat ? 246 : 232;
        const oogje = x => `<circle cx="${x}" cy="228" r="7" stroke="${inkt}" stroke-width="2.5" fill="#fbca59"/>`;
        const deel = valk ? 'L190 28 L64 113' : cat ? 'L165 45 Q135 25 64 28' : 'L64 28';
        const dy = gereefd ? 56 : 0;
        beeld(host, 330, naam + (gereefd ? ' gereefd. De gele ogen liggen vlak bij de giek.' : ' met vol zeil. De gele ogen liggen boven de giek.'), `
          ${lijn('M53 19 V311', inkt, 9)}${lijn('M53 19 V311', '#a8bac9', 4)}
          ${lijn('M53 295 H326', inkt, 10)}${lijn('M53 295 H326', '#a8bac9', 5)}
          <g transform="translate(0 ${dy})">
            <path d="M64 228 H${oog} ${deel} Z" fill="white" stroke="${inkt}" stroke-width="2.4"/>
            ${valk ? lijn('M61 111 L190 24', '#956036', 7) : ''}
            ${[.25,.5,.75].map(t => {
              const x = valk ? 190 + (oog - 190) * t : cat ? 165 + (oog - 165) * t : 64 + (oog - 64) * t;
              const y = (valk || cat ? (valk ? 28 : 45) : 28) * (1 - t) + 228 * t;
              return lijn('M' + (x-42) + ' ' + (y-7) + ' L' + x + ' ' + y, '#a3b8c5', 2);
            }).join('')}
            ${gereefd ? '' : `<path d="M64 228 H${oog} L278 284 H64Z" fill="#e5d6ef" stroke="${inkt}" stroke-width="2.4"/>`}
            ${lijn('M64 228 H' + oog, paars, 3, 'stroke-dasharray="6 4"')}
            ${oogje(64)}${oogje(oog)}
          </g>
          ${gereefd ? [72,113,154,195].map(x => lijn('M'+x+' 302 q20 10 41 0',paars,5)).join('') : ''}
          ${tekst(259, 24, gereefd ? 'Gereefd' : 'Vol zeil', paars)}
          ${tekst(165, 322, gereefd ? 'Nieuwe hoeken' : 'Reefogen', inkt, 15)}`);
        info.innerHTML = gereefd ? '<b>Beide ogen bij de giek</b>Links zit de nieuwe halshoek, rechts de nieuwe schoothoek. Het paarse doek onder de reefband doet niet meer mee.' :
          '<b>' + naam + '</b>Zoek de gele ogen. Kijk naar de hoogte van het zeil en de lengte van het onderlijk. Vergelijk met één rif.';
      };
      kies('Zeiloppervlak', ['Vol zeil', 'Eén rif'], tonen); tonen(0);
    }
    if (el.dataset.proef === 'rek') {
      schuif('Belaste lengte', 1, 10, 1, 5, 'm', m => {
        const staaf = (pct, y, kleur) => {
          const cm = m * pct, eind = 32 + 4.8 * cm;
          return tekst(66, y - 22, pct + '% rek', kleur) +
            lijn('M32 ' + y + ' H' + eind, kleur, 13) +
            lijn('M32 ' + y + ' H' + eind, '#ffffff', 1.8, 'stroke-dasharray="2 6"') +
            tekst(Math.min(306, Math.max(175, eind)), y - 22, cm + ' cm', kleur);
        };
        beeld(host, 212, 'Extra lengte bij twee procent is ' + m*2 + ' cm, bij zes procent ' + m*6 + ' cm.',
          tekst(180, 26, 'Extra lengte onder spanning') +
          [0,10,20,30,40,50,60].map(n => lijn('M' + (32+4.8*n) + ' 67 v106', '#b6d2d7', 1.3) + tekst(32+4.8*n, 194, n, inkt, 14)).join('') +
          staaf(2, 84, paars) + staaf(6, 148, zee));
        info.innerHTML = '<b>' + (m * 4) + ' cm verschil</b>Bij ' + m + ' meter geeft de eerste lijn ' + (m * 2) + ' cm mee en de tweede ' + (m * 6) + ' cm. Welke wil je als schoot?';
      });
    }
    if (el.dataset.proef === 'slijtage') {
      const tonen = i => {
        const namen = ['Intacte mantel', 'Open mantel', 'Glanzende plek'];
        const vraag = ['Het vlechtwerk is gelijkmatig. Controleer ook de rest van de lijn en vraag wat ermee is gebeurd.',
          'De lichte kern komt door de kapotte mantel. Leg de lijn apart en meld waar hij beschadigd is. Tape herstelt de sterkte niet.',
          'De vezels lijken aan elkaar gesmolten. Een harde, glanzende plek kan wijzen op wrijvingswarmte. Gebruik de lijn niet tot ze is beoordeeld.'];
        const draad = (x, y, kant) => lijn('M'+x+' '+y+' l26 '+kant, '#954516', 13) +
          lijn('M'+x+' '+y+' l26 '+kant, '#f7a444', 10) +
          lijn('M'+x+' '+y+' l26 '+kant, '#ffd695', 2);
        const vlecht = x => draad(x, 68, 23) + draad(x, 114, -23);
        const breuk = i === 1;
        beeld(host, 180, namen[i] + '. ' + vraag[i], `
          <defs><clipPath id="omtrek"><rect x="14" y="67" width="332" height="48" rx="6"/></clipPath></defs>
          ${tekst(180, 34, namen[i])}
          <g clip-path="url(#omtrek)">
            ${lijn('M5 91 H355', '#8197a3', 28)}
            ${[82,88,94,100].map(y => lijn('M5 '+y+' H355','#f9fcff',4)).join('')}
            ${Array.from({ length: 22 }, (_, j) => j * 17 - 16).map(x => breuk && x >= 127 && x < 207 ? '' : vlecht(x)).join('')}
            ${i === 2 ? '<path d="M124 65 Q180 71 228 64 L245 115 Q181 110 128 117Z" fill="#984817" opacity=".86"/>' +
              lijn('M142 78 Q180 76 212 79','#ffe4bd',6) + lijn('M154 86 H226','#ffd8ad',2) : ''}
          </g>
          ${breuk ? ['M129 73 Q150 40 170 62','M138 89 Q162 93 161 124','M210 78 Q200 55 189 48','M210 108 Q205 139 180 126','M128 110 Q118 137 149 139'].map(d => lijn(d,'#ae4f0e',4)).join('') : ''}
          ${tekst(180, 164, ['Gelijkmatig vlechtwerk','Kern zichtbaar','Plaatselijk hard en glad'][i], zee, 15)}`);
        info.innerHTML = '<b>Wat doe je?</b>' + vraag[i];
      };
      kies('Toestand van de schoot', ['Intact', 'Rafels', 'Glans'], tonen); tonen(0);
    }
    paneel.append(info);
  }

  // De uitleg hoort bij de gekozen afleider. Bij een fout blijft de vraag open.
  const vragen = {
    lijnen: [
      ['Je wilt dat de fok bij een vlaag zo goed mogelijk in dezelfde stand blijft. Wat kies je?',
        ['Een soepele schoot met weinig rek', 'Een gevlochten mantel geeft grip en de beperkte rek houdt de trim beter vast.'],
        ['Een sterk verende lijn', 'Bij veel rek verandert de schootlengte onder belasting. Kijk nog eens naar het verschil in centimeters.']],
      ['De boot ligt nu langs een steiger met veel golfslag. Welke eigenschap helpt tegen rukken?',
        ['Rek in de landvast', 'Een geschikte landvast met rek vangt de schokken geleidelijk op. Gebruik daarnaast stootwillen.'],
        ['Zo weinig mogelijk rek', 'Een heel stijve lijn geeft de ruk direct door aan het beslag. Welke lijn kan meegeven?']],
      ['Je zoekt een sleeplijn voor de rescueboot. Beide lijnen hebben de juiste sterkte en lengte. Wat kies je?',
        ['Een goed zichtbare drijvende lijn', 'Je ziet beter waar de lijn loopt. Houd ook een drijvende lijn altijd uit de buurt van de schroef.'],
        ['Een zinkende lijn om de schroef vrij te houden', 'Een zinkende lijn kan onder de boot terechtkomen. Hoe houd je zicht op de lijn?']],
    ],
    onderhoud: [
      ['Een blok loopt zwaar. Je ziet zand tussen de schijf en de wang. Wat doe je eerst?',
        ['Onbelast spoelen en de schijf controleren', 'Zo verwijder je de korrels. Blijft de schijf vastlopen, meld het en gebruik het blok niet.'],
        ['Vet toevoegen zonder te spoelen', 'Zand blijft in het vet hangen en schuurt door. Hoe haal je de korrels weg?']],
      ['Vlak naast de pershuls van het want steekt een gebroken draadje uit. Wat zeg je?',
        ['Laat de boot liggen en meld de schade', 'Een gebroken streng kan op verdere schade wijzen. Laat het want beoordelen.'],
        ['Plak de scherpe punt af en tuig op', 'Tape kan een scherp puntje afdekken, maar herstelt de sterkte van het want niet.']],
      cat ? ['Eén roerblad reageert niet als je de helmstok beweegt. Wat nu?',
        ['Blijf op de kant en meld de stuurverbinding', 'Controleer beide roeren en hun verbinding vóór de volgende les met de verantwoordelijke.'],
        ['Gebruik het andere roer', 'Je weet niet wat loszit. De besturing kan onverwacht verder uitvallen.']] :
      valk ? ['Bij de steiger is de gelcoat beschadigd. Je ziet glasvezels. Wat vertel je de volgende instructeur?',
        ['Meld de plek en laat de romp beoordelen', 'De beschermlaag is doorbroken. Wacht met varen tot de schade is beoordeeld.'],
        ['Het is alleen een kras in de kleurlaag', 'De vezels liggen bloot. Welke laag hoort ze tegen water te beschermen?']] :
      ['Het luik op het voordek staat iets scheef maar voelt vast. Kan de boot het water in?',
        ['Controleer de passing en afdichting op de kant', 'Een scheef deksel kan lekken. Controleer ook de andere luiken en de lensdop.'],
        ['Het zit vast, dus het sluit af', 'Een deksel kan scheef op de draad klemmen. Controleer of de rand overal aansluit.']],
    ],
  };
  function oefen(el) {
    const reeks = vragen[el.dataset.keus];
    const titel = document.createElement('h3'), keuzes = document.createElement('div'), uitleg = document.createElement('p');
    titel.tabIndex = -1; keuzes.className = 'od-keuzes'; uitleg.className = 'od-terug';
    uitleg.setAttribute('aria-live', 'polite'); el.append(titel, keuzes, uitleg);
    let nr = 0;
    const volgende = knop(el, '', () => { nr = (nr + 1) % reeks.length; toon(); titel.focus(); });
    volgende.className = 'btn';
    function toon() {
      const [vraag, goed, fout] = reeks[nr];
      titel.textContent = (nr + 1) + ' van ' + reeks.length + ' · ' + vraag;
      keuzes.replaceChildren(); uitleg.textContent = ''; volgende.hidden = true;
      volgende.textContent = nr === reeks.length - 1 ? 'Opnieuw' : 'Volgende situatie';
      const opties = Math.random() < .5 ? [goed, fout] : [fout, goed];
      for (const optie of opties) {
        const b = knop(keuzes, optie[0], () => {
          if (!volgende.hidden) return;
          const ok = optie === goed;
          b.className = ok ? 'goed' : 'fout';
          uitleg.innerHTML = '<b>' + (ok ? 'Goed. ' : 'Probeer het nog eens. ') + '</b>' + optie[1];
          uitleg.className = 'od-terug ' + b.className;
          if (ok) {
            volgende.hidden = false;
            [...keuzes.children].forEach(k => k.setAttribute('aria-disabled', 'true'));
          }
        });
      }
    }
    toon();
  }

  function init() {
    document.querySelectorAll('.bootproef').forEach(proef);
    document.querySelectorAll('[data-keus]').forEach(oefen);
    document.querySelectorAll('table.mat').forEach(t => {
      const koppen = [...t.tHead.rows[0].cells].map(th => th.textContent);
      for (const rij of t.tBodies[0].rows) {
        [...rij.cells].slice(1).forEach((cel, i) => { cel.dataset.kop = koppen[i + 1]; });
      }
      t.classList.add('compact');
    });
    document.querySelectorAll('#onderdelen .stage, .figuur .tk[data-mat]').forEach(stage => {
      const boot = stage.classList.contains('stage');
      const svg = stage.querySelector('svg');
      if (!svg) return;
      const breedte = boot ? 780 : svg.viewBox.baseVal.width;
      const label = boot ? 'Vergroot de boot' : 'Vergroot de tekening';
      stage.style.setProperty('--tekenbreedte', breedte + 'px');
      const b = knop(stage.parentElement, label, () => {
        const groot = stage.classList.toggle('vergroot');
        b.setAttribute('aria-pressed', String(groot));
        b.textContent = groot ? (boot ? 'Toon de hele boot' : 'Toon de hele tekening') : label;
        stage.tabIndex = groot ? 0 : -1;
      });
      b.className = 'btn secondary vergroot-knop'; b.setAttribute('aria-pressed', 'false');
      if (boot) stage.parentElement.before(b);
      else {
        stage.before(b);
        const meet = () => { b.hidden = stage.clientWidth >= breedte && !stage.classList.contains('vergroot'); };
        new ResizeObserver(meet).observe(stage);
        meet();
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
