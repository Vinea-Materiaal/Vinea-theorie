/*
 * Vaarregels (BPR): de interactieve onderdelen. Gebruikt de tekeningen uit bpr-teken.js (window.BT).
 * Elk onderdeel start alleen als zijn element op de pagina staat:
 *   #voorrang   wie wijkt, en volgens welke regel? (regels 1–9 uit Het Zeilboek)
 *   #zeilboten  twee zeilboten: draai wind en koers, zie welke regel beslist
 *   #lichten    een schip draait: welke lichten zie je, en wat betekent dat?
 *   #geluid     hoor de seinen, en oefen
 *   #brug       een brug of sluis nadert: wat doe je bij welk licht?
 *   #dagtocht   een tocht over de kaart: bord, tonnen, brug en kardinale ton
 * Links naar artikelen: <a data-art="6.04"></a> (BPR, versie vanaf 17 juni 2026).
 */
(() => {
  'use strict';
  const BT = window.BT;
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, attrs = {}, html = '') => {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => { if (k === 'class') e.className = v; else e.setAttribute(k, v); });
    if (html) e.innerHTML = html;
    return e;
  };
  const kies = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const schud = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = (h) => BT.normHoek(h);

  /* ---------- Artikelen ---------- */
  const BPR = 'https://wetten.overheid.nl/BWBR0003628/2026-06-17/0';
  const ANCHOR = {
    '1.01': 'DeelI_Hoofdstuk1_Artikel1.01', '1.08': 'DeelI_Hoofdstuk1_Artikel1.08',
    '3.08': 'DeelI_Hoofdstuk3_AfdelingII_Artikel3.08', '3.12': 'DeelI_Hoofdstuk3_AfdelingII_Artikel3.12',
    '3.13': 'DeelI_Hoofdstuk3_AfdelingII_Artikel3.13', '3.20': 'DeelI_Hoofdstuk3_AfdelingIII_Artikel3.20',
    '4.01': 'DeelI_Hoofdstuk4_Artikel4.01', '4.02': 'DeelI_Hoofdstuk4_Artikel4.02',
    '6.01': 'DeelI_Hoofdstuk6_AfdelingI_Artikel6.01', '6.02': 'DeelI_Hoofdstuk6_AfdelingI_Artikel6.02',
    '6.03': 'DeelI_Hoofdstuk6_AfdelingI_Artikel6.03', '6.04': 'DeelI_Hoofdstuk6_AfdelingII_Artikel6.04',
    '6.04a': 'DeelI_Hoofdstuk6_AfdelingII_Artikel6.04a', '6.05': 'DeelI_Hoofdstuk6_AfdelingII_Artikel6.05',
    '6.07': 'DeelI_Hoofdstuk6_AfdelingII_Artikel6.07', '6.09': 'DeelI_Hoofdstuk6_AfdelingII_Artikel6.09',
    '6.10': 'DeelI_Hoofdstuk6_AfdelingII_Artikel6.10', '6.13': 'DeelI_Hoofdstuk6_AfdelingIII_Artikel6.13',
    '6.14': 'DeelI_Hoofdstuk6_AfdelingIII_Artikel6.14', '6.16': 'DeelI_Hoofdstuk6_AfdelingIII_Artikel6.16',
    '6.17': 'DeelI_Hoofdstuk6_AfdelingIII_Artikel6.17', '9.04': 'DeelII_Hoofdstuk9_Artikel9.04',
    'bijlage 6': 'Bijlage6', 'bijlage 7': 'Bijlage7', 'bijlage 8': 'Bijlage8',
  };
  const artUrl = (nr) => { const m = String(nr).match(/^(bijlage \d+|\d+\.\d+[a-z]?)/i); const a = m && ANCHOR[m[1].toLowerCase()]; return a ? `${BPR}#${a}` : BPR; };
  const artLink = (nr) => `<a class="art" href="${artUrl(nr)}" target="_blank" rel="noopener">${/^bijlage/i.test(nr) ? '' : 'art. '}${nr}</a>`;
  function linkArtikelen() {
    document.querySelectorAll('a[data-art]').forEach((a) => {
      a.href = artUrl(a.dataset.art); a.target = '_blank'; a.rel = 'noopener'; a.classList.add('art');
      if (!a.textContent.trim()) a.textContent = (/^bijlage/i.test(a.dataset.art) ? '' : 'art. ') + a.dataset.art;
    });
  }

  /* ---------- De regels (nummering van Het Zeilboek) ---------- */
  const REGELS = [
    null,
    { kort: 'De oploper wijkt', art: '6.09' },
    { kort: 'Wijk voor wie stuurboordswal houdt', art: '6.04' },
    { kort: 'Klein wijkt voor groot', art: '6.04' },
    { kort: 'Nevenvaarwater wijkt voor hoofdvaarwater', art: '6.16' },
    { kort: 'Motor wijkt voor spierkracht en zeil, spierkracht wijkt voor zeil', art: '6.17' },
    { kort: 'Grootzeil over stuurboord wijkt voor grootzeil over bakboord', art: '6.17' },
    { kort: 'Loef wijkt voor lij', art: '6.17' },
    { kort: 'Motor wijkt voor motor aan zijn stuurboord', art: '6.17' },
    { kort: 'Motorschepen tegen elkaar in: beide wijken naar stuurboord', art: '6.04' },
  ];
  const ladder = (regel, wijkt) => `<ol class="ladder">${REGELS.slice(1).map((r, i) => {
    const n = i + 1;
    const cls = n < regel ? 'nee' : n === regel ? 'ja' : 'later';
    const tag = n < regel ? 'past niet' : n === regel ? `beslist: ${wijkt}` : '';
    return `<li class="${cls}"><span class="n">${n}</span><span>${r.kort}</span><span class="tag">${tag}</span></li>`;
  }).join('')}</ol>`;

  /* ---------- Achtergronden voor de situaties ---------- */
  const W = 420, H = 300;
  const tonnetje = (x, y, kleur) => kleur === 'r'
    ? `<rect x="${x - 5}" y="${y - 6}" width="10" height="12" fill="${BT.K.rood}" stroke="${BT.K.lijn}" stroke-width="0.8"/>`
    : `<path d="M${x},${y - 8} L${x + 6},${y + 6} L${x - 6},${y + 6} Z" fill="${BT.K.groen}" stroke="${BT.K.lijn}" stroke-width="0.8"/>`;
  const ACHTER = {
    ruim: () => `<rect width="${W}" height="${H}" fill="${BT.K.water}"/><text x="12" y="22" class="lbl small">ruim water</text>`,
    smal: () => `<rect width="${W}" height="${H}" fill="${BT.K.water}"/><rect width="${W}" height="70" fill="${BT.K.land}"/><rect y="235" width="${W}" height="65" fill="${BT.K.land}"/>` +
      `<text x="12" y="22" class="lbl small">smal vaarwater</text>`,
    geul: () => `<rect width="${W}" height="${H}" fill="${BT.K.water}"/><rect y="100" width="${W}" height="100" fill="#a9d6ee"/>` +
      [40, 140, 240, 340].map((x) => tonnetje(x, 100, 'g') + tonnetje(x + 30, 200, 'r')).join('') +
      `<text x="12" y="22" class="lbl small">vaargeul op een meer</text>`,
    hoofdneven: () => `<rect width="${W}" height="${H}" fill="${BT.K.land}"/><rect y="50" width="${W}" height="120" fill="${BT.K.water}"/><rect x="185" y="170" width="70" height="130" fill="${BT.K.water}"/>` +
      `<text x="12" y="40" class="lbl small">hoofdvaarwater</text><text x="12" y="286" class="lbl small">nevenvaarwater (haven)</text>`,
  };

  // Situaties. kop: koers in graden (0 = naar boven). zeil: kant van het grootzeil. wind: waar de wind vandaan komt.
  const SITUATIES = [
    { titel: 'Inhalen op het meer', achter: 'ruim', wind: 270, tekst: 'Klein zeilschip A vaart sneller dan klein zeilschip B en wil B voorbij.',
      boten: [{ naam: 'A', kind: 'zeil', x: 200, y: 245, kop: 0, zeil: 'sb' }, { naam: 'B', kind: 'zeil', x: 222, y: 135, kop: 0, zeil: 'sb' }],
      wijkt: 'A', regel: 1, uitleg: 'A komt van achteren aan: A is de oploper en wijkt. B houdt koers en snelheid en geeft zo nodig medewerking. Tussen kleine zeilschepen loopt de oploper bij voorkeur aan de loefkant voorbij.' },
    { titel: 'Een vrachtschip haalt je in', achter: 'geul', wind: 0, tekst: 'Groot motorschip A haalt klein zeilschip B in de vaargeul in.',
      boten: [{ naam: 'A', kind: 'groot', x: 110, y: 150, kop: 90 }, { naam: 'B', kind: 'zeil', x: 300, y: 165, kop: 90, zeil: 'sb' }],
      wijkt: 'A', regel: 1, uitleg: 'Regel 1 gaat vóór "klein wijkt voor groot": ook een groot schip dat oploopt, is de oploper. Wel moet B zo goed mogelijk meewerken, want in een geul heeft het grote schip weinig ruimte. Maak dus ruimte en houd je koers voorspelbaar.' },
    { titel: 'Laveren op een smal vaarwater', achter: 'smal', wind: 90, tekst: 'Klein motorschip A houdt stuurboordswal. Klein zeilschip B laveert en steekt het vaarwater over.',
      boten: [{ naam: 'A', kind: 'motor', x: 110, y: 210, kop: 90 }, { naam: 'B', kind: 'zeil', x: 250, y: 105, kop: 135, zeil: 'sb' }],
      wijkt: 'B', regel: 2, uitleg: 'A vaart aan zijn stuurboordkant van het vaarwater. Wie stuurboordswal houdt, krijgt voorrang van iedereen die dat niet doet. Dat het om een zeilschip tegen een motorschip gaat, komt pas bij regel 5 en speelt hier dus niet meer.' },
    { titel: 'Groot schip tegemoet', achter: 'smal', wind: 0, tekst: 'Klein zeilschip A houdt stuurboordswal. Groot motorschip B komt in het midden van het vaarwater tegemoet.',
      boten: [{ naam: 'A', kind: 'zeil', x: 90, y: 212, kop: 90, zeil: 'sb' }, { naam: 'B', kind: 'groot', x: 320, y: 150, kop: 270 }],
      wijkt: 'B', regel: 2, uitleg: 'Ook een groot schip verleent voorrang aan een klein schip dat zijn stuurboordswal houdt: regel 2 komt vóór regel 3. In de praktijk zie je zo\'n groot schip niet snel uitwijken in een smal vaarwater. Houd daarom ruim afstand en wees op tijd duidelijk.' },
    { titel: 'Oversteken van de vaargeul', achter: 'geul', wind: 0, tekst: 'Groot motorschip A vaart midden in de vaargeul. Klein zeilschip B wil de geul oversteken.',
      boten: [{ naam: 'A', kind: 'groot', x: 120, y: 150, kop: 90 }, { naam: 'B', kind: 'zeil', x: 300, y: 255, kop: 315, zeil: 'bb' }],
      wijkt: 'B', regel: 3, uitleg: 'Niemand is aan het oplopen en A houdt geen stuurboordswal (A vaart midden in de geul). Dan beslist regel 3: klein wijkt voor groot. Steek vlot en zo haaks mogelijk over, of wacht tot het grote schip voorbij is.' },
    { titel: 'De haven uit', achter: 'hoofdneven', wind: 90, tekst: 'Klein zeilschip B komt uit de haven (een nevenvaarwater) en wil het hoofdvaarwater op. Daar vaart klein motorschip A.',
      boten: [{ naam: 'A', kind: 'motor', x: 345, y: 110, kop: 270 }, { naam: 'B', kind: 'zeil', x: 220, y: 255, kop: 0, zeil: 'bb' }],
      wijkt: 'B', regel: 4, uitleg: 'Wie uit een nevenvaarwater (bijvoorbeeld een haven) een hoofdvaarwater op vaart, verleent voorrang aan al het verkeer op het hoofdvaarwater. Regel 4 komt vóór regel 5: hier wijkt het zeilschip dus voor het motorschip.' },
    { titel: 'Motorboot en zeilboot kruisen', achter: 'ruim', wind: 0, tekst: 'Klein motorschip A en klein zeilschip B naderen elkaar op kruisende koersen.',
      boten: [{ naam: 'A', kind: 'motor', x: 110, y: 225, kop: 45 }, { naam: 'B', kind: 'zeil', x: 310, y: 225, kop: 315, zeil: 'bb' }],
      wijkt: 'A', regel: 5, uitleg: 'Regel 1 tot en met 4 passen niet: niemand loopt op, er is geen wal en geen hoofd- of nevenvaarwater, en beide schepen zijn klein. Dan regel 5: een motorschip kan het makkelijkst uitwijken en wijkt voor een zeilschip.' },
    { titel: 'Motorboot en kano', achter: 'ruim', wind: 0, tekst: 'Klein motorschip A en kano B naderen elkaar op kruisende koersen.',
      boten: [{ naam: 'A', kind: 'motor', x: 100, y: 150, kop: 90 }, { naam: 'B', kind: 'spier', x: 265, y: 255, kop: 0 }],
      wijkt: 'A', regel: 5, uitleg: 'Een kano wordt door spierkracht voortbewogen. Motor wijkt voor spierkracht (regel 5).' },
    { titel: 'Kano en zeilboot', achter: 'ruim', wind: 0, tekst: 'Kano A en klein zeilschip B naderen elkaar op kruisende koersen.',
      boten: [{ naam: 'A', kind: 'spier', x: 305, y: 230, kop: 300 }, { naam: 'B', kind: 'zeil', x: 110, y: 225, kop: 60, zeil: 'sb' }],
      wijkt: 'A', regel: 5, uitleg: 'Spierkracht wijkt voor zeil (regel 5). Een zeilboot is minder wendbaar dan een kano: hij kan niet zomaar de wind in sturen.' },
    { titel: 'Twee zeilboten, andere boeg', achter: 'ruim', wind: 0, tekst: 'De kleine zeilschepen A en B naderen elkaar met gevaar voor aanvaring.',
      boten: [{ naam: 'A', kind: 'zeil', x: 110, y: 230, kop: 45, zeil: 'sb' }, { naam: 'B', kind: 'zeil', x: 310, y: 230, kop: 315, zeil: 'bb' }],
      wijkt: 'A', regel: 6, uitleg: 'A heeft het grootzeil over stuurboord, B over bakboord. Grootzeil over stuurboord wijkt (regel 6). Tip: de kant van het grootzeil telt, niet de kant waar de wind vandaan komt.' },
    { titel: 'Twee zeilboten, zelfde boeg', achter: 'ruim', wind: 0, tekst: 'De kleine zeilschepen A en B hebben allebei het grootzeil over stuurboord. Hun koersen kruisen.',
      boten: [{ naam: 'A', kind: 'zeil', x: 120, y: 115, kop: 100, zeil: 'sb' }, { naam: 'B', kind: 'zeil', x: 215, y: 255, kop: 45, zeil: 'sb' }],
      wijkt: 'A', regel: 7, uitleg: 'De zeilen staan aan dezelfde kant, dus regel 6 beslist niet. Dan regel 7: het schip aan loef (het dichtst bij de wind, hier A) wijkt voor het schip aan lij. Het lijschip heeft minder ruimte om af te vallen of te keren.' },
    { titel: 'Vlinder', achter: 'ruim', wind: 180, tekst: 'Klein zeilschip A vaart vóór de wind met de fok over bakboord en het grootzeil over stuurboord. Klein zeilschip B heeft fok en grootzeil over bakboord.',
      boten: [{ naam: 'A', kind: 'zeil', x: 300, y: 235, kop: 0, zeil: 'sb', fok: 'bb' }, { naam: 'B', kind: 'zeil', x: 110, y: 235, kop: 60, zeil: 'bb' }],
      wijkt: 'A', regel: 6, uitleg: 'Bij de vlinder staan fok en grootzeil aan verschillende kanten. Het grootzeil telt: A heeft het grootzeil over stuurboord en wijkt (regel 6).' },
    { titel: 'Twee motorboten kruisen', achter: 'ruim', wind: 0, tekst: 'De kleine motorschepen A en B naderen elkaar op kruisende koersen.',
      boten: [{ naam: 'A', kind: 'motor', x: 110, y: 225, kop: 45 }, { naam: 'B', kind: 'motor', x: 315, y: 205, kop: 300 }],
      wijkt: 'A', regel: 8, uitleg: 'A ziet B aan zijn stuurboordkant (rechts). Een motorschip wijkt voor een motorschip dat van stuurboord komt (regel 8), net als "rechts gaat voor" op de weg.' },
    { titel: 'Twee motorboten tegen elkaar in', achter: 'ruim', wind: 0, tekst: 'De kleine motorschepen A en B varen recht op elkaar af.',
      boten: [{ naam: 'A', kind: 'motor', x: 205, y: 255, kop: 0 }, { naam: 'B', kind: 'motor', x: 220, y: 75, kop: 180 }],
      wijkt: 'beide', regel: 9, uitleg: 'Motorschepen op tegengestelde koersen wijken allebei naar stuurboord en passeren elkaar bakboord langs bakboord (regel 9).' },
    { titel: 'Zeilboot op de motor', achter: 'ruim', wind: 0, tekst: 'Klein zeilschip A heeft de zeilen op en de motor aan. Klein zeilschip B zeilt. Hun koersen kruisen.',
      boten: [{ naam: 'A', kind: 'zeilmotor', x: 110, y: 205, kop: 60, zeil: 'sb' }, { naam: 'B', kind: 'zeil', x: 310, y: 225, kop: 300, zeil: 'bb' }],
      wijkt: 'A', regel: 5, uitleg: 'Met de motor aan ben je een motorschip, ook met de zeilen op. Overdag laat A dat zien met een zwarte kegel met de punt naar beneden. Motor wijkt voor zeil (regel 5).' },
    { titel: 'Surfer', achter: 'ruim', wind: 0, tekst: 'Klein motorschip A en een surfer B naderen elkaar op kruisende koersen.',
      boten: [{ naam: 'A', kind: 'motor', x: 310, y: 110, kop: 230 }, { naam: 'B', kind: 'surf', x: 105, y: 180, kop: 90, zeil: 'sb' }],
      wijkt: 'A', regel: 5, uitleg: 'Een zeilplank (surfer) is voor de vaarregels een klein zeilschip. Motor wijkt voor zeil (regel 5).' },
  ];

  function tekenSituatie(s) {
    let inner = ACHTER[s.achter]();
    s.boten.forEach((b) => { inner += BT.schip({ ...b, schaal: b.kind === 'groot' ? 1 : 1.35 }); });
    inner += BT.wind(W - 40, 46, s.wind);
    return BT.svg(`0 0 ${W} ${H}`, inner, 'scene', s.titel);
  }

  function initVoorrang(root) {
    const stage = $('.stage', root), ctl = $('.controls', root);
    let volgorde = schud(SITUATIES.map((_, i) => i)), pos = 0, goed = 0, gedaan = 0;
    let keuzeW = null, keuzeR = null;
    ctl.innerHTML = `
      <div class="teller"></div>
      <p class="sit-tekst"></p>
      <div><b>a. Wie verleent voorrang?</b><div class="seg" data-v="w"><button>A</button><button>B</button><button>Beide</button></div></div>
      <div><b>b. Welke regel beslist?</b><div class="seg regels" data-v="r">${REGELS.slice(1).map((r, i) => `<button title="${r.kort}">${i + 1}</button>`).join('')}</div>
      <p class="notitie regelnaam"></p></div>
      <div class="btns"><button class="btn" data-a="check">Controleer</button><button class="btn secondary" data-a="volgende">Volgende situatie</button></div>
      <div class="feedback"></div>`;
    const segW = $('[data-v="w"]', ctl), segR = $('[data-v="r"]', ctl);
    const zet = (seg, i) => seg.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
    segW.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { keuzeW = ['A', 'B', 'beide'][i]; zet(segW, i); }));
    segR.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { keuzeR = i + 1; zet(segR, i); $('.regelnaam', ctl).textContent = `Regel ${i + 1}: ${REGELS[i + 1].kort}`; }));
    function toon() {
      const s = SITUATIES[volgorde[pos]];
      stage.innerHTML = tekenSituatie(s) + `<p class="scene-titel">${s.titel}</p>`;
      $('.sit-tekst', ctl).textContent = s.tekst + ' Er is gevaar voor aanvaring.';
      $('.teller', ctl).textContent = `Situatie ${pos + 1} van ${volgorde.length}` + (gedaan ? ` · ${goed} van ${gedaan} helemaal goed` : '');
      keuzeW = keuzeR = null; zet(segW, -1); zet(segR, -1); $('.regelnaam', ctl).textContent = '';
      $('.feedback', ctl).innerHTML = '';
    }
    $('[data-a="check"]', ctl).addEventListener('click', () => {
      const s = SITUATIES[volgorde[pos]];
      if (!keuzeW || !keuzeR) { $('.feedback', ctl).innerHTML = '<p class="verdict">Kies eerst bij a én bij b.</p>'; return; }
      const okW = keuzeW === s.wijkt, okR = keuzeR === s.regel;
      if (!$('.feedback', ctl).dataset.geteld || $('.feedback', ctl).dataset.geteld !== String(pos)) { gedaan++; if (okW && okR) goed++; $('.feedback', ctl).dataset.geteld = String(pos); }
      const wie = s.wijkt === 'beide' ? 'beide schepen' : `schip ${s.wijkt}`;
      $('.feedback', ctl).innerHTML =
        `<p class="verdict ${okW ? 'good' : 'bad'}">a. ${okW ? 'Goed' : 'Niet goed'}: ${wie} ${s.wijkt === 'beide' ? 'wijken allebei naar stuurboord' : 'verleent voorrang'}.</p>` +
        `<p class="verdict ${okR ? 'good' : 'bad'}">b. ${okR ? 'Goed' : 'Niet goed'}: regel ${s.regel} beslist (${artLink(REGELS[s.regel].art)}).</p>` +
        ladder(s.regel, s.wijkt === 'beide' ? 'beide wijken' : `${s.wijkt} wijkt`) + `<p>${s.uitleg}</p>`;
      $('.teller', ctl).textContent = `Situatie ${pos + 1} van ${volgorde.length} · ${goed} van ${gedaan} helemaal goed`;
    });
    $('[data-a="volgende"]', ctl).addEventListener('click', () => {
      pos++;
      if (pos >= volgorde.length) { volgorde = schud(volgorde); pos = 0; }
      toon();
    });
    toon();
  }

  // Vaste schema's bij de uitleg van de regels: <div class="tk" data-schema="r1"></div>.
  const SCHEMAS = {
    r1: { achter: 'ruim', wind: 270, boten: [{ naam: 'A', kind: 'zeil', x: 190, y: 245, kop: 0, zeil: 'sb' }, { naam: 'B', kind: 'zeil', x: 215, y: 120, kop: 0, zeil: 'sb' }], wijkt: 'A' },
    r2: { achter: 'smal', wind: 90, boten: [{ naam: 'A', kind: 'motor', x: 95, y: 210, kop: 90 }, { naam: 'B', kind: 'zeil', x: 265, y: 110, kop: 135, zeil: 'sb' }], wijkt: 'B' },
    r3: { achter: 'geul', wind: 0, boten: [{ naam: 'A', kind: 'groot', x: 115, y: 150, kop: 90 }, { naam: 'B', kind: 'motor', x: 305, y: 255, kop: 315 }], wijkt: 'B' },
    r4: { achter: 'hoofdneven', wind: 0, boten: [{ naam: 'A', kind: 'motor', x: 92, y: 110, kop: 90 }, { naam: 'B', kind: 'motor', x: 220, y: 250, kop: 0 }], wijkt: 'B' },
    r5: { achter: 'ruim', wind: 0, boten: [{ naam: 'A', kind: 'motor', x: 300, y: 230, kop: 310 }, { naam: 'B', kind: 'spier', x: 95, y: 160, kop: 90 }, { naam: 'C', kind: 'zeil', x: 200, y: 70, kop: 135, zeil: 'bb' }], wijkt: 'A wijkt voor B en C; B wijkt voor C' },
    r6: { achter: 'ruim', wind: 0, boten: [{ naam: 'A', kind: 'zeil', x: 105, y: 225, kop: 50, zeil: 'sb' }, { naam: 'B', kind: 'zeil', x: 315, y: 225, kop: 310, zeil: 'bb' }], wijkt: 'A' },
    r7: { achter: 'ruim', wind: 0, boten: [{ naam: 'A', kind: 'zeil', x: 115, y: 110, kop: 105, zeil: 'sb' }, { naam: 'B', kind: 'zeil', x: 205, y: 255, kop: 50, zeil: 'sb' }], wijkt: 'A' },
    r8: { achter: 'ruim', wind: 0, boten: [{ naam: 'A', kind: 'motor', x: 105, y: 230, kop: 50 }, { naam: 'B', kind: 'motor', x: 320, y: 200, kop: 290 }], wijkt: 'A' },
    r9: { achter: 'ruim', wind: 0, boten: [{ naam: 'A', kind: 'motor', x: 200, y: 255, kop: 0 }, { naam: 'B', kind: 'motor', x: 215, y: 70, kop: 180 }], wijkt: 'beide naar stuurboord' },
  };
  function tekenSchemas() {
    document.querySelectorAll('[data-schema]').forEach((e) => {
      const s = SCHEMAS[e.dataset.schema]; if (!s) return;
      // Uitsnede rond de schepen: zo blijft de tekst op een telefoon leesbaar. Wie wijkt, staat eronder.
      const VX = 48, VY = 8, VW = 316, VH = 284;
      let inner = ACHTER[s.achter]().replace(/<text x="12"/g, `<text x="${VX + 8}"`).replace('y="22"', 'y="28"').replace(' (haven)', '');
      s.boten.forEach((b) => { inner += BT.schip({ ...b, schaal: b.kind === 'groot' ? 1.2 : 1.7 }); });
      inner += BT.wind(VX + VW - 28, 40, s.wind);
      const wie = s.wijkt.length <= 1 ? s.wijkt + ' wijkt' : s.wijkt;
      e.innerHTML = BT.svg(`${VX} ${VY} ${VW} ${VH}`, inner, 'scene', `voorbeeld bij de regel: ${wie}`) + `<span class="wie-wijkt">${wie}</span>`;
    });
  }

  // De vier kardinale tonnen rond een ondiepte.
  function tekenKardinaal() {
    document.querySelectorAll('svg[data-kardinaal]').forEach((e) => {
      const t = (soort, x, y) => `<g transform="translate(${x - 27},${y - 77}) scale(0.9)">${BT.ton(soort).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
      e.innerHTML = `<rect width="300" height="300" fill="${BT.K.water}" rx="10"/>` +
        `<ellipse cx="150" cy="150" rx="52" ry="40" fill="#e8d9a8" stroke="#b08a3e" stroke-dasharray="4 3"/><text x="150" y="155" text-anchor="middle" class="lbl small">ondiepte</text>` +
        t('noord', 150, 96) + t('zuid', 150, 272) + t('oost', 248, 185) + t('west', 52, 185) +
        `<text x="150" y="18" text-anchor="middle" class="lbl">N</text><text x="150" y="294" text-anchor="middle" class="lbl">Z</text>` +
        `<text x="290" y="154" text-anchor="end" class="lbl">O</text><text x="10" y="154" class="lbl">W</text>`;
    });
  }

  /* ---------- Twee zeilboten ---------- */
  const zeilKant = (kop, wind) => {
    const rel = norm(wind - kop);              // waar de wind vandaan komt, gezien vanaf de boeg
    if (Math.abs(rel) < 40) return null;       // in de wind: zo kun je niet zeilen
    return rel > 0 ? 'bb' : 'sb';              // wind van stuurboord: grootzeil over bakboord
  };
  const peiling = (van, naar) => (Math.atan2(naar.x - van.x, -(naar.y - van.y)) * 180) / Math.PI;

  function initZeilboten(root) {
    const stage = $('.stage', root), ctl = $('.controls', root);
    const st = { wind: 0, A: { x: 120, y: 220, kop: 45 }, B: { x: 300, y: 220, kop: 315 } };
    ctl.innerHTML = `
      <label class="ctl"><span class="top">Wind komt van <output data-o="wind"></output></span><input type="range" min="0" max="355" step="5" data-i="wind"></label>
      <label class="ctl"><span class="top">Koers A <output data-o="A"></output></span><input type="range" min="0" max="355" step="5" data-i="A"></label>
      <label class="ctl"><span class="top">Koers B <output data-o="B"></output></span><input type="range" min="0" max="355" step="5" data-i="B"></label>
      <p class="notitie">Sleep de boten om hun plek te veranderen. We gaan uit van gevaar voor aanvaring.</p>
      <div class="readouts"></div>
      <p class="verdict" aria-live="polite"></p>
      <div class="zb-ladder"></div>`;
    const windNaam = (g) => ['noord', 'noordoost', 'oost', 'zuidoost', 'zuid', 'zuidwest', 'west', 'noordwest'][Math.round(((g % 360) + 360) % 360 / 45) % 8];
    const inputs = { wind: $('[data-i="wind"]', ctl), A: $('[data-i="A"]', ctl), B: $('[data-i="B"]', ctl) };
    inputs.wind.value = st.wind; inputs.A.value = st.A.kop; inputs.B.value = st.B.kop;
    Object.entries(inputs).forEach(([k, inp]) => inp.addEventListener('input', () => { if (k === 'wind') st.wind = +inp.value; else st[k].kop = +inp.value; teken(); }));

    function beslis() {
      const zA = zeilKant(st.A.kop, st.wind), zB = zeilKant(st.B.kop, st.wind);
      if (!zA || !zB) return { tekst: `${!zA ? 'A' : 'B'} vaart te hoog aan de wind: zo kun je niet zeilen. Draai die boot verder van de wind af.`, regel: 0 };
      // Oplopen: de ander zit in de heksector (meer dan 22,5° achter dwars) en de koersen lopen ongeveer gelijk.
      const relBA = norm(peiling(st.A, st.B) - st.A.kop), relAB = norm(peiling(st.B, st.A) - st.B.kop);
      const zelfdeKant = Math.abs(norm(st.A.kop - st.B.kop)) < 67.5;
      if (zelfdeKant && Math.abs(relBA) > 112.5) return { regel: 1, wijkt: 'B', tekst: 'B komt van achteren (in de heksector van A): B is de oploper.' };
      if (zelfdeKant && Math.abs(relAB) > 112.5) return { regel: 1, wijkt: 'A', tekst: 'A komt van achteren (in de heksector van B): A is de oploper.' };
      if (zA !== zB) { const w = zA === 'sb' ? 'A' : 'B'; return { regel: 6, wijkt: w, tekst: `${w} heeft het grootzeil over stuurboord.` }; }
      const u = { x: Math.sin(st.wind * Math.PI / 180), y: -Math.cos(st.wind * Math.PI / 180) };
      const pA = st.A.x * u.x + st.A.y * u.y, pB = st.B.x * u.x + st.B.y * u.y;
      if (Math.abs(pA - pB) < 8) return { regel: 0, tekst: 'Beide zeilen aan dezelfde kant, en de boten liggen even ver aan loef. Sleep er één wat meer naar de wind toe.' };
      const w = pA > pB ? 'A' : 'B';
      return { regel: 7, wijkt: w, tekst: `Beide grootzeilen staan over ${zA === 'sb' ? 'stuurboord' : 'bakboord'}. ${w} ligt aan loef (dichter bij de wind).` };
    }
    function teken() {
      const zA = zeilKant(st.A.kop, st.wind), zB = zeilKant(st.B.kop, st.wind);
      let inner = ACHTER.ruim();
      inner += BT.schip({ kind: 'zeil', x: st.A.x, y: st.A.y, kop: st.A.kop, zeil: zA, naam: 'A', schaal: 1.5 });
      inner += BT.schip({ kind: 'zeil', x: st.B.x, y: st.B.y, kop: st.B.kop, zeil: zB, naam: 'B', schaal: 1.5 });
      inner += BT.wind(W - 40, 46, st.wind);
      stage.innerHTML = BT.svg(`0 0 ${W} ${H}`, inner, 'scene drag', 'twee zeilboten');
      $('[data-o="wind"]', ctl).textContent = windNaam(st.wind);
      $('[data-o="A"]', ctl).textContent = `${st.A.kop}°`; $('[data-o="B"]', ctl).textContent = `${st.B.kop}°`;
      const kant = (z) => (z ? `grootzeil over ${z === 'sb' ? 'stuurboord' : 'bakboord'}` : 'in de wind');
      $('.readouts', ctl).innerHTML = `<div class="readout"><span>A</span><b>${kant(zA)}</b></div><div class="readout"><span>B</span><b>${kant(zB)}</b></div>`;
      const b = beslis();
      $('.verdict', ctl).innerHTML = b.regel ? `${b.wijkt} wijkt · regel ${b.regel}` : '';
      $('.verdict', ctl).className = 'verdict';
      $('.zb-ladder', ctl).innerHTML = `<p>${b.tekst}</p>` + (b.regel ? ladder(b.regel, `${b.wijkt} wijkt`) : '');
    }
    // Slepen herbouwt de SVG; daarom houden we de sleep op de stage bij.
    let actief = null;
    stage.addEventListener('pointerdown', (e) => {
      const s = $('svg', stage); const r = s.getBoundingClientRect();
      const p = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
      const d = (b) => Math.hypot(p.x - b.x, p.y - b.y);
      const n = d(st.A) < d(st.B) ? 'A' : 'B';
      if (d(st[n]) < 40) { actief = n; stage.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!actief) return;
      const s = $('svg', stage); const r = s.getBoundingClientRect();
      st[actief].x = Math.max(30, Math.min(W - 30, (e.clientX - r.left) * W / r.width));
      st[actief].y = Math.max(40, Math.min(H - 25, (e.clientY - r.top) * H / r.height));
      teken();
    });
    stage.addEventListener('pointerup', () => { actief = null; });
    stage.addEventListener('pointercancel', () => { actief = null; });
    teken();
  }

  /* ---------- Lichten 's nachts ---------- */
  const LICHT_SOORTEN = ['klein-zeil', 'klein-zeil-top', 'zeil-klein7', 'klein-motor', 'klein-motor-rond', 'open-motor', 'spierkracht', 'groot-motor', 'groot-motor-110', 'groot-zeil', 'snel', 'gevaarlijk', 'slepend', 'pont-niet', 'pont-vrij', 'anker-klein', 'anker-groot'];
  const OEFEN_SOORTEN = ['klein-zeil', 'klein-motor', 'groot-zeil', 'snel', 'pont-niet', 'pont-vrij', 'anker-groot', 'gevaarlijk', 'slepend'];
  const RONDOM = new Set(['zeil-klein7', 'open-motor', 'spierkracht', 'pont-niet', 'anker-klein', 'anker-groot']);
  const KLEUR_NAAM = { w: 'wit', r: 'rood', g: 'groen', y: 'geel', b: 'blauw' };
  function koersUitHoek(hoek) {
    const a = norm(hoek);
    if (Math.abs(a) <= 3) return { k: 'recht', tekst: 'Hij komt recht op je af (tegengestelde koers).' };
    if (Math.abs(a) >= 112.5) return { k: 'hek', tekst: 'Je kijkt tegen zijn achterkant: hij vaart van je af. Nadert hij toch? Dan loop jij hem op.' };
    if (a > 0) return { k: 'sb', tekst: 'Je ziet zijn stuurboordzijde (groen): hij vaart van links naar rechts voor je langs. Kruisende koers.' };
    return { k: 'bb', tekst: 'Je ziet zijn bakboordzijde (rood): hij vaart van rechts naar links voor je langs. Kruisende koers.' };
  }
  function beschrijf(soort, hoek) {
    const vis = BT.zichtbaar(soort, hoek);
    if (!vis.length) return 'niets';
    const sec = { top: 'toplicht', hek: 'heklicht', sb: 'groen boordlicht', bb: 'rood boordlicht', rond: 'rondom' };
    return vis.map((l) => (l.s === 'rond' ? `${KLEUR_NAAM[l.k]} rondom${l.flits ? ' (flikkert)' : ''}` : l.s === 'hek' && l.k === 'y' ? 'geel heklicht' : sec[l.s])).join(', ');
  }
  function initLichten(root) {
    const stage = $('.stage', root), ctl = $('.controls', root);
    const st = { soort: 'klein-zeil', koers: 180, oefen: false, vraag: null };
    stage.innerHTML = `<div class="licht-duo"><div class="boven"></div><div class="nacht"></div></div>`;
    ctl.innerHTML = `
      <div class="seg" data-v="modus"><button aria-pressed="true">Verkennen</button><button>Oefenen</button></div>
      <div class="verken">
        <label class="ctl"><span class="top">Soort schip</span><select data-i="soort">${LICHT_SOORTEN.map((k) => `<option value="${k}">${BT.SCHEPEN[k].naam}</option>`).join('')}</select></label>
        <label class="ctl"><span class="top">Draai het schip <output data-o="koers"></output></span><input type="range" min="0" max="355" step="5" data-i="koers"></label>
        <div class="readouts"></div>
        <p class="koers-tekst"></p>
      </div>
      <div class="oefen" hidden>
        <p><b>Wat zie je hier?</b> Kijk alleen naar de lichten.</p>
        <div class="oefen-soort"><b>a. Wat voor schip?</b><div class="seg kolom" data-v="schip"></div></div>
        <p class="geen-soort notitie" hidden>Van deze kant kun je aan de lichten niet zien wat voor schip het is (van achteren zie je bijvoorbeeld alleen het heklicht). Kijk alleen naar de koers.</p>
        <div class="oefen-koers"><b>b. Welke kant zie je?</b><div class="seg kolom" data-v="kant">
          <button data-k="recht">Hij komt recht op je af</button><button data-k="sb">Ik zie zijn stuurboordzijde</button><button data-k="bb">Ik zie zijn bakboordzijde</button><button data-k="hek">Ik zie zijn achterkant</button></div></div>
        <div class="btns"><button class="btn" data-a="check">Controleer</button><button class="btn secondary" data-a="nieuw">Nieuw schip</button></div>
        <div class="feedback"></div>
      </div>`;
    const sel = $('[data-i="soort"]', ctl), rng = $('[data-i="koers"]', ctl);
    sel.value = st.soort; rng.value = st.koers;
    sel.addEventListener('input', () => { st.soort = sel.value; teken(); });
    rng.addEventListener('input', () => { st.koers = +rng.value; teken(); });
    const modus = $('[data-v="modus"]', ctl).querySelectorAll('button');
    modus.forEach((b, i) => b.addEventListener('click', () => {
      modus.forEach((x, j) => x.setAttribute('aria-pressed', i === j ? 'true' : 'false'));
      st.oefen = i === 1;
      $('.verken', ctl).hidden = st.oefen; $('.oefen', ctl).hidden = !st.oefen;
      if (st.oefen) nieuweVraag(); else teken();
    }));

    // Bovenaanzicht: jij onderaan, het schip in het midden. Koers = waar het schip heen vaart (0 = van je af, naar boven).
    function boven(soort, koers) {
      const S = 300, c = 135;
      const s = BT.sectorBeeld(soort, { maat: 220, labels: false, achtergrond: false }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
      return BT.svg(`0 0 ${S} ${S}`,
        `<rect width="${S}" height="${S}" fill="${BT.K.water}" rx="12"/>` +
        `<line x1="${S / 2}" y1="${c}" x2="${S / 2}" y2="${S - 26}" stroke="${BT.K.lijn}" stroke-dasharray="4 4"/>` +
        `<g transform="translate(${S / 2 - 110},${c - 110}) rotate(${koers},110,110)">${s}</g>` +
        `<circle cx="${S / 2}" cy="${S - 22}" r="7" fill="#6a3fb5"/><text x="${S / 2 + 12}" y="${S - 16}" class="lbl small">jij kijkt</text>`,
        'licht-boven', 'bovenaanzicht');
    }
    function teken() {
      const hoek = 180 - st.koers;   // waar jij staat, gezien vanaf zijn boeg
      $('.boven', stage).innerHTML = boven(st.soort, st.koers);
      $('.nacht', stage).innerHTML = BT.nachtBeeld(st.soort, hoek, { silhouet: true }) + '<p class="onder">Wat jij ziet</p>';
      $('[data-o="koers"]', ctl).textContent = `${st.koers}°`;
      $('.readouts', ctl).innerHTML = `<div class="readout"><span>Je ziet</span><b>${beschrijf(st.soort, hoek)}</b></div>`;
      $('.koers-tekst', ctl).textContent = RONDOM.has(st.soort) ? 'Dit schip voert alleen lichten die rondom schijnen: aan de lichten zie je niet welke kant hij op vaart.' : koersUitHoek(hoek).tekst;
    }
    // Wat je ziet, als vergelijkbare tekst: twee soorten met dezelfde tekst zijn vanaf hier niet te onderscheiden.
    const zelfde = (a, b, hoek) => beschrijf(a, hoek) === beschrijf(b, hoek);
    function nieuweVraag() {
      const soort = kies(OEFEN_SOORTEN);
      const k = RONDOM.has(soort) ? null : kies(['recht', 'sb', 'bb', 'hek']);
      const hoek = k === 'recht' ? 0 : k === 'sb' ? 25 + Math.random() * 70 : k === 'bb' ? -(25 + Math.random() * 70) : k === 'hek' ? 135 + Math.random() * 90 : Math.random() * 360;
      // Lijkt een ander schip van hieruit precies hetzelfde (bijvoorbeeld alleen een heklicht)? Dan vragen we niet naar de soort.
      const tweeling = OEFEN_SOORTEN.filter((x) => x !== soort && zelfde(x, soort, hoek));
      const vraagSoort = tweeling.length === 0;
      const opties = schud([soort, ...schud(OEFEN_SOORTEN.filter((x) => x !== soort && !zelfde(x, soort, hoek))).slice(0, 3)]);
      st.vraag = { soort, k, hoek, vraagSoort, keuzeS: vraagSoort ? null : soort, keuzeK: null };
      $('.boven', stage).innerHTML = `<div class="verborgen">Het bovenaanzicht is verborgen tijdens het oefenen.</div>`;
      $('.nacht', stage).innerHTML = BT.nachtBeeld(soort, hoek) + '<p class="onder">Wat jij ziet</p>';
      const segS = $('[data-v="schip"]', ctl);
      $('.oefen-soort', ctl).hidden = !vraagSoort;
      $('.geen-soort', ctl).hidden = vraagSoort;
      segS.innerHTML = opties.map((o) => `<button data-s="${o}">${BT.SCHEPEN[o].naam}</button>`).join('');
      segS.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { st.vraag.keuzeS = b.dataset.s; segS.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); }));
      $('.oefen-koers', ctl).hidden = !k;
      $('[data-v="kant"]', ctl).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      $('.feedback', ctl).innerHTML = '';
    }
    $('[data-v="kant"]', ctl).querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      st.vraag.keuzeK = b.dataset.k;
      $('[data-v="kant"]', ctl).querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    }));
    $('[data-a="nieuw"]', ctl).addEventListener('click', nieuweVraag);
    $('[data-a="check"]', ctl).addEventListener('click', () => {
      const v = st.vraag;
      if (!v.keuzeS || (v.k && !v.keuzeK)) { $('.feedback', ctl).innerHTML = '<p class="verdict">Beantwoord eerst alle vragen.</p>'; return; }
      const okS = v.keuzeS === v.soort, okK = !v.k || v.keuzeK === v.k;
      $('.boven', stage).innerHTML = boven(v.soort, 180 - v.hoek);
      $('.feedback', ctl).innerHTML =
        (v.vraagSoort ? `<p class="verdict ${okS ? 'good' : 'bad'}">a. ${okS ? 'Goed' : 'Niet goed'}: een ${BT.SCHEPEN[v.soort].naam}.</p>` : `<p>Het was een ${BT.SCHEPEN[v.soort].naam}.</p>`) +
        (v.k ? `<p class="verdict ${okK ? 'good' : 'bad'}">b. ${okK ? 'Goed' : 'Niet goed'}. ${koersUitHoek(v.hoek).tekst}</p>` : '') +
        `<p class="notitie">Je ziet: ${beschrijf(v.soort, v.hoek)}.</p>`;
    });
    teken();
  }

  /* ---------- Geluidsseinen ---------- */
  // K = kort (1 s), L = lang (4 s), Z = zeer kort (¼ s). Tussen twee stoten 1 s.
  const SEINEN = [
    { code: 'L', naam: 'Attentie', klein: true },
    { code: 'K', naam: 'Ik ga naar stuurboord', klein: true },
    { code: 'KK', naam: 'Ik ga naar bakboord', klein: true },
    { code: 'KKK', naam: 'Ik sla achteruit', klein: true },
    { code: 'KKKK', naam: 'Ik kan niet manoeuvreren', klein: true },
    { code: 'ZZZZZZZZ', naam: 'Er dreigt gevaar voor aanvaring', klein: true },
    { code: 'KL KL', naam: 'Blijf weg (in werkelijkheid minstens 15 minuten herhaald)', klein: true },
    { code: 'LLL', naam: 'Noodsein (reeks lange stoten)', klein: true },
    { code: 'LKL', naam: 'Verzoek om een brug of sluis te bedienen', klein: true },
    { code: 'LK', naam: 'Ik keer over stuurboord (groot schip)', klein: false },
    { code: 'LKK', naam: 'Ik keer over bakboord (groot schip)', klein: false },
  ];
  const DUUR = { K: 1, L: 4, Z: 0.25 };
  let audio = null;
  function speel(code, lamp, klaar) {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; }
    const stoten = code.replace(/ /g, '').split('');
    let t = 0;
    const plan = stoten.map((s) => { const start = t; t += DUUR[s] + (s === 'Z' ? 0.25 : 1); return { start, duur: DUUR[s] }; });
    if (audio) {
      if (audio.state === 'suspended') audio.resume();
      const nu = audio.currentTime + 0.05;
      plan.forEach(({ start, duur }) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sawtooth'; o.frequency.value = 220;
        g.gain.setValueAtTime(0, nu + start);
        g.gain.linearRampToValueAtTime(0.18, nu + start + 0.03);
        g.gain.setValueAtTime(0.18, nu + start + duur - 0.04);
        g.gain.linearRampToValueAtTime(0, nu + start + duur);
        o.connect(g).connect(audio.destination);
        o.start(nu + start); o.stop(nu + start + duur + 0.05);
      });
    }
    if (lamp) plan.forEach(({ start, duur }) => {
      setTimeout(() => lamp.classList.add('aan'), start * 1000);
      setTimeout(() => lamp.classList.remove('aan'), (start + duur) * 1000);
    });
    if (klaar) setTimeout(klaar, t * 1000);
    return t;
  }
  const blokjes = (code) => `<span class="blokjes">${code.split('').map((c) => (c === ' ' ? '<i class="spatie"></i>' : `<i class="b-${c}"></i>`)).join('')}</span>`;
  function initGeluid(root) {
    const lijst = $('.sein-lijst', root), oefen = $('.sein-oefen', root);
    lijst.innerHTML = SEINEN.map((s, i) => `<li${s.klein ? '' : ' class="groot"'}><button class="play" data-i="${i}" aria-label="Speel ${s.naam}">▶</button>${blokjes(s.code)}<span class="naam">${s.naam}</span></li>`).join('');
    const lamp = $('.lamp', root);
    let bezig = false;
    lijst.querySelectorAll('.play').forEach((b) => b.addEventListener('click', () => {
      if (bezig) return; bezig = true; b.classList.add('speelt');
      speel(SEINEN[+b.dataset.i].code, lamp, () => { bezig = false; b.classList.remove('speelt'); });
    }));
    let vraag = null;
    function nieuw() {
      const set = SEINEN.slice(0, 9);
      const s = kies(set);
      vraag = { s, opties: schud([s, ...schud(set.filter((x) => x !== s)).slice(0, 3)]) };
      oefen.querySelector('.opties').innerHTML = vraag.opties.map((o) => `<button>${o.naam.replace(/ \(.*\)$/, '')}</button>`).join('');
      oefen.querySelector('.feedback').innerHTML = '';
      oefen.querySelectorAll('.opties button').forEach((b, i) => b.addEventListener('click', () => {
        const ok = vraag.opties[i] === vraag.s;
        oefen.querySelector('.feedback').innerHTML = `<p class="verdict ${ok ? 'good' : 'bad'}">${ok ? 'Goed.' : 'Niet goed.'} Dit was: ${vraag.s.naam} ${blokjes(vraag.s.code)}</p>`;
      }));
    }
    oefen.querySelector('[data-a="speel"]').addEventListener('click', () => { if (!vraag) nieuw(); if (!bezig) { bezig = true; speel(vraag.s.code, lamp, () => { bezig = false; }); } });
    oefen.querySelector('[data-a="nieuw"]').addEventListener('click', () => { nieuw(); if (!bezig) { bezig = true; speel(vraag.s.code, lamp, () => { bezig = false; }); } });
    nieuw();
  }

  /* ---------- Brug en sluis ---------- */
  const OPENINGEN = () => {
    const Wb = 420, Hb = 210;
    let inner = `<rect width="${Wb}" height="${Hb}" fill="#eef6fb"/><rect y="160" width="${Wb}" height="50" fill="${BT.K.water}"/>` +
      `<rect x="6" y="40" width="408" height="22" fill="#a7a29a" stroke="${BT.K.lijn}"/>` +
      [6, 136, 270, 400].map((x) => `<rect x="${x}" y="62" width="14" height="110" fill="#c9c2b4" stroke="${BT.K.lijn}"/>`).join('');
    const pos = [78, 210, 342];
    const borden = ['A.1', 'D.1b', 'D.1a'];
    pos.forEach((x, i) => { inner += `<g transform="translate(${x - 22},66) scale(0.44)">${BT.BORDEN[borden[i]]()}</g>` + `<text x="${x}" y="150" text-anchor="middle" class="lbl">${['links', 'midden', 'rechts'][i]}</text>`; });
    inner += `<text x="210" y="200" text-anchor="middle" class="lbl small">vaste brug met drie openingen</text>`;
    return BT.svg(`0 0 ${Wb} ${Hb}`, inner, 'tk-brug', 'vaste brug met drie openingen');
  };
  const BRUG_STAPPEN = [
    { tekening: () => BT.brug({ ...BT.BRUG.rood, bord: 'C.2', hoogte: '2,50' }), info: 'Je vaart met een kielboot (mast ± 7 m) naar een gesloten beweegbare brug.',
      vraag: 'Er brandt één rood licht. Wat doe je?', opties: ['Doorvaren: het is maar één licht', 'Op afstand wachten; zo nodig één lange, één korte en één lange stoot geven', 'Alvast langzaam de opening in varen'], goed: 1,
      uitleg: 'Rood: doorvaren verboden. Je mast past ook niet onder de 2,50 m. Wacht op ruime afstand; geef zo nodig het sein lang-kort-lang om de brug te laten bedienen. Herhaal het niet als de brugwachter laat merken dat hij je gezien heeft.' },
    { tekening: () => BT.brug({ ...BT.BRUG.roodgroen, bord: 'C.2', hoogte: '2,50' }), info: 'Dezelfde brug, even later.',
      vraag: 'Nu brandt rood boven groen. Wat doe je?', opties: ['Doorvaren: er brandt groen', 'Klaarmaken om door te varen, maar nog wachten', 'Omdraaien: de brug is buiten bedrijf'], goed: 1,
      uitleg: 'Rood en groen samen: doorvaren is nog verboden, maar wordt zo toegestaan. De brug gaat open. Maak je klaar.' },
    { tekening: () => BT.brug({ ...BT.BRUG.groen }), info: 'De brug is open.',
      vraag: 'Er brandt groen. Wat doe je?', opties: ['Doorvaren, vlot en aan stuurboordkant', 'Wachten tot het rode licht weer aangaat', 'Eerst een lange stoot geven en wachten op antwoord'], goed: 0,
      uitleg: 'Groen: doorvaren toegestaan. Doe het vlot, zodat de brug niet langer open hoeft dan nodig.' },
    { tekening: () => BT.brug({ ...BT.BRUG.dubbelrood }), info: 'Een andere beweegbare brug.',
      vraag: 'Er branden twee rode lichten boven elkaar. Wat betekent dit?', opties: ['Wachten, de brug gaat zo open', 'Doorvaart verboden: de brug is buiten bedrijf en wordt niet bediend', 'Alleen kleine schepen mogen door'], goed: 1,
      uitleg: 'Dubbel rood: de brug is buiten bedrijf. Wachten op opening heeft geen zin: zoek een andere route, of wacht tot de brug weer wordt bediend. Past je boot eronder? Dan nog steeds niet: dubbel rood betekent doorvaart verboden.' },
    { tekening: () => BT.brug({ ...BT.BRUG.geel1, bord: 'C.2', hoogte: '3,20' }), info: 'Je vaart nu met de motorsloep (hoogte 1,5 m). De brug is dicht. Naast de opening brandt rood, in de opening één geel licht.',
      vraag: 'Mag je door?', opties: ['Nee, er brandt rood', 'Ja, onder de gesloten brug door; er kan ook verkeer van de andere kant komen', 'Ja, en van de andere kant mag niemand komen'], goed: 1,
      uitleg: 'Eén geel licht in de opening: doorvaren onder de gesloten brug mag voor wie eronder past. Tegenliggers kunnen er ook komen. Bij twee gele lichten is verkeer van de andere kant verboden. De sloep (1,5 m) past onder de 3,20 m.' },
    { tekening: () => BT.brug({ ...BT.BRUG.geel1, bord: 'C.2', hoogte: '3,20' }), info: 'Dezelfde brug, maar nu met de kielboot (mast ± 7 m).',
      vraag: 'Mag je door?', opties: ['Ja, er brandt geel', 'Nee: je mast past niet onder 3,20 m; wachten tot de brug opengaat', 'Ja, als je snel genoeg vaart'], goed: 1,
      uitleg: 'Geel geldt alleen voor schepen die onder de gesloten brug passen. Kijk altijd naar de doorvaarthoogte: het bord met de zwarte driehoek bovenin, of de hoogteschaal.' },
    { tekening: OPENINGEN, info: 'Een vaste brug met drie openingen. Je mast past onder alle drie.',
      vraag: 'Welke opening kies je?', opties: ['Links (rood-wit-rood bord)', 'Midden (twee gele ruiten)', 'Rechts (één gele ruit)'], goed: 1,
      uitleg: 'Rood-wit-rood: verboden doorvaartopening. Eén gele ruit: aanbevolen opening, maar er kan verkeer van de andere kant komen. Twee gele ruiten: aanbevolen, en van de andere kant mag niemand komen. Kies dus de opening met twee ruiten.' },
    { tekening: () => BT.brug({ ...BT.BRUG['sluis-rood'] }), info: 'Je nadert een sluis en wilt erin.',
      vraag: 'Er brandt rood. Wat doe je?', opties: ['Wachten buiten de sluis', 'Invaren: de deuren staan bijna open', 'Drie korte stoten geven'], goed: 0,
      uitleg: 'Rood: invaren verboden. Wacht buiten de sluis, aan de kant en uit de weg van uitvarend verkeer.' },
    { tekening: () => BT.brug({ ...BT.BRUG['sluis-roodgroen'] }), info: 'Dezelfde sluis.',
      vraag: 'Nu brandt rood boven groen. Wat doe je?', opties: ['Invaren', 'Klaarmaken: zo meteen mag je invaren', 'Wegvaren: de sluis is buiten bedrijf'], goed: 1,
      uitleg: 'Rood met groen: invaren nog verboden, maar zo toegestaan. Maak lijnen en stootwillen klaar.' },
    { tekening: () => BT.brug({ ...BT.BRUG['sluis-groen'] }), info: 'Dezelfde sluis.',
      vraag: 'Er brandt groen. Wat doe je?', opties: ['Invaren', 'Wachten op een geluidssein van de sluiswachter', 'Wachten tot alle andere schepen erin zijn'], goed: 0,
      uitleg: 'Groen: invaren toegestaan. Volg de aanwijzingen van de sluiswachter.' },
    { tekening: () => BT.brug({ ...BT.BRUG['sluis-dubbelgroen'] }), info: 'Een andere sluis. Beide deuren staan open.',
      vraag: 'Er branden twee groene lichten boven elkaar. Wat betekent dit?', opties: ['Sluis buiten bedrijf, maar hij staat open: doorvaren mag', 'Invaren verboden', 'Alleen grote schepen mogen door'], goed: 0,
      uitleg: 'Dubbel groen: de sluis is buiten bedrijf, maar staat open. Doorvaren is toegestaan. (Dubbel rood: buiten bedrijf, invaren verboden.)' },
  ];
  function initBrug(root) {
    const stage = $('.stage', root), ctl = $('.controls', root);
    let i = 0, goed = 0, beantwoord = false;
    function toon() {
      const s = BRUG_STAPPEN[i];
      stage.innerHTML = s.tekening();
      ctl.innerHTML = `<div class="teller">Moment ${i + 1} van ${BRUG_STAPPEN.length} · ${goed} goed</div><p>${s.info}</p><p><b>${s.vraag}</b></p>` +
        `<div class="seg kolom">${s.opties.map((o) => `<button>${o}</button>`).join('')}</div><div class="feedback"></div>` +
        `<div class="btns"><button class="btn secondary" data-a="volgende">${i + 1 < BRUG_STAPPEN.length ? 'Volgende moment' : 'Opnieuw beginnen'}</button></div>`;
      beantwoord = false;
      ctl.querySelectorAll('.seg button').forEach((b, j) => b.addEventListener('click', () => {
        const ok = j === s.goed;
        if (!beantwoord && ok) goed++;
        beantwoord = true;
        ctl.querySelectorAll('.seg button').forEach((x, k) => { x.setAttribute('aria-pressed', k === j ? 'true' : 'false'); x.classList.toggle('juist', k === s.goed); });
        $('.feedback', ctl).innerHTML = `<p class="verdict ${ok ? 'good' : 'bad'}">${ok ? 'Goed.' : 'Niet goed.'}</p><p>${s.uitleg}</p>`;
        $('.teller', ctl).textContent = `Moment ${i + 1} van ${BRUG_STAPPEN.length} · ${goed} goed`;
      }));
      $('[data-a="volgende"]', ctl).addEventListener('click', () => { i = (i + 1) % BRUG_STAPPEN.length; if (i === 0) goed = 0; toon(); });
    }
    toon();
  }

  /* ---------- Dagtocht ---------- */
  const DT_BORDEN = [
    { code: 'A.4', betekenis: 'Ontmoeten en voorbijvaren verboden', doen: 'In het kanaal mag je geen tegenligger passeren. Kijk voor je het kanaal in vaart of het vrij is, en wacht anders.' },
    { code: 'A.2', betekenis: 'Oplopen (inhalen) verboden', doen: 'In het kanaal mag je niemand inhalen. Blijf achter een langzamer schip.' },
    { code: 'A.9', betekenis: 'Verboden hinderlijke waterbeweging (golfslag) te veroorzaken', doen: 'Vaar langzaam, zodat je geen golven maakt die schepen of oevers hinderen.' },
    { code: 'B.6', betekenis: 'Maximumsnelheid (hier 9 km/u)', doen: 'Je mag niet sneller dan 9 km/u door het water varen.' },
    { code: 'A.15', betekenis: 'Verboden voor zeilschepen', doen: 'Zeilend mag je hier niet in. Zeilen strijken en op de motor (dan ben je een motorschip), of een andere route.' },
    { code: 'E.zeil', betekenis: 'Zeilschepen toegestaan', doen: 'Je mag hier zeilen. Zo\'n bord staat er alleen als het verderop weer verboden is, of verder terug verboden was.' },
  ];
  const DT_BRUGGEN = [
    { soort: 'rood', goed: 2, tekst: 'Eén rood licht: doorvaren verboden. Je mast (± 7 m) past niet onder 2,50 m. Wacht op afstand tot de brug opengaat; zo nodig lang-kort-lang geven.', hoogte: '2,50' },
    { soort: 'roodgroen', goed: 1, tekst: 'Rood met groen: nu nog verboden, zo toegestaan. Maak je klaar, maar vaar pas als groen alleen brandt.', hoogte: '2,50' },
    { soort: 'groen', goed: 0, tekst: 'Groen: doorvaren toegestaan. Vlot doorvaren.', hoogte: '2,50' },
    { soort: 'dubbelrood', goed: 3, tekst: 'Dubbel rood: de brug is buiten bedrijf. Doorvaart verboden; hij gaat niet open.', hoogte: '2,50' },
    { soort: 'vast', goed: 0, tekst: 'Vaste brug met een doorvaarthoogte van 12 m: je mast past eronder. Twee gele ruiten: aanbevolen opening, en verkeer van de andere kant mag hier niet door.', hoogte: '12' },
  ];
  const DT_BRUG_OPTIES = ['Ja, doorvaren', 'Nog niet: klaarmaken, de brug gaat zo open', 'Nee: wachten tot de brug opengaat', 'Nee: de brug is buiten bedrijf'];
  const KARD = {
    noord: { kant: 'noord', dx: 0, dy: -46 }, zuid: { kant: 'zuid', dx: 0, dy: 46 },
    oost: { kant: 'oost', dx: 50, dy: 0 }, west: { kant: 'west', dx: -50, dy: 0 },
  };
  function initDagtocht(root) {
    const stage = $('.stage', root), ctl = $('.controls', root);
    const MW = 820, MH = 380;
    const KANAAL = { x1: 110, x2: 520, y1: 140, y2: 240 }, BRUGX = 300, OND = { x: 640, y: 155 }, X = { x: 780, y: 100 };
    const tonPos = (n) => {
      // oneven boven (groen), even onder (rood); nummers lopen op naar de haven (de bron)
      const xs = { 1: 490, 3: 420, 5: 210, 2: 470, 4: 400, 6: 190 };
      return { x: xs[n], y: n % 2 ? KANAAL.y1 + 18 : KANAAL.y2 - 12 };
    };
    // Op een telefoon zie je alleen het stuk kaart rond de boot; het schuift mee met de tocht.
    const RAAM = { w: 340, y: 28, h: 328 };
    let tocht = null, raamX = null, loopt = 0;
    const smal = () => !!stage.clientWidth && stage.clientWidth < 560;
    function zetRaam(x) {
      const s = $('svg', stage); if (!s) return;
      s.setAttribute('viewBox', x === null ? `0 0 ${MW} ${MH}` : `${x.toFixed(1)} ${RAAM.y} ${RAAM.w} ${RAAM.h}`);
      $('.dt-noord', s).setAttribute('transform', x === null ? 'translate(40,50)' : `translate(${(x + 24).toFixed(1)},${RAAM.y + 30})`);
    }
    function schuif(direct) {
      cancelAnimationFrame(loopt);
      if (!smal()) { raamX = null; zetRaam(null); return; }
      const p = bootPlek(), naar = Math.max(0, Math.min(MW - RAAM.w, tocht.stap < 4 && tocht.stappen[tocht.stap] === 'kard' ? MW : p.x - (Math.sin(p.kop * Math.PI / 180) > 0 ? 110 : RAAM.w - 110)));
      const van = raamX;
      if (direct || van === null || matchMedia('(prefers-reduced-motion: reduce)').matches) { raamX = naar; zetRaam(naar); return; }
      zetRaam(van);
      const t0 = performance.now();
      const stapje = (nu) => {
        const u = Math.min(1, Math.max(0, (nu - t0) / 700)), k = u * u * (3 - 2 * u);
        raamX = van + (naar - van) * k; zetRaam(raamX);
        if (u < 1) loopt = requestAnimationFrame(stapje);
      };
      loopt = requestAnimationFrame(stapje);
    }
    function nieuweTocht(richting) {
      const kard = kies(Object.keys(KARD));
      tocht = {
        richting: richting || (tocht ? tocht.richting : 'heen'),
        bord: kies(DT_BORDEN), brug: kies(DT_BRUGGEN), kard, ton: 1 + Math.floor(Math.random() * 6),
        stap: 0, goed: 0, antwoorden: [],
      };
      tocht.stappen = tocht.richting === 'heen' ? ['bord', 'ton', 'brug', 'kard'] : ['kard', 'bord', 'brug', 'ton'];
      toon();
    }
    // jouw boot bij de huidige stap
    function bootPlek() {
      const t = tocht;
      const plek = (stap) => {
        if (stap === 'bord') return t.richting === 'heen' ? { x: KANAAL.x1 - 10, y: 190, kop: 90 } : { x: KANAAL.x2 + 22, y: 190, kop: 270 };
        if (stap === 'ton') { const p = tonPos(t.ton); return { x: p.x + (t.richting === 'heen' ? -45 : 45), y: 190, kop: t.richting === 'heen' ? 90 : 270 }; }
        if (stap === 'brug') return { x: BRUGX + (t.richting === 'heen' ? -40 : 40), y: 190, kop: t.richting === 'heen' ? 90 : 270 };
        if (stap === 'kard') return t.richting === 'heen' ? { x: 546, y: 184, kop: 72 } : { x: 722, y: 126, kop: 252 };
        return { x: 60, y: 190, kop: 90 };
      };
      return t.stap >= 4 ? (t.richting === 'heen' ? { x: X.x - 70, y: X.y + 12, kop: 80 } : { x: 70, y: 190, kop: 270 }) : plek(t.stappen[t.stap]);
    }
    function kaart() {
      const t = tocht, k = KARD[t.kard];
      let s = `<rect width="${MW}" height="${MH}" fill="${BT.K.land}"/>`;
      s += `<path d="M520,20 Q700,0 810,30 L815,360 Q680,380 520,350 Z" fill="${BT.K.water}"/>`;
      s += `<rect x="${KANAAL.x1}" y="${KANAAL.y1}" width="${KANAAL.x2 - KANAAL.x1 + 4}" height="${KANAAL.y2 - KANAAL.y1}" fill="${BT.K.water}"/>`;
      s += `<rect x="10" y="110" width="110" height="160" rx="8" fill="${BT.K.water}"/><text x="65" y="290" text-anchor="middle" class="lbl">HAVEN</text>`;
      s += `<text x="360" y="${KANAAL.y2 + 22}" text-anchor="middle" class="lbl small">kanaal</text><text x="700" y="345" class="lbl">MEER</text>`;
      s += `<ellipse cx="${X.x}" cy="${X.y}" rx="26" ry="18" fill="#e8d9a8" stroke="${BT.K.lijn}"/><text x="${X.x}" y="${X.y + 5}" text-anchor="middle" class="lbl">X</text>`;
      s += `<ellipse cx="${OND.x}" cy="${OND.y}" rx="34" ry="26" fill="#e8d9a8" fill-opacity="0.75" stroke="#b08a3e" stroke-dasharray="4 3"/><text x="${OND.x}" y="${OND.y + 4}" text-anchor="middle" class="lbl small">ondiepte</text>`;
      s += `<rect x="${BRUGX - 8}" y="${KANAAL.y1 - 14}" width="16" height="${KANAAL.y2 - KANAAL.y1 + 28}" fill="#7d8597" stroke="${BT.K.lijn}"/><text x="${BRUGX}" y="${KANAAL.y1 - 20}" text-anchor="middle" class="lbl small">brug</text>`;
      [1, 2, 3, 4, 5, 6].forEach((n) => {
        const p = tonPos(n);
        s += `<g transform="translate(${p.x - 12},${p.y - 28}) scale(0.4)">${BT.ton(n % 2 ? 'groen' : 'rood').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
        s += `<text x="${p.x + 12}" y="${p.y + (n % 2 ? -8 : 16)}" class="lbl small">${n}</text>`;
      });
      s += `<g transform="translate(${OND.x + k.dx - 10},${OND.y + k.dy - 30}) scale(0.34)">${BT.ton(t.kard).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
      // bord bij het begin van het kanaal, gezien vanuit je vaarrichting
      const bx = t.richting === 'heen' ? KANAAL.x1 + 18 : KANAAL.x2 - 10;
      s += `<g transform="translate(${bx - 18},${KANAAL.y1 - 52}) scale(0.4)">${BT.BORDEN[t.bord.code]()
        .replace(/<text[^>]*>km\/u<\/text>/, '').replace('y="60" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34"', 'y="71" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="58"')}</g>`;
      // noordpijl
      s += `<g class="dt-noord" transform="translate(40,50)"><path d="M0,-22 L8,6 L0,0 L-8,6 Z" fill="${BT.K.lijn}"/><text x="0" y="22" text-anchor="middle" class="lbl small">N</text></g>`;
      const p = bootPlek();
      s += BT.schip({ kind: 'zeil', x: p.x, y: p.y, kop: p.kop, zeil: 'bb', naam: 'jij', schaal: 1.1 });
      return BT.svg(`0 0 ${MW} ${MH}`, s, 'dt-kaart', 'kaart van de dagtocht');
    }
    function vraag(stap) {
      const t = tocht;
      if (stap === 'bord') {
        const opties = schud([t.bord, ...schud(DT_BORDEN.filter((b) => b !== t.bord)).slice(0, 2)]);
        return { titel: 'Het bord bij het kanaal', detail: BT.bord(t.bord.code), tekst: 'Wat betekent dit bord?', opties: opties.map((b) => b.betekenis), goed: opties.indexOf(t.bord), uitleg: `${t.bord.betekenis}. ${t.bord.doen}` };
      }
      if (stap === 'ton') {
        const rood = t.ton % 2 === 0, afwaarts = t.richting === 'heen';
        const sb = rood === afwaarts;     // van de bron af: rood aan stuurboord
        return { titel: `Ton ${t.ton}`, detail: BT.ton(rood ? 'rood' : 'groen', t.ton), tekst: `Laat je ton ${t.ton} aan stuurboord of aan bakboord liggen?`, opties: ['Aan stuurboord', 'Aan bakboord'], goed: sb ? 0 : 1,
          uitleg: `De haven is de bron. Je vaart ${afwaarts ? 'van de bron af (afwaarts): rood aan stuurboord, groen aan bakboord' : 'naar de bron toe (opwaarts): groen aan stuurboord, rood aan bakboord'}. Ton ${t.ton} is ${rood ? 'rood (stomp, even nummer)' : 'groen (spits, oneven nummer)'}, dus aan ${sb ? 'stuurboord' : 'bakboord'}.` };
      }
      if (stap === 'brug') {
        const b = t.brug;
        const detail = b.soort === 'vast' ? BT.brug({ soort: 'vast', bord: 'D.1b' }) + BT.bord('C.2', b.hoogte).replace('class="tk-bord"', 'class="tk-bord klein"') : BT.brug({ ...BT.BRUG[b.soort], bord: 'C.2', hoogte: b.hoogte });
        return { titel: 'De brug', detail, tekst: 'Je mast is ± 7 m. Mag je de brug doorvaren?', opties: DT_BRUG_OPTIES, goed: b.goed, uitleg: b.tekst };
      }
      const k = KARD[t.kard];
      return { titel: 'De ondiepte', detail: BT.ton(t.kard), tekst: 'Bij de ondiepte ligt deze ton. Aan welke kant passeer je hem?', opties: ['Aan de noordkant', 'Aan de oostkant', 'Aan de zuidkant', 'Aan de westkant'], goed: ['noord', 'oost', 'zuid', 'west'].indexOf(k.kant),
        uitleg: `Dit is een ${t.kard}-kardinale ton (${{ noord: 'zwart boven geel, beide kegels met de punt omhoog', zuid: 'geel boven zwart, beide kegels met de punt omlaag', oost: 'zwart-geel-zwart, de punten van de kegels van elkaar af', west: 'geel-zwart-geel, de punten van de kegels naar elkaar toe' }[t.kard]}). Een kardinale ton is genoemd naar de kant waar het veilig is: je passeert hem aan de ${k.kant}kant. Het zwart zit waar de punten van de kegels heen wijzen.` };
    }
    function toon() {
      const t = tocht;
      stage.innerHTML = kaart();
      schuif();
      if (t.stap >= 4) {
        ctl.innerHTML = `<p class="verdict ${t.goed === 4 ? 'good' : ''}">Aangekomen! ${t.goed} van 4 goed.</p>` +
          `<div class="btns"><button class="btn" data-a="nieuw">Nieuwe tocht</button><button class="btn secondary" data-a="om">Terugweg varen</button></div>`;
        $('[data-a="nieuw"]', ctl).addEventListener('click', () => nieuweTocht());
        $('[data-a="om"]', ctl).addEventListener('click', () => nieuweTocht(t.richting === 'heen' ? 'terug' : 'heen'));
        return;
      }
      const v = vraag(t.stappen[t.stap]);
      ctl.innerHTML = `<div class="seg" data-v="richting"><button aria-pressed="${t.richting === 'heen'}">Heen: haven → X</button><button aria-pressed="${t.richting === 'terug'}">Terug: X → haven</button></div>` +
        `<div class="teller">Stap ${t.stap + 1} van 4 · ${t.goed} goed</div><h3>${v.titel}</h3><div class="dt-detail">${v.detail}</div>` +
        `<p><b>${v.tekst}</b></p><div class="seg kolom">${v.opties.map((o) => `<button>${o}</button>`).join('')}</div><div class="feedback"></div>`;
      $('[data-v="richting"]', ctl).querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => nieuweTocht(i ? 'terug' : 'heen')));
      let klaar = false;
      ctl.querySelectorAll('.seg.kolom button').forEach((b, j) => b.addEventListener('click', () => {
        if (klaar) return; klaar = true;
        const ok = j === v.goed; if (ok) t.goed++;
        ctl.querySelectorAll('.seg.kolom button').forEach((x, k) => { x.setAttribute('aria-pressed', k === j ? 'true' : 'false'); x.classList.toggle('juist', k === v.goed); });
        $('.feedback', ctl).innerHTML = `<p class="verdict ${ok ? 'good' : 'bad'}">${ok ? 'Goed.' : 'Niet goed.'}</p><p>${v.uitleg}</p><div class="btns"><button class="btn" data-a="verder">Verder varen</button></div>`;
        $('[data-a="verder"]', ctl).addEventListener('click', () => { t.stap++; toon(); });
      }));
    }
    nieuweTocht('heen');
    new ResizeObserver(() => { if (smal() !== (raamX !== null)) schuif(true); }).observe(stage);
  }

  /* ---------- Start ---------- */
  function start() {
    linkArtikelen();
    tekenSchemas();
    tekenKardinaal();
    const init = { voorrang: initVoorrang, zeilboten: initZeilboten, lichten: initLichten, geluid: initGeluid, brug: initBrug, dagtocht: initDagtocht };
    Object.entries(init).forEach(([id, f]) => { const r = document.getElementById(id); if (r) f(r); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
