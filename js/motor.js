/*
 * Buitenboordmotor (algemene kennis): eigen tekening van de onderdelen met een aanwijs-oefening,
 * namen op de foto's aan/uit, en de storingszoeker "hij start niet".
 *   <svg data-motor="onderdelen">       tekening; knoppen met data-motor-modus="namen|raden"
 *   <div data-motor="zoeker">          storingszoeker
 *   <div class="fotos">                foto's; knop data-fotos="toggle"
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  // ---------- Tekening van de onderdelen ----------
  // Zijaanzicht: links de achterkant (schroef), rechts de boot met de tank.
  const BASIS = `
  <rect x="0" y="300" width="700" height="150" fill="#d2ebef"/>
  <path d="M0 300 H700" stroke="#7fc6cf" stroke-width="2"/>
  <path d="M432 168 H700 V310 H432 Z" fill="#efeaf3" stroke="#8a748f" stroke-width="2"/>
  <rect x="420" y="160" width="14" height="150" rx="3" fill="#8a748f"/>
  <text class="vast boot" x="690" y="186" text-anchor="end" fill="#6f5a75" font-weight="700">boot</text>
  <text class="vast spiegel" x="412" y="326" fill="#6f5a75">spiegel</text>
  <!-- tank, slang en pompbal -->
  <path d="M352 188 C 356 222, 412 226, 446 196 S 500 254, 530 262 S 570 280, 590 280" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="530" cy="262" rx="13" ry="8" fill="#222" transform="rotate(25 530 262)"/>
  <rect x="590" y="250" width="100" height="48" rx="8" fill="#c8202f"/>
  <rect x="602" y="238" width="22" height="12" rx="3" fill="#333"/>
  <circle cx="613" cy="235" r="5" fill="#666"/>
  <text class="vast" x="640" y="280" fill="#fff" font-weight="800" text-anchor="middle">TANK</text>
  <!-- motorsteun over de spiegel -->
  <path d="M392 150 H446 V230 H436 V164 H404 V272 H392 Z" fill="#3d4a5e"/>
  <rect x="440" y="206" width="20" height="8" rx="3" fill="#3d4a5e"/><rect x="456" y="198" width="6" height="24" rx="2" fill="#3d4a5e"/>
  <!-- kap en onderkap -->
  <path d="M206 152 C 190 110, 196 58, 250 42 H350 C 385 48, 398 86, 394 124 L 390 152 Z" fill="#4b5a73"/>
  <path d="M214 132 H392" stroke="#26314a" stroke-width="5"/>
  <path d="M218 152 H390 L384 206 H230 Z" fill="#5e6f87"/>
  <!-- startkoord -->
  <path d="M394 98 H404" stroke="#222" stroke-width="2"/><rect x="402" y="89" width="12" height="20" rx="5" fill="#222"/>
  <!-- helmstok met gasgreep -->
  <path d="M384 158 L 520 140 L 522 154 L 388 172 Z" fill="#3d4a5e"/>
  <rect x="500" y="132" width="62" height="20" rx="9" fill="#222" transform="rotate(-7 531 142)"/>
  <path d="M508 136 l-2 14 M516 135 l-2 14 M524 134 l-2 14 M532 133 l-2 14 M540 132 l-2 14 M548 131 l-2 14" stroke="#555" stroke-width="2"/>
  <!-- stopknop met dodemansclip en koord -->
  <circle cx="410" cy="160" r="7" fill="#c8202f"/><rect x="403" y="166" width="14" height="5" fill="#ffb3b3"/>
  <path d="M410 171 C 404 196, 424 200, 416 214 C 410 226, 430 232, 424 246" fill="none" stroke="#c8202f" stroke-width="2.5" stroke-dasharray="4 2"/>
  <!-- schakelhendel, choke, brandstofkoppeling, controlegat -->
  <path d="M300 188 L 318 160" stroke="#222" stroke-width="6" stroke-linecap="round"/><circle cx="300" cy="188" r="6" fill="#222"/>
  <rect x="370" y="176" width="15" height="11" rx="3" fill="#e9eef3" stroke="#222" stroke-width="2"/><path d="M385 181.5 H391" stroke="#222" stroke-width="4"/>
  <circle cx="352" cy="186" r="8" fill="#e9eef3" stroke="#222" stroke-width="2"/>
  <circle cx="238" cy="194" r="4" fill="#111"/>
  <path d="M234 194 C 216 196, 202 214, 198 240" fill="none" stroke="#3aa6d8" stroke-width="3" stroke-linecap="round"/>
  <!-- staart, plaat, onderwaterhuis, schroef -->
  <path d="M280 206 H326 L322 330 H286 Z" fill="#5e6f87"/>
  <rect x="246" y="326" width="116" height="7" rx="2" fill="#26314a"/>
  <ellipse cx="300" cy="352" rx="58" ry="16" fill="#5e6f87"/>
  <path d="M318 343 v14 M326 343 v14 M334 344 v12" stroke="#26314a" stroke-width="2.5"/>
  <path d="M296 366 H326 L314 404 H302 Z" fill="#5e6f87"/>
  <rect x="234" y="346" width="12" height="12" rx="3" fill="#26314a"/>
  <ellipse cx="230" cy="328" rx="7" ry="22" fill="#8c97a8" stroke="#26314a" stroke-width="2"/>
  <ellipse cx="230" cy="376" rx="7" ry="22" fill="#8c97a8" stroke="#26314a" stroke-width="2"/>
  <circle cx="232" cy="352" r="6" fill="#26314a"/>`;

  // id, naam, korte uitleg, klikvlak (svg), label [x, y, anchor], doelpunt van de lijn [x, y]
  const DELEN = [
    ['kap', 'Kap', 'Over het motorblok. Eraf alleen voor controle (olie) of op aanwijzing.', '<path d="M206 152 C 190 110, 196 58, 250 42 H350 C 385 48, 398 86, 394 124 L 390 152 Z"/>', [150, 70, 'end'], [214, 92]],
    ['startkoord', 'Startkoord', 'Rustig trekken tot je weerstand voelt, dan stevig door.', '<rect x="396" y="82" width="26" height="34" rx="6"/>', [430, 70, 'start'], [412, 90]],
    ['helmstok', 'Helmstok met gasgreep', 'Sturen en gas geven. Draaien aan de greep regelt het toerental.', '<path d="M384 150 L 566 126 L 568 158 L 388 178 Z"/>', [572, 104, 'start'], [548, 132], 'Helmstok met|gasgreep'],
    ['stop', 'Stopknop met dodemansclip', 'Clip eraf = motor uit. Het koord zit vast aan de bestuurder.', '<rect x="398" y="148" width="24" height="26" rx="5"/><path d="M402 174 H434 V250 H402 Z"/>', [472, 190, 'start'], [420, 206]],
    ['schakel', 'Schakelhendel', 'Vooruit, neutraal, achteruit. Alleen schakelen bij stationair toerental.', '<rect x="290" y="152" width="36" height="44" rx="6"/>', [150, 160, 'end'], [300, 188]],
    ['choke', 'Choke', 'Uittrekken = rijker mengsel. Voor een koude start. Zit op onze Honda\'s en Tohatsu\'s vlak bij de stopknop.', '<rect x="364" y="170" width="32" height="24" rx="5"/>', [400, 348, 'start'], [377, 187]],
    ['koppeling', 'Brandstofkoppeling', 'Hier klikt de benzineslang vast op de motor.', '<circle cx="352" cy="186" r="13"/>', [400, 374, 'start'], [352, 194]],
    ['controlegat', 'Controlegat koelwater', 'Hier spuit koelwater uit zolang de waterpomp werkt.', '<path d="M228 184 H248 V204 H228 Z M190 200 H222 V244 H190 Z"/>', [150, 226, 'end'], [200, 230]],
    ['staart', 'Staart', 'Brengt de aandrijving naar de schroef. Kort of lang: past bij de spiegel.', '<path d="M280 206 H326 L322 326 H286 Z"/>', [150, 262, 'end'], [284, 262]],
    ['plaat', 'Anti-ventilatieplaat', 'Voorkomt dat de schroef lucht van boven aanzuigt.', '<rect x="244" y="322" width="120" height="14" rx="3"/>', [150, 296, 'end'], [252, 328]],
    ['inlaat', 'Koelwaterinlaat', 'Hier zuigt de motor koelwater aan. Moet onder water en vrij van wier zijn.', '<rect x="312" y="338" width="30" height="24" rx="4"/>', [420, 410, 'start'], [334, 356]],
    ['schroef', 'Schroef', 'Duwt water naar achteren. Motor uit voordat iemand in de buurt komt.', '<path d="M218 302 H246 V402 H218 Z"/>', [150, 370, 'end'], [222, 370]],
    ['tankdop', 'Ontluchting op de tankdop', 'Open bij het varen, anders ontstaat onderdruk en slaat de motor af.', '<rect x="598" y="224" width="32" height="28" rx="5"/>', [605, 212, 'middle'], [613, 230]],
    ['pompbal', 'Pompbal', 'Knijpen tot hij hard is: dan staat er benzine tot aan de motor.', '<ellipse cx="530" cy="262" rx="18" ry="13"/>', [560, 334, 'start'], [532, 270]],
    ['slang', 'Benzineslang', 'Van tank naar motor. Niet knikken, niet op staan.', '<path d="M438 170 H492 V232 H438 Z"/>', [446, 296, 'start'], [494, 222]],
  ];

  // Op een telefoon: nummers in de tekening en de namen in een lijst eronder.
  // id: [x, y] van het nummer. Zonder lijn als het nummer op het onderdeel zelf staat (kap, staart).
  const NUMMERS = {
    kap: [290, 92], startkoord: [446, 66], helmstok: [600, 104, 556, 134], stop: [496, 100, 414, 155], schakel: [160, 146, 296, 186],
    choke: [368, 292, 378, 188], koppeling: [350, 246], controlegat: [160, 208, 202, 218], staart: [304, 262], plaat: [394, 356, 360, 332],
    inlaat: [394, 406, 334, 354], schroef: [166, 372], tankdop: [664, 194], pompbal: [540, 350], slang: [470, 268],
  };
  const OP_DEEL = ['kap', 'staart'];
  const smal = matchMedia('(max-width: 700px)');

  function nummer(id, k, doel) {
    const [x, y, dx = doel[0], dy = doel[1]] = NUMMERS[id];
    return `<g class="nr">${OP_DEEL.includes(id) ? '' : `<path d="M${x} ${y} L${dx} ${dy}"/><circle class="punt" cx="${dx}" cy="${dy}" r="4"/>`}` +
      `<circle class="rond" cx="${x}" cy="${y}" r="19"/><text x="${x}" y="${y + 8}" text-anchor="middle">${k + 1}</text></g>`;
  }

  function maakTekening(svg) {
    const maat = () => {
      svg.setAttribute('viewBox', smal.matches ? '136 30 564 400' : '0 30 700 400');
      svg.classList.toggle('smal', smal.matches);
    };
    smal.addEventListener('change', maat);
    maat();
    svg.classList.add('motor-svg');
    svg.innerHTML = BASIS + DELEN.map(([id, naam, , hit, lab, doel, tekst], k) => {
      const [lx, ly, anker] = lab;
      const regels = (tekst || naam).split('|');
      const tx = anker === 'end' ? lx + 4 : anker === 'start' ? lx - 4 : lx;
      const ty = anker === 'middle' ? ly + 5 : ly - 4;
      const tsp = regels.map((r, k) => `<tspan x="${lx}" dy="${k ? 14 : 0}">${r}</tspan>`).join(' ');
      return `<g class="deel" data-deel="${id}" tabindex="-1" role="button" aria-label="${k + 1} ${naam}">` +
        `<g class="hit">${hit}</g>` +
        `<path class="lijn" d="M${tx} ${ty} L${doel[0]} ${doel[1]}"/>` +
        `<circle cx="${doel[0]}" cy="${doel[1]}" r="2.5" fill="#5b6785" class="lijn"/>` +
        `<text class="naam" x="${lx}" y="${ly}" text-anchor="${anker}">${tsp}</text>${nummer(id, k, doel)}</g>`;
    }).join('');
    // klikvlakken zijn transparant: kleuren via de .hit-groep
    svg.querySelectorAll('.hit > *').forEach((el) => el.setAttribute('fill', 'inherit'));
    const lijst = document.createElement('ol');
    lijst.className = 'motor-namen';
    lijst.innerHTML = DELEN.map((d) => `<li>${d[1]}</li>`).join('');
    svg.after(lijst);
  }

  function aanwijzen(box) {
    const svg = box.querySelector('svg[data-motor="onderdelen"]');
    maakTekening(svg);
    const opdr = box.querySelector('.opdracht');
    const status = box.querySelector('.info');
    const knoppen = box.querySelectorAll('[data-motor-modus]');
    let rij = [], i = 0, goed = 0, fout = 0, bezig = false;

    function zet(modus) {
      knoppen.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.motorModus === modus)));
      svg.querySelectorAll('.deel').forEach((d) => { d.classList.remove('goed', 'fout'); d.tabIndex = modus === 'raden' ? 0 : -1; });
      if (modus === 'raden') {
        svg.classList.add('raden');
        rij = DELEN.map((d) => d[0]).sort(() => Math.random() - 0.5);
        i = 0; goed = 0; fout = 0; bezig = true;
        vraag();
      } else {
        svg.classList.remove('raden');
        bezig = false;
        opdr.textContent = 'Klik op "Wijs aan" om te oefenen.';
        status.textContent = 'Op onze Honda\'s en Tohatsu\'s zit de choke vlak bij de stopknop. De plek van schakelhendel en controlegat verschilt per motor: zoek ze op jouw motor op.';
      }
    }
    function naamVan(id) { return DELEN.find((d) => d[0] === id)[1]; }
    function vraag() {
      if (i >= rij.length) {
        bezig = false;
        opdr.textContent = `Klaar: ${goed} van de ${rij.length} in één keer goed.`;
        status.textContent = goed === rij.length ? 'Je kent alle onderdelen.' : 'Klik nog eens op "Wijs aan" voor een nieuwe ronde.';
        return;
      }
      opdr.textContent = 'Wijs aan: ' + naamVan(rij[i]);
      status.textContent = `Onderdeel ${i + 1} van ${rij.length} · ${goed} goed`;
    }
    let poging = 0;
    function kies(id) {
      if (!bezig) return;
      const doel = rij[i];
      const el = svg.querySelector(`[data-deel="${id}"]`);
      if (id === doel) {
        if (poging === 0) goed++;
        el.classList.add('goed');
        const uitleg = DELEN.find((d) => d[0] === id)[2];
        status.textContent = `Goed: ${naamVan(id)}. ${uitleg}`;
        poging = 0; i++;
        setTimeout(() => { el.classList.remove('goed'); if (bezig) vraag(); }, 1600);
      } else {
        poging++; fout++;
        el.classList.add('fout');
        status.textContent = `Dit is ${naamVan(id).toLowerCase()}. Probeer opnieuw.`;
        setTimeout(() => el.classList.remove('fout'), 900);
      }
    }
    svg.addEventListener('click', (e) => { const d = e.target.closest('.deel'); if (d) kies(d.dataset.deel); });
    svg.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.deel')) { e.preventDefault(); kies(e.target.closest('.deel').dataset.deel); }
    });
    knoppen.forEach((k) => k.addEventListener('click', () => zet(k.dataset.motorModus)));
    zet('namen');
  }

  // ---------- Storingszoeker: hij start niet ----------
  // De volgorde van CHECKS is het stappenplan op de pagina (stap 2 t/m 10; stap 1 = boot veilig).
  const CHECKS = [
    ['neutraal', 'Schakelhendel in neutraal?', 'Staat in neutraal.'],
    ['clip', 'Dodemansclip goed op de stopknop?', 'De clip zit goed en het koord zit aan jou vast.'],
    ['schroef', 'Zit er iets in de schroef? (motor uit, omhoog kantelen)', 'De schroef is vrij: geen lijn, wier of plastic.'],
    ['tank', 'Genoeg benzine in de tank?', 'Er zit genoeg benzine in.'],
    ['ontluchting', 'Ontluchting op de tankdop open?', 'De ontluchting staat open.'],
    ['slang', 'Benzineslang vast en heel?', 'Beide koppelingen zitten vast, de slang is niet geknikt of lek.'],
    ['pompbal', 'Pompbal hard geknepen?', 'De pompbal is hard: er staat benzine tot aan de motor.'],
    ['choke', 'Choke goed gezet? (koud aan, warm uit)', 'De choke staat goed voor deze motor.'],
    ['verzopen', 'Verzopen? (sterke benzinelucht)', 'Geen benzinelucht: de motor is niet verzopen.'],
  ];
  const GEVALLEN = [
    ['neutraal', 'Je hebt net de sleeplijn losgegooid en wilt snel weg. Terwijl je de hendel naar vooruit duwde, sloeg de motor af. Nu krijg je hem niet meer aan de praat.',
      'De hendel staat nog in vooruit. In een versnelling start je nooit: veel motoren laten zich dan ook niet starten, en als hij wel aanslaat schiet de boot weg.'],
    ['clip', 'Een cursist klom bij jou aan boord en bleef met zijn zwemvest achter het rode koordje haken. De motor viel uit en start niet meer.',
      'De dodemansclip is van de stopknop getrokken. Zet hem terug en maak het koord weer aan jezelf vast.'],
    ['schroef', 'Je sleepte drie Optimisten naar huis. Ineens hoorde je een klap, de motor sloeg af en hij start niet meer.',
      'De sleeplijn zit om de schroef gedraaid. Motor uit, clip eraf, kantel de motor omhoog en haal de lijn eruit. Controleer daarna of de schroef niet beschadigd is.'],
    ['tank', 'Je bent de hele ochtend rondjes rond je groep gevaren. Net viel de motor zomaar uit en hij slaat niet meer aan.',
      'De tank is leeg. Vul of wissel de tank aan de kant, met de motor uit en zonder vuur in de buurt.'],
    ['ontluchting', 'De motor startte vanochtend goed. Na een kwartier begon hij te sputteren en viel uit. Volgens jou zit er nog genoeg benzine in de tank.',
      'De ontluchting op de tankdop stond dicht. Er ontstond onderdruk in de tank, waardoor er geen benzine meer naar de motor kon. Draai hem open, pomp en start opnieuw.'],
    ['slang', 'Bij het inladen van de spullen is er op de benzineslang gestaan. De pompbal blijft slap, hoe vaak je ook knijpt.',
      'De koppeling bij de motor zat half los. Klik de slang goed vast, controleer op lekken en pomp de bal hard.'],
    ['pompbal', 'De motor heeft een week stilgestaan. Iemand heeft vanochtend de slang weer op de tank gezet.',
      'De leiding naar de motor was leeg. Knijp de pompbal tot hij hard is, dan staat er benzine tot aan de motor.'],
    ['choke', 'Het is een koude ochtend en de motor heeft de hele nacht stilgestaan. Hij slaat even aan en valt meteen weer uit.',
      'De choke stond uit. Een koude motor heeft een rijker mengsel nodig: choke aan, en zodra hij loopt geleidelijk terug.'],
    ['verzopen', 'De motor liep net nog. Na een pauze van vijf minuten heb je met de choke aan een paar keer aan het koord getrokken. Hij slaat niet aan en je ruikt sterk benzine.',
      'De motor is verzopen: te veel benzine voor een warme motor. Choke uit, gas iets verder open en een paar keer doortrekken. Lukt het niet, wacht dan even.'],
  ];

  function zoeker(box) {
    const verhaal = box.querySelector('.verhaal');
    const checks = box.querySelector('.checks');
    const log = box.querySelector('.log');
    const uitslag = box.querySelector('.uitslag');
    const nieuw = box.querySelector('[data-zoeker="nieuw"]');
    let geval, gedaan, klaar, vorige = -1;

    function start() {
      let n;
      do { n = Math.floor(Math.random() * GEVALLEN.length); } while (n === vorige && GEVALLEN.length > 1);
      vorige = n;
      geval = GEVALLEN[n];
      gedaan = []; klaar = false;
      verhaal.textContent = geval[1];
      log.innerHTML = '';
      uitslag.hidden = true;
      checks.innerHTML = CHECKS.map(([id, tekst]) => `<button type="button" data-check="${id}">${tekst}</button>`).join('');
    }
    checks.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-check]');
      if (!b || klaar || b.disabled) return;
      const id = b.dataset.check;
      const c = CHECKS.find((x) => x[0] === id);
      gedaan.push(id);
      b.disabled = true;
      const li = document.createElement('li');
      if (id === geval[0]) {
        b.classList.add('raak');
        li.className = 'raak';
        li.textContent = `${c[1]} Gevonden! ${geval[2]}`;
        log.appendChild(li);
        klaar = true;
        checks.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        toonUitslag();
      } else {
        b.classList.add('ok');
        li.textContent = `${c[1]} ${c[2]}`;
        log.appendChild(li);
      }
    });
    function toonUitslag() {
      const stap = CHECKS.findIndex((x) => x[0] === geval[0]);
      const volgorde = gedaan.map((id) => CHECKS.findIndex((x) => x[0] === id));
      const opVolgorde = volgorde.every((v, k) => k === 0 || v > volgorde[k - 1]);
      const overgeslagen = CHECKS.slice(0, stap).filter((x) => !gedaan.includes(x[0])).map((x) => x[1].replace(/\?.*$/, '').toLowerCase());
      let tekst = `Je vond de oorzaak na ${gedaan.length} ${gedaan.length === 1 ? 'controle' : 'controles'}. Met het stappenplan was het controle ${stap + 1} van ${CHECKS.length}.`;
      if (overgeslagen.length && gedaan.length === 1) tekst += ' Goed gegokt, maar in het echt weet je de oorzaak niet. Loop daarom altijd het stappenplan van voren af aan door.';
      else if (overgeslagen.length) tekst += ` Je sloeg over: ${overgeslagen.join(', ')}. Die zijn snel gecontroleerd, dus begin daar.`;
      else if (!opVolgorde) tekst += ' Je had alles, maar niet in de vaste volgorde. Met een vaste volgorde vergeet je niets, ook niet als je gehaast bent.';
      else tekst += ' Precies volgens het stappenplan.';
      uitslag.innerHTML = `<b>${tekst}</b><br>Vond je niets en slaat hij na een paar pogingen nog niet aan? Stop, zorg dat de boot niet afdrijft en meld het bij je zeilcoach.`;
      uitslag.hidden = false;
    }
    nieuw.addEventListener('click', start);
    start();
  }

  // ---------- Foto's: namen aan/uit ----------
  function fotos(knop) {
    const box = document.querySelector(knop.dataset.fotos);
    knop.addEventListener('click', () => {
      const uit = box.classList.toggle('verborgen');
      knop.textContent = uit ? 'Toon namen' : 'Verberg namen';
      knop.setAttribute('aria-pressed', String(!uit));
    });
  }

  const init = () => {
    document.querySelectorAll('.drill.aanwijzen').forEach(aanwijzen);
    document.querySelectorAll('.drill.zoeker').forEach(zoeker);
    document.querySelectorAll('button[data-fotos]').forEach(fotos);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.MOTOR = { DELEN, CHECKS, GEVALLEN, NS };
})();
