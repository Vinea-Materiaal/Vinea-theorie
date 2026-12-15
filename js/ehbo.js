/*
 * EHBO (algemene kennis): drill "Wat doe je?" met casuskaarten.
 * Een kaart is een rij momenten. Bij elk moment twee vragen: wie bel je eerst (112, zeilcoach of zelf)
 * en wat doe je. Kaarten met meer momenten laten zien hoe de toestand van een cursist verandert.
 * De antwoorden volgen de Rode Kruis-site (gecontroleerd 15-12-2026) en het Vinea-protocol.
 *   <div class="drill casus"> met .info, .moment, .verhaal, .vraag1, .vraag2, .uitleg,
 *   knoppen [data-casus="verder"] en [data-casus="nieuw"]
 */
(() => {
  'use strict';

  // Moment: [situatie, wie (112|coach|zelf), [goede handeling, fout, fout], uitleg]
  const KAARTEN = [
    [['Een cursist stapt bij het lanceren op een oesterbank. Er zit een diepe snee in zijn enkel. Het bloedt flink, maar niet spuitend.',
      'coach',
      ['Uit het water, stevig drukken met een schone doek of drukverband en de zeilcoach bellen.',
        'De wond uitspoelen in het water en verder zeilen met een pleister.',
        'Laten bloeden zodat het vuil eruit komt, en na de les naar de huisarts.'],
      'Een oestersnee is vaak diep en vuil. Stelp het bloeden met druk. De zeilcoach regelt vervoer; meestal maakt de huisarts de wond schoon en hecht hem.']],
    [['Na het zwemmen klaagt een cursist over een prikkende, jeukende rode plek op haar onderarm. Ze is verder helder en ademt rustig.',
      'coach',
      ['Spoelen met zeewater, netelcellen wegschrapen met iets bots, resten met een pincet, niet wrijven.',
        'Spoelen onder de kraan en goed droogwrijven met een handdoek.',
        'Azijn erop en een strak verband om de arm.'],
      'Kraanwater en wrijven maken het erger: netelcellen die nog op de huid zitten schieten dan alsnog. Helpt zeewater niet genoeg, dan 15 tot 20 minuten in water zo heet als te verdragen (maximaal 45 °C).'],
     ['Een paar minuten later zit er zwelling en jeuk over haar hele lichaam. Ze voelt zich erg ziek en wordt benauwd.',
      '112',
      ['112 laten bellen, haar laten liggen, erbij blijven en een andere instructeur de zeilcoach laten bellen.',
        'Rustig verder spoelen met zeewater en afwachten of het vanzelf zakt.',
        'Haar zelf met de boot naar de kant laten zeilen zodat ze daar kan uitrusten.'],
      'Klachten over het hele lichaam, erg ziek zijn en benauwdheid passen bij een ernstige allergische reactie. Dat is levensgevaar: eerst 112.']],
    [['Bij een gijp krijgt een cursist de giek tegen zijn hoofd. Hij is aanspreekbaar en weet wat er gebeurde, maar heeft hoofdpijn.',
      'coach',
      ['Stoppen, bij de cursist blijven, de zeilcoach bellen en blijven letten op hoofdpijn, misselijkheid, verwardheid en sufheid.',
        'Een coldpack erop en gewoon verder zeilen, hij is immers bij bewustzijn.',
        'Hem laten slapen in de kajuit, dan herstelt het hoofd het snelst.'],
      'Een klap tegen het hoofd meld je altijd bij de zeilcoach, ook als hij niet zo hard leek. De klachten van een hersenschudding kunnen later opkomen.'],
     ['Na de lunch hoor je dat hij heeft overgegeven. Hij reageert traag en weet niet meer goed welke dag het is.',
      '112',
      ['112 laten bellen, hem laten liggen en niet laten bewegen, op zijn zij draaien als hij braakt, en de zeilcoach laten waarschuwen.',
        'Hem water laten drinken tegen de misselijkheid en vroeg naar bed sturen.',
        'Eerst de zeilcoach bellen en samen afwachten of het morgen beter is.'],
      'Verwardheid en traag reageren na een klap zijn een bewustzijnsstoornis, ook als ze pas uren later komen. Dat is een reden voor 112.']],
    [['Een cursist heeft na omslaan lang in het water gelegen. Op de kant rilt hij hevig en klappertandt, maar hij praat helder.',
      'coach',
      ['Naar een beschutte plek, natte kleding uit, afdrogen, droge kleding en een deken, ook tegen de koude grond.',
        'Meteen onder een hete douche zetten.',
        'Rondjes laten rennen om warm te worden en daarna weer het water op.'],
      'Rillen betekent dat zijn lichaam zelf nog warmte maakt. Jij zorgt dat hij geen warmte meer verliest. Blijf erbij en let op sufheid.'],
     ['Een kwartier later rilt hij bijna niet meer. Hij is nog ijskoud, zijn lippen zijn blauw en hij geeft trage antwoorden.',
      '112',
      ['112 laten bellen, hem voorzichtig laten liggen, natte kleding uit, inpakken in een deken en niets te eten of te drinken geven.',
        'Fijn, hij rilt niet meer, dus hij is opgewarmd. Een warme drank erbij en klaar.',
        'Een warme douche, dan is hij het snelst weer warm.'],
      'Stopt het rillen terwijl hij nog koud en suf is, dan wordt de onderkoeling erger, niet beter. Bij sufheid bel je 112 en geef je niets te eten of te drinken.']],
    [['Op een warme, windstille dag zegt een cursist dat hij hoofdpijn heeft. Hij zweet veel, voelt zich slap, maar praat helder.',
      'coach',
      ['Naar de schaduw, laten liggen, overtollige kleding uit, laten drinken (niet ijskoud) en koelen met natte doeken.',
        'Een pet op en verder zeilen, en vanavond extra drinken.',
        'Een flesje ijskoude sportdrank in één keer laten opdrinken en weer het water op.'],
      'Dit past bij een zonnesteek (hitte-uitputting). Bij hoofdpijn of misselijkheid begin je meteen met koelen. Niet beter na 20 minuten? Dan via de zeilcoach naar de huisarts.'],
     ['Tien minuten later, in de schaduw, praat hij ineens verward. Als hij wil opstaan, wankelt hij.',
      '112',
      ['112 laten bellen, laten liggen, de deken boven hem houden zonder hem aan te raken en zeer intensief koelen met natte doeken die je elke 2 minuten vervangt.',
        'Hij ligt al in de schaduw, dus het komt vanzelf goed. Even laten slapen.',
        'Hem rechtop zetten en een warme douche laten nemen om bij te komen.'],
      'Suf, verward of wankel: de zonnesteek is een hitteberoerte geworden. De één belt 112, de ander koelt en blijft koelen tot de hulp het overneemt.']],
    [['Een cursist kreeg de drijver van een catamaran tegen zijn hoofd. Hij reageert traag, is verward en moet overgeven.',
      '112',
      ['112 laten bellen, hem niet laten bewegen, alleen op zijn zij draaien als hij braakt, en de zeilcoach laten waarschuwen.',
        'Hem rechtop laten zitten en water laten drinken tegen de misselijkheid.',
        'Eerst de zeilcoach bellen en samen afwachten of het beter wordt.'],
      'Verwardheid en traag reageren na een klap zijn een bewustzijnsstoornis. Dat is een reden voor 112.']],
    [['Na omslaan reageert een cursist niet meer op aanspreken en schudden, en ademt niet normaal.',
      '112',
      ['Direct 112 bellen met de luidspreker aan en de aanwijzingen van de meldkamer volgen. Een andere instructeur belt de zeilcoach.',
        'Eerst de zeilcoach bellen, die weet wat er moet gebeuren.',
        'Hem op zijn zij leggen en wachten tot hij bijkomt.'],
      'Bij levensgevaar bel je eerst 112. De meldkamer vertelt je wat je moet doen en laat je niet ophangen, dus een andere instructeur waarschuwt de zeilcoach.']],
    [['Bij de lunch op de kant wordt een cursist in zijn hand gestoken door een wesp. Er komt een dikke, rode plek. Verder voelt hij zich goed.',
      'coach',
      ['De plek koelen, bij hem blijven en letten op klachten op andere plekken. De zeilcoach laten weten wat er is gebeurd.',
        'Niets aan doen en meteen weer het water op.',
        'Zijn noodpen pakken en hem die voor de zekerheid geven.'],
      'Een plaatselijke zwelling is een gewone reactie. Blijf wel even bij hem: een ernstige reactie kan in minuten ontstaan.'],
     ['Vijf minuten later krijgt hij vlekken over zijn hele lijf, dikke lippen en hij zegt dat zijn keel dik voelt. Hij ademt piepend.',
      '112',
      ['112 laten bellen en hem helpen met zijn eigen noodpen als hij aangeeft die nodig te hebben. Bij hem blijven.',
        'Even afwachten, het trekt vast wel weg.',
        'In zijn tas zoeken naar medicijnen en hem een pen van een andere cursist geven.'],
      'Zwelling in de hals, dikke lippen en piepend ademen na een steek zijn tekens van een ernstige allergische reactie. Dat is levensgevaar: 112. Gebruik alleen zijn eigen pen, en alleen als hij dat aangeeft.']],
    [['Een cursist verslikt zich in een snoepje in de boot. Hij hoest hard en rood aangelopen, maar kan nog praten.',
      'zelf',
      ['Hem aanmoedigen om door te hoesten en bij hem blijven tot hij weer normaal ademt.',
        'Meteen vijf keer hard tussen zijn schouderbladen slaan.',
        'Met je vinger in zijn mond voelen of je het snoepje kunt pakken.'],
      'Zolang hij krachtig hoest en kan praten, doet zijn lichaam het zelf het best. Blind met je vinger in de mond vegen kan het voorwerp juist dieper duwen.'],
     ['Ineens hoest hij niet meer. Hij grijpt naar zijn keel, kan niets zeggen en zijn lippen worden blauw.',
      '112',
      ['Een collega 112 laten bellen, en zelf 5 rugslagen en 5 buikstoten geven en die afwisselen.',
        'Afwachten, hij gaat vast zo weer hoesten.',
        'Hem water laten drinken om het snoepje weg te spoelen.'],
      'Niet kunnen hoesten, praten of ademen is een ernstige verslikking. De één belt 112, jij wisselt 5 rugslagen en 5 buikstoten af. Daarna gaat hij altijd naar de huisarts.']],
    [['Bij een gijp schiet de grootschoot door de handen van een cursist. Zijn handpalm is rood en er komen blaren op.',
      'coach',
      ['10 tot 20 minuten koelen met lauw, zacht stromend water, de blaren heel laten, afdekken en de zeilcoach bellen.',
        'De blaren doorprikken zodat het vocht eruit kan, en verder zeilen.',
        'IJs er direct op leggen en een strak verband om de hand.'],
      'Een wrijvingsbrandwond met blaren is meer dan een pleister. Koel met lauw water, laat de blaren heel en meld het bij de zeilcoach.']],
    [['Een cursist krijgt de giek tegen zijn neus. Zijn neus bloedt flink. Hij praat helder.',
      'coach',
      ['Laten vooroverbuigen, de neus 10 minuten laten dichtknijpen en de zeilcoach bellen omdat het door een klap komt.',
        'Zijn hoofd achterover laten houden tot het bloeden stopt.',
        'Hem hard laten snuiten om het bloed eruit te krijgen.'],
      'Voorover, zodat hij geen bloed inslikt. Na een klap laat je hem niet snuiten en bel je de zeilcoach: de neus kan gebroken zijn, en let ook op tekens van een hersenschudding.']],
    [['Een cursist heeft bij het optuigen een klein schaafwondje aan zijn vinger. Het bloedt nauwelijks.',
      'zelf',
      ['Schoonspoelen met schoon water en een pleister erop.',
        'De zeilcoach laten komen met de rib.',
        'Een drukverband om de hele hand.'],
      'Alleen een pleister nodig? Dan los je het zelf op. Alles wat meer is dan een pleister meld je bij de zeilcoach.']],
  ];

  const WIE = { '112': '112', coach: 'Zeilcoach', zelf: 'Zelf, een pleister is genoeg' };

  function hussel(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }

  function casus(box) {
    const verhaal = box.querySelector('.verhaal');
    const moment = box.querySelector('.moment');
    const v1 = box.querySelector('.vraag1');
    const v2 = box.querySelector('.vraag2');
    const uitleg = box.querySelector('.uitleg');
    const teller = box.querySelector('.info');
    const verder = box.querySelector('[data-casus="verder"]');
    const nieuw = box.querySelector('[data-casus="nieuw"]');
    let stapel = [], kaart, stap = 0, kaartGoed = true, gehad = 0, score = 0;

    function knoppen(el, items, opKlik) {
      const k = el.querySelector('.keuzes');
      k.innerHTML = items.map(([id, t]) => `<button type="button" data-id="${id}">${t}</button>`).join('');
      k.onclick = (e) => {
        const b = e.target.closest('button[data-id]');
        if (!b || b.disabled) return;
        k.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        opKlik(b);
      };
    }

    function toon() {
      const m = kaart[stap];
      moment.textContent = kaart.length > 1 ? `Moment ${stap + 1} van ${kaart.length}` : '';
      verhaal.textContent = m[0];
      verhaal.classList.toggle('verder', stap > 0);
      v2.hidden = true; uitleg.hidden = true; verder.hidden = true; nieuw.hidden = true;
      knoppen(v1, Object.entries(WIE), (b) => {
        const goedWie = b.dataset.id === m[1];
        b.classList.add(goedWie ? 'goed' : 'fout');
        if (!goedWie) v1.querySelector(`button[data-id="${m[1]}"]`).classList.add('goed');
        knoppen(v2, hussel(m[2].map((t, i) => [String(i), t])), (c) => {
          const goedDoe = c.dataset.id === '0';
          c.classList.add(goedDoe ? 'goed' : 'fout');
          if (!goedDoe) v2.querySelector('button[data-id="0"]').classList.add('goed');
          if (!(goedWie && goedDoe)) kaartGoed = false;
          const kop = goedWie && goedDoe ? 'Allebei goed.' : (goedWie ? 'Goede keuze wie je belt, de handeling niet.' : (goedDoe ? `Goede handeling. Wie eerst: ${WIE[m[1]].toLowerCase()}.` : 'Nog niet goed.'));
          uitleg.innerHTML = `<b>${kop}</b> ${m[3]}`;
          uitleg.hidden = false;
          if (stap < kaart.length - 1) {
            verder.hidden = false;
            verder.focus();
          } else {
            gehad += 1; if (kaartGoed) score += 1;
            teller.textContent = `${score} van ${gehad} situaties helemaal goed`;
            nieuw.hidden = false;
            nieuw.focus();
          }
        });
        v2.hidden = false;
        v2.querySelector('button').focus();
      });
    }

    function volgende() {
      if (!stapel.length) stapel = hussel(KAARTEN);
      kaart = stapel.pop(); stap = 0; kaartGoed = true;
      toon();
    }
    verder.addEventListener('click', () => { stap += 1; toon(); v1.querySelector('button').focus(); });
    nieuw.addEventListener('click', () => { volgende(); v1.querySelector('button').focus(); });
    teller.textContent = 'Kies bij elk moment wie je belt en wat je doet.';
    volgende();
  }

  const init = () => document.querySelectorAll('.drill.casus').forEach(casus);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.EHBO = { KAARTEN };
})();
