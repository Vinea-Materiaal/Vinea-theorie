/*
 * EHBO (algemene kennis): drill "Wat doe je?" met casuskaarten.
 * Per kaart twee vragen: wie bel je eerst (112, zeilcoach of zelf oplossen) en wat doe je.
 * De antwoorden volgen de Rode Kruis-site (11-12-2026) en het Vinea-protocol uit de presentatie.
 *   <div class="drill casus"> met .verhaal, .vraag1, .vraag2, .uitleg, knop [data-casus="nieuw"]
 */
(() => {
  'use strict';

  // [situatie, wie (112|coach|zelf), [goede handeling, fout, fout], uitleg]
  const KAARTEN = [
    ['Een cursist stapt bij het lanceren op een oesterbank. Er zit een diepe snee in zijn enkel, het bloedt flink maar niet spuitend.',
      'coach',
      ['Uit het water, stevig drukken met een schone doek of drukverband en de zeilcoach bellen.',
        'Eerst de wond goed uitspoelen in het meer en dan verder zeilen met een pleister.',
        'Laten bloeden zodat het vuil eruit komt, dan na de les naar de huisarts.'],
      'Een oestersnee is vaak diep en vuil. Bloeding stelpen met druk, de zeilcoach regelt vervoer; meestal moet de huisarts hem schoonmaken en hechten.'],
    ['Na het zwemmen klaagt een cursist over een prikkende, jeukende rode plek op haar onderarm. Ze is verder helder en ademt rustig.',
      'coach',
      ['Spoelen met zeewater, netelcellen wegschrapen met iets bots, resten met een pincet, niet wrijven.',
        'Spoelen onder de kraan en goed droogwrijven met een handdoek.',
        'Azijn erop en een strak verband om de arm.'],
      'Kraanwater en wrijven maken het erger: achtergebleven netelcellen schieten dan alsnog. Helpt zeewater niet genoeg, dan 15 tot 20 minuten in water zo heet als te verdragen (maximaal 45 °C).'],
    ['Een cursist is door een kwal geraakt. Na een paar minuten zit er zwelling en jeuk over zijn hele lichaam, hij voelt zich erg ziek en wordt benauwd.',
      '112',
      ['112 laten bellen, de cursist laten liggen, erbij blijven en een andere instructeur de zeilcoach laten bellen.',
        'Rustig verder spoelen met zeewater en afwachten of het vanzelf zakt.',
        'Hem met de boot naar de kant laten zeilen zodat hij daar kan uitrusten.'],
      'Klachten over het hele lichaam, ziek zijn en benauwdheid passen bij een ernstige allergische reactie. Dat is levensgevaar: eerst 112.'],
    ['Bij een gijp krijgt een cursist de giek tegen zijn hoofd. Hij is aanspreekbaar en weet wat er gebeurde, maar heeft hoofdpijn.',
      'coach',
      ['Stoppen, bij de cursist blijven, de zeilcoach bellen en blijven letten op hoofdpijn, misselijkheid, verwardheid en sufheid.',
        'Een coldpack erop en gewoon verder zeilen, hij is immers bij bewustzijn.',
        'Hem laten slapen in de kajuit, dan herstelt het hoofd het snelst.'],
      'Een klap tegen het hoofd meld je altijd bij de zeilcoach, ook als hij niet zo hard leek. De klachten van een hersenschudding kunnen later opkomen.'],
    ['Een cursist kreeg de drijver van een catamaran tegen zijn hoofd. Hij reageert traag, is verward en moet overgeven.',
      '112',
      ['112 laten bellen, hem niet laten bewegen, alleen op zijn zij draaien als hij braakt, en de zeilcoach laten waarschuwen.',
        'Hem rechtop laten zitten en water laten drinken tegen de misselijkheid.',
        'Eerst de zeilcoach bellen en samen afwachten of het beter wordt.'],
      'Verwardheid en traag reageren na een klap zijn een bewustzijnsstoornis. Dat is een reden voor 112.'],
    ['Een cursist heeft na omslaan lang in het water gelegen. Op de kant rilt hij hevig en klappertandt, maar hij praat helder.',
      'coach',
      ['Naar een warme, beschutte plek, natte kleding uit, afdrogen, droge kleding en een deken, isoleren van de koude grond.',
        'Meteen onder een hete douche zetten.',
        'Rondjes laten rennen om warm te worden en daarna weer het water op.'],
      'Rillen betekent dat zijn lichaam zelf nog warmte maakt. Jij zorgt dat hij geen warmte meer verliest. Blijf erbij en let op sufheid.'],
    ['Een cursist komt na een koude ochtend op het water aan de kant. Hij rilt niet meer, maar is nog ijskoud, reageert traag en is suf.',
      '112',
      ['112 laten bellen, hem voorzichtig naar een warmere plek brengen, natte kleding uit, inpakken in een deken, niets te eten of te drinken geven.',
        'Fijn, hij rilt niet meer, dus hij is opgewarmd. Een warme drank erbij en klaar.',
        'Een warme douche, dan is hij het snelst weer warm.'],
      'Stopt het rillen terwijl iemand nog koud en suf is, dan wordt de onderkoeling erger, niet beter. Bij sufheid bel je 112 en geef je niets te eten of te drinken.'],
    ['Op een warme, windstille dag wordt een cursist in de boot verward en wankel. Zijn huid is rood en droog.',
      '112',
      ['112 laten bellen, schaduw, laten liggen, overtollige kleding uit en intensief koelen met natte doeken die je elke 2 minuten vervangt.',
        'Een pet op en verder zeilen, en vanavond extra drinken.',
        'Hem in de zon laten liggen met een handdoek over zijn hoofd tot hij zich beter voelt.'],
      'Verward en wankel met een rode, droge huid past bij een hitteberoerte (zonnesteek). Koelen en 112 bellen doe je tegelijk: de één belt, de ander koelt.'],
    ['Na omslaan reageert een cursist niet meer op aanspreken en schudden, en ademt niet normaal.',
      '112',
      ['Direct 112 bellen (luidspreker aan), starten met reanimatie en een AED laten halen. Een andere instructeur belt de zeilcoach.',
        'Eerst de zeilcoach bellen, die weet wat er moet gebeuren.',
        'Hem op zijn zij leggen en wachten tot hij bijkomt.'],
      'Bij levensgevaar bel je eerst 112. De meldkamer laat je niet ophangen, dus een andere instructeur waarschuwt de zeilcoach. Reanimeren oefen je in de kampstaf-EHBO.'],
    ['Een cursist heeft bij het optuigen een klein schaafwondje aan zijn vinger. Het bloedt nauwelijks.',
      'zelf',
      ['Schoonspoelen met schoon water en een pleister erop.',
        'De zeilcoach laten komen met de rib.',
        'Een drukverband om de hele hand.'],
      'Alleen een pleister nodig? Dan los je het zelf op. Alles wat meer is dan een pleister meld je bij de zeilcoach.'],
  ];

  const WIE = { '112': '112', coach: 'Zeilcoach', zelf: 'Zelf, een pleister is genoeg' };

  function hussel(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }

  function casus(box) {
    const verhaal = box.querySelector('.verhaal');
    const v1 = box.querySelector('.vraag1');
    const v2 = box.querySelector('.vraag2');
    const uitleg = box.querySelector('.uitleg');
    const teller = box.querySelector('.info');
    const nieuw = box.querySelector('[data-casus="nieuw"]');
    let stapel = [], kaart, goedWie, goedDoe, gehad = 0, score = 0;

    function knoppen(el, items, opKlik) {
      el.querySelector('.keuzes').innerHTML = items.map(([id, t]) => `<button type="button" data-id="${id}">${t}</button>`).join('');
      el.querySelector('.keuzes').onclick = (e) => {
        const b = e.target.closest('button[data-id]');
        if (!b || b.disabled) return;
        el.querySelectorAll('.keuzes button').forEach((x) => { x.disabled = true; });
        opKlik(b);
      };
    }

    function volgende() {
      if (!stapel.length) stapel = hussel(KAARTEN);
      kaart = stapel.pop();
      verhaal.textContent = kaart[0];
      v2.hidden = true; uitleg.hidden = true; nieuw.hidden = true;
      knoppen(v1, Object.entries(WIE), (b) => {
        goedWie = b.dataset.id === kaart[1];
        b.classList.add(goedWie ? 'goed' : 'fout');
        if (!goedWie) v1.querySelector(`button[data-id="${kaart[1]}"]`).classList.add('goed');
        const opties = hussel(kaart[2].map((t, i) => [String(i), t]));
        knoppen(v2, opties, (c) => {
          goedDoe = c.dataset.id === '0';
          c.classList.add(goedDoe ? 'goed' : 'fout');
          if (!goedDoe) v2.querySelector('button[data-id="0"]').classList.add('goed');
          gehad += 1; if (goedWie && goedDoe) score += 1;
          const kop = goedWie && goedDoe ? 'Allebei goed.' : (goedWie ? 'Goede keuze wie je belt, de handeling niet.' : (goedDoe ? `Goede handeling. Wie eerst: ${WIE[kaart[1]].toLowerCase()}.` : 'Nog niet goed.'));
          uitleg.innerHTML = `<b>${kop}</b> ${kaart[3]}`;
          uitleg.hidden = false; nieuw.hidden = false;
          teller.textContent = `${score} van ${gehad} kaarten helemaal goed`;
        });
        v2.hidden = false;
      });
    }
    nieuw.addEventListener('click', volgende);
    volgende();
  }

  const init = () => document.querySelectorAll('.drill.casus').forEach(casus);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.EHBO = { KAARTEN };
})();
