/*
 * Jachtetiquette (algemene kennis): oefening "hang de vlaggen op de juiste plek".
 *   <div data-etiquette="vlaggen"> met daarin svg.vlagboot, .opdracht, .vlag-keuze, .uitslag-vlag
 *   en knoppen data-actie="controleer|volgende".
 * Boot van achteren gezien: links bakboord, rechts stuurboord. Vier plekken: top, bb-zaling, sb-zaling, hek.
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  const VLAGGEN = {
    NL: { naam: 'Nederland', svg: '<rect width="30" height="7" fill="#ae1c28"/><rect y="7" width="30" height="6" fill="#fff"/><rect y="13" width="30" height="7" fill="#21468b"/>' },
    DE: { naam: 'Duitsland', svg: '<rect width="30" height="7" fill="#111"/><rect y="7" width="30" height="6" fill="#dd0000"/><rect y="13" width="30" height="7" fill="#ffce00"/>' },
    BE: { naam: 'België', svg: '<rect width="10" height="20" fill="#111"/><rect x="10" width="10" height="20" fill="#fdda24"/><rect x="20" width="10" height="20" fill="#ef3340"/>' },
    DK: { naam: 'Denemarken', svg: '<rect width="30" height="20" fill="#c8102e"/><rect x="9" width="4" height="20" fill="#fff"/><rect y="8" width="30" height="4" fill="#fff"/>' },
  };

  const PLEKKEN = {
    top: { x: 186, y: 18, naam: 'top van de mast' },
    bb: { x: 76, y: 118, naam: 'onder de zaling aan bakboord' },
    sb: { x: 236, y: 118, naam: 'onder de zaling aan stuurboord' },
    hek: { x: 186, y: 204, naam: 'achterschip' },
  };

  const SITUATIES = [
    { tekst: 'Een Vinea-boot (Nederlands) zeilt op het Veerse Meer. Het is 14:00.', goed: { hek: 'NL' },
      uitleg: 'In je eigen land voer je alleen de natievlag, op het achterschip. Een gastenvlag hoort er niet bij.' },
    { tekst: 'Je zeilt met een Nederlandse boot in Duitsland. Het is 11:00.', goed: { hek: 'NL', sb: 'DE' },
      uitleg: 'Natievlag (land van de eigenaar) achterop, gastenvlag (land waar je vaart) aan stuurboord onder de zaling.' },
    { tekst: 'Een Belgisch jacht ligt te gast in een Zeeuwse haven. Het is 10:00.', goed: { hek: 'BE', sb: 'NL' },
      uitleg: 'De eigenaar is Belgisch, dus de Belgische vlag achterop. Ze zijn te gast in Nederland, dus de Nederlandse vlag aan stuurboord.' },
    { tekst: 'Een Nederlandse boot ligt in de haven van Volendam. Het is 23:00 en de zon is al onder.', goed: {},
      uitleg: 'De natievlag voer je van zonsopgang tot zonsondergang. Na zonsondergang is hij gestreken: er hangt niets.' },
    { tekst: 'Je zeilt met een Nederlandse boot langs de Deense kust. Het is 09:00.', goed: { hek: 'NL', sb: 'DK' },
      uitleg: 'Nederlandse natievlag achterop, Deense gastenvlag aan stuurboord onder de zaling.' },
    { tekst: 'Een Duits jacht vaart te gast op het IJsselmeer. Het is 16:00.', goed: { hek: 'DE', sb: 'NL' },
      uitleg: 'De Duitse vlag achterop (land van de eigenaar), de Nederlandse vlag aan stuurboord (land waar ze varen).' },
  ];

  const BOOT = `
    <rect x="0" y="272" width="360" height="58" fill="#d2ebef"/><path d="M0 272 H360" stroke="#7fc6cf" stroke-width="2"/>
    <path d="M180 22 L72 112 L92 254 M180 22 L288 112 L268 254" stroke="#8a9bb0" stroke-width="1.5" fill="none"/>
    <path d="M180 254 V20" stroke="#3d4a5e" stroke-width="5"/>
    <path d="M72 112 H288" stroke="#3d4a5e" stroke-width="5"/>
    <path d="M86 250 H274 L252 290 H108 Z" fill="#efeaf3" stroke="#8a748f" stroke-width="2"/>
    <path d="M180 252 V212" stroke="#3d4a5e" stroke-width="3"/>
    <text x="20" y="318" font-size="14" font-weight="800" fill="#1d2747">BAKBOORD</text>
    <text x="340" y="318" text-anchor="end" font-size="14" font-weight="800" fill="#1d2747">STUURBOORD</text>
    <text x="180" y="318" text-anchor="middle" font-size="11" fill="#5b6785">van achteren gezien</text>
    <text x="294" y="108" font-size="11" fill="#5b6785" text-anchor="end">zaling</text>`;

  function vlagSvg(code) {
    return `<svg viewBox="0 0 30 20" aria-hidden="true">${VLAGGEN[code].svg}</svg>`;
  }

  function init(el) {
    const svg = el.querySelector('svg.vlagboot');
    const opdracht = el.querySelector('.opdracht');
    const keuze = el.querySelector('.vlag-keuze');
    const uitslag = el.querySelector('.uitslag-vlag');
    let nr = 0, gekozen = null, gehangen = {};

    svg.innerHTML = BOOT;
    const groepen = {};
    for (const [id, p] of Object.entries(PLEKKEN)) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'plek');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', 'Plek: ' + p.naam);
      g.innerHTML = `<rect class="vak" x="${p.x}" y="${p.y}" width="48" height="34" rx="4"/><g class="inhoud" transform="translate(${p.x + 6} ${p.y + 6}) scale(1.2)"></g>`;
      const klik = () => {
        if (gehangen[id]) delete gehangen[id];
        else if (gekozen) gehangen[id] = gekozen;
        else { uitslag.className = 'uitslag-vlag fout'; uitslag.textContent = 'Kies eerst een vlag.'; return; }
        uitslag.textContent = ''; uitslag.className = 'uitslag-vlag';
        teken();
      };
      g.addEventListener('click', klik);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); klik(); } });
      svg.appendChild(g);
      groepen[id] = g;
    }

    for (const code of Object.keys(VLAGGEN)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.vlag = code;
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = vlagSvg(code) + VLAGGEN[code].naam;
      b.addEventListener('click', () => {
        gekozen = gekozen === code ? null : code;
        keuze.querySelectorAll('button').forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.vlag === gekozen)));
      });
      keuze.appendChild(b);
    }

    function teken() {
      for (const [id, g] of Object.entries(groepen)) {
        g.classList.remove('goed', 'fout');
        g.querySelector('.inhoud').innerHTML = gehangen[id] ? VLAGGEN[gehangen[id]].svg : '';
        g.setAttribute('aria-label', 'Plek: ' + PLEKKEN[id].naam + (gehangen[id] ? ', vlag van ' + VLAGGEN[gehangen[id]].naam : ', leeg'));
      }
    }

    function laad() {
      gehangen = {};
      const s = SITUATIES[nr];
      opdracht.textContent = `Situatie ${nr + 1} van ${SITUATIES.length}: ${s.tekst}`;
      uitslag.textContent = ''; uitslag.className = 'uitslag-vlag';
      teken();
    }

    function controleer() {
      const s = SITUATIES[nr];
      let fouten = 0;
      for (const id of Object.keys(PLEKKEN)) {
        const moet = s.goed[id], is = gehangen[id];
        if (!moet && !is) continue;
        const ok = moet === is;
        if (!ok) fouten++;
        groepen[id].classList.add(ok ? 'goed' : 'fout');
      }
      uitslag.className = 'uitslag-vlag' + (fouten ? ' fout' : '');
      uitslag.textContent = (fouten ? 'Nog niet goed. ' : 'Goed! ') + s.uitleg;
    }

    el.querySelector('[data-actie="controleer"]').addEventListener('click', controleer);
    el.querySelector('[data-actie="volgende"]').addEventListener('click', () => { nr = (nr + 1) % SITUATIES.length; laad(); });
    laad();
  }

  document.querySelectorAll('[data-etiquette="vlaggen"]').forEach(init);

  // ---------- Instructeursetiquette: "Wat doe je?" ----------
  // [situatie, [goed, fout, fout], uitleg met waarom]
  const WAT_SITUATIES = [
    ['Verderop is een jol omgeslagen en de bemanning krijgt hem niet overeind. Je eigen groep van zes boten zeilt richting de haven.',
      ['Je laat je groep bij elkaar komen of draagt hem over aan een collega, en gaat dan helpen.', 'Je vaart meteen naar de jol; je groep redt zich wel even.', 'Je zeilt door: het is niet jouw groep.'],
      '<b>Omgeving helpen, zolang het veilig kan.</b> Helpen is goed zeemanschap, maar je groep blijft je eerste verantwoordelijkheid. Eerst je groep veilig, dan helpen.'],
    ['Het is avond. Je cursisten spelen harde muziek op de steiger bij de accommodatie. In de boot naast jullie zit een gezin te eten.',
      ['Je vraagt je cursisten vriendelijk de muziek uit te zetten en legt uit waarom.', 'Je laat het: ze hebben vakantie.', 'Je zet de muziek zelf uit zonder iets te zeggen.'],
      '<b>Rust en Vinea trots uitstralen.</b> Mensen beoordelen Vinea op het gedrag van jouw groep. Door het uit te leggen leren je cursisten waarom het niet kan.'],
    ['De havenmeester zegt dat jullie boten in de weg liggen. Je collega antwoordt: "Dat zoeken jullie zelf maar uit."',
      ['Je biedt vriendelijk je excuses aan en legt de boten samen met je groep anders neer.', 'Je steunt je collega: jullie waren er eerst.', 'Je doet alsof je het niet hoort en gaat lunchen.'],
      '<b>Vinea trots uitstralen.</b> Je bent lopende reclame. Een goede band met de havenmeester zorgt er ook voor dat Vinea volgend jaar weer welkom is.'],
    ['Je groep wil een wedstrijdje doen, vlak langs een rietkraag met nesten.',
      ['Je kiest een plek verder van de oever en houdt het rustig bij het riet.', 'Prima, zolang niemand omslaat.', 'Je doet zelf mee en vaart voorop langs het riet.'],
      '<b>Voorbeeldfunctie en milieu.</b> Golfslag en lawaai beschadigen de oever en verstoren de vogels. Jouw keuze laat zien wat normaal is.'],
    ['Bij aankomst in een vreemde haven liggen de lijnen en tassen van je groep kriskras over de steiger.',
      ['Je laat je cursisten de lijnen opschieten, de tassen in de boot leggen en alle boten op dezelfde manier vastmaken.', 'Je ruimt het na de lunch wel op.', 'Je laat het liggen: de steiger is voor iedereen.'],
      '<b>Proactief en Vinea-afspraak in de haven.</b> Een vrije steiger is veilig voor iedereen, en alle boten op dezelfde manier maakt jullie herkenbaar en netjes.'],
    ['Je vaart met je groep de haven uit. Bij twee boten hangen de stootwillen nog buiten.',
      ['Je laat ze binnenhalen zodra jullie varen.', 'Laten hangen: dan hoeven ze straks niet opnieuw.', 'Je laat ze hangen en haalt ze zelf binnen als jullie terug zijn.'],
      '<b>Een net schip.</b> Stootwillen buitenboord tijdens het varen staan slordig en kunnen haken. Het is een kleine gewoonte die iedereen in de haven ziet.'],
    ['In een volle haven wil een boot naast je aanleggen. De bemanning heeft moeite om bij de steiger te komen.',
      ['Je neemt een lijn aan en helpt ze vastmaken.', 'Je gaat er even bij staan kijken.', 'Je maakt je eigen lijn alvast vast aan hun reling, dat scheelt tijd.'],
      '<b>Helpen bij aanleggen.</b> Zo help je een andere watersporter en voorkom je schade aan beide boten. Maak nooit ongevraagd vast aan andermans boot.'],
    ['Je groep wacht voor een brug. Je boten liggen verspreid over de hele wachtplaats en een deel ligt in de vaargeul.',
      ['Je laat je groep compact aan één kant in een rij wachten, zodat de vaargeul vrij blijft.', 'Het is een korte wachttijd, dus het maakt niet uit.', 'Je vaart zelf alvast vooraan, dan volgen ze vanzelf.'],
      '<b>Ruimte voor anderen en proactief.</b> Andere schepen moeten er ook langs. Een groep die de hele wachtplaats bezet, is een bekende ergernis over zeilscholen.'],
    ['Aan de kant zit een visser met twee hengels uit. Je groep kruist vlak langs de oever, tussen hem en zijn dobbers door.',
      ['Je laat je groep verder van de kant overstag gaan, zodat ze ruim langs de visser varen.', 'Je laat ze doorvaren: het water is van iedereen.', 'Je roept naar de visser dat hij zijn lijnen moet inhalen.'],
      '<b>Ruimte voor anderen.</b> Je lijnen of je zwaard kunnen in zijn vislijn haken. Je voorkomt overlast door ruim afstand te houden.'],
    ['Je vraagt je cursisten hun zwemvest aan te doen. Jij hebt de jouwe nog in de tas, want je gaat "alleen even" de motorboot pakken.',
      ['Je doet zelf ook je zwemvest aan.', 'Je doet hem straks aan, als je echt gaat varen.', 'Voor instructeurs is het minder belangrijk, die kunnen goed zwemmen.'],
      '<b>Voorbeeldfunctie.</b> Cursisten doen na wat jij doet, niet wat je zegt.'],
  ];

  function watDoeJe(box) {
    const verhaal = box.querySelector('.verhaal');
    const v1 = box.querySelector('.vraag1');
    const uitleg = box.querySelector('.uitleg');
    const teller = box.querySelector('.info');
    const nieuw = box.querySelector('[data-casus="nieuw"]');
    let stapel = [], gehad = 0, score = 0;
    const hussel = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    function volgende() {
      if (!stapel.length) stapel = hussel(WAT_SITUATIES);
      const sit = stapel.pop();
      verhaal.textContent = sit[0];
      uitleg.hidden = true; nieuw.hidden = true;
      const k = v1.querySelector('.keuzes');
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
    nieuw.addEventListener('click', () => { volgende(); v1.querySelector('button').focus(); });
    volgende();
  }
  const startWat = () => document.querySelectorAll('[data-etiquette="watdoeje"]').forEach(watDoeJe);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startWat);
  else startWat();
})();
