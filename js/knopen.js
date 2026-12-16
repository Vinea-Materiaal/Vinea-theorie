/*
 * Schiemannen (algemene kennis): eigen tekeningen van knopen en de drill "Welke knoop?".
 *
 * Tekeningen: <svg data-knoop="naam"></svg>. Een lijn is een rij punten [x, y, z] waar een vloeiende
 * kromme doorheen loopt. z bepaalt wat boven ligt: waar twee stukken lijn elkaar kruisen, ligt het stuk
 * met de hoogste z bovenop. Voorwerpen (blok, ring, reling, kikker) hebben ook een z, zodat een lijn
 * erachter langs kan lopen.
 *
 * Drill: <div class="drill knoopdrill"> met .modus-knoppen, .verhaal, .beeld, .vraag1, .vraag2, .uitleg.
 */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const OR = '#f0a23b';   // lijn 1 (oranje)
  const BL = '#3d8fc4';   // lijn 2 (blauw)
  const RAND = '#2f3550';

  // ---------- tekenen ----------
  function kromme(pts, stap) {
    const uit = [];
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
      for (let s = 0; s < stap; s++) {
        const t = s / stap, t2 = t * t, t3 = t2 * t;
        const q = [0, 1, 2].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t
          + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
        uit.push(q);
      }
    }
    uit.push(pts[n - 1].slice());
    return uit;
  }

  function el(naam, attr) {
    const e = document.createElementNS(NS, naam);
    for (const k in attr) e.setAttribute(k, attr[k]);
    return e;
  }

  function lichter(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * f));
    return `rgb(${c.join(',')})`;
  }

  function tekenLijn(lijn, items) {
    const w = lijn.w || 10;
    const s = kromme(lijn.pts, 14);
    const K = 3;
    for (let k = 0; k < s.length - 1; k += K) {
      const a = Math.max(k - 1, 0), b = Math.min(k + K + 1, s.length - 1);
      const stuk = s.slice(a, b + 1);
      const z = s.slice(k, Math.min(k + K, s.length - 1) + 1).reduce((t, p) => t + p[2], 0) / (Math.min(K, s.length - 1 - k) + 1);
      const d = stuk.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      items.push({ z, maak: (g) => {
        g.appendChild(el('polyline', { points: d, fill: 'none', stroke: RAND, 'stroke-width': w + 3.5, 'stroke-linejoin': 'round' }));
        g.appendChild(el('polyline', { points: d, fill: 'none', stroke: lijn.c, 'stroke-width': w, 'stroke-linejoin': 'round' }));
        g.appendChild(el('polyline', { points: d, fill: 'none', stroke: lichter(lijn.c, 0.45), 'stroke-width': w * 0.28, 'stroke-linejoin': 'round', opacity: 0.8 }));
      } });
    }
    // uiteinden (tamp en staand deel)
    [[s[0], s[1]], [s[s.length - 1], s[s.length - 2]]].forEach(([p, q], i) => {
      const hoek = Math.atan2(p[1] - q[1], p[0] - q[0]) * 180 / Math.PI;
      items.push({ z: p[2] + 0.01, maak: (g) => {
        const e = el('g', { transform: `translate(${p[0]} ${p[1]}) rotate(${hoek})` });
        e.appendChild(el('path', { d: `M0 ${-(w + 3.5) / 2} A${(w + 3.5) / 2} ${(w + 3.5) / 2} 0 0 1 0 ${(w + 3.5) / 2} Z`, fill: RAND }));
        e.appendChild(el('path', { d: `M-0.5 ${-w / 2} A${w / 2} ${w / 2} 0 0 1 -0.5 ${w / 2} Z`, fill: lijn.c }));
        g.appendChild(e);
      } });
      if (lijn.label && lijn.label[i]) {
        const [tekst, dx, dy] = lijn.label[i];
        items.push({ z: 99, maak: (g) => {
          const t = el('text', { x: p[0] + dx, y: p[1] + dy, class: 'knoop-lbl', 'text-anchor': 'middle' });
          t.textContent = tekst; g.appendChild(t);
        } });
      }
    });
  }

  function teken(svg, spec) {
    svg.setAttribute('viewBox', spec.vb || '0 0 320 210');
    svg.setAttribute('role', 'img');
    if (!svg.getAttribute('aria-label')) svg.setAttribute('aria-label', spec.alt || '');
    svg.innerHTML = '';
    if (spec.bg !== false) svg.appendChild(el('rect', { x: 0, y: 0, width: '100%', height: '100%', rx: 12, fill: spec.bg || '#eef6f8' }));
    const items = [];
    (spec.lijnen || []).forEach((l) => tekenLijn(l, items));
    (spec.obj || []).forEach((o) => items.push({ z: o.z, maak: (g) => { const t = el('g', {}); t.innerHTML = o.svg; g.appendChild(t); } }));
    items.sort((a, b) => a.z - b.z);
    const g = el('g', {});
    items.forEach((it) => it.maak(g));
    svg.appendChild(g);
  }

  // ---------- voorwerpen ----------
  const BLOK = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-16" y="-30" width="32" height="60" rx="14" fill="#5d6b82" stroke="${RAND}" stroke-width="2.5"/><circle r="11" fill="#c9d3df" stroke="${RAND}" stroke-width="2"/><circle r="3" fill="${RAND}"/><path d="M0 -30 V-44" stroke="${RAND}" stroke-width="4"/><circle cy="-48" r="5" fill="none" stroke="${RAND}" stroke-width="3"/></g>`;
  const BLOK_VOOR = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-16 -2 A16 16 0 0 0 16 -2 V24 A14 14 0 0 1 -16 24 Z" fill="#5d6b82" stroke="${RAND}" stroke-width="2.5"/></g>`;
  const RELING = (y1, y2) => `<rect x="0" y="${y1}" width="320" height="${y2 - y1}" fill="#b9c3cf" stroke="${RAND}" stroke-width="2.5"/><rect x="0" y="${y1 + 4}" width="320" height="4" fill="#e3e9ef"/>`;
  const RING = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${RAND}" stroke-width="10"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#9aa6b4" stroke-width="6"/>`;

  // ---------- de knopen ----------
  const KNOPEN = {
    acht: {
      alt: 'Achtknoop aan het eind van een schoot, vlak achter een blok',
      obj: [{ z: -0.8, svg: BLOK(52, 120) }],
      lijnen: [{ c: OR, label: [['naar het zeil', 36, 50], ['tamp', 0, -14]], pts: [
        [8, 120, -1], [52, 120, -1], [85, 120, 0], [118, 120, 1], [160, 120, -1], [196, 118, 0], [222, 100, 0],
        [226, 76, 1], [214, 56, 0], [190, 46, 0], [168, 58, 0], [160, 86, -1], [160, 120, 1], [152, 150, 0],
        [132, 166, 0], [110, 158, 0], [106, 138, 0], [118, 120, -1], [134, 102, 0], [160, 86, 1], [192, 80, 0],
        [226, 76, -1], [252, 74, 0], [284, 76, 0]] }],
    },
    plat: {
      alt: 'Platte knoop: twee lijnen van gelijke dikte, elke bocht ligt om de twee benen van de andere lijn',
      lijnen: [
        { c: OR, pts: [
          [10, 74, 0], [60, 76, 0], [104, 76, -1], [140, 76, 0], [168, 78, 1], [196, 80, 0], [214, 84, 1], [230, 100, 1],
          [214, 116, 1], [196, 120, 0], [168, 122, 1], [140, 124, 0], [104, 124, -1], [60, 124, 0], [10, 126, 0]] },
        { c: BL, pts: [
          [310, 90, 0], [250, 90, 0], [214, 90, -1], [190, 88, 0], [168, 78, -1], [146, 60, 0], [112, 58, 0],
          [96, 76, 1], [90, 100, 1], [96, 124, 1], [112, 142, 0], [146, 140, 0], [168, 122, -1], [190, 112, 0],
          [214, 110, -1], [250, 110, 0], [310, 110, 0]] },
      ],
    },
    mast: {
      alt: 'Mastworp om een reling: een diagonaal kruist voor, de tamp loopt eronder door. Beide einden hangen naar beneden',
      obj: [{ z: -1.5, svg: RELING(70, 94) }],
      lijnen: [{ c: OR, label: [['naar de stootwil', -58, -4], ['tamp', 26, -4]], pts: [
        [112, 200, 0], [114, 150, 0], [116, 112, 0], [118, 96, -2], [120, 74, -2], [124, 58, 0], [138, 62, 1],
        [158, 78, 1], [178, 94, 1], [190, 104, 0], [196, 92, -2], [198, 72, -2], [204, 58, 0], [210, 66, 0],
        [194, 78, 0], [166, 90, 0], [148, 100, 0], [144, 130, 0], [146, 176, 0]] }],
    },
    slip: {
      alt: 'Slipsteek: een overhandse knoop waarbij een bocht van de lijn door het oog is gehaald. Trek je aan de tamp, dan valt hij uit elkaar',
      lijnen: [{ c: OR, label: [['', 0, 0], ['tamp', -22, 10]], pts: [
        [8, 132, 0], [100, 132, 0], [140, 132, -1], [176, 132, 1], [204, 122, 0], [214, 100, -1], [214, 84, -1],
        [204, 62, 0], [176, 52, 0], [148, 62, 0], [136, 92, 0], [140, 132, 1], [144, 160, 0], [164, 174, 0],
        [186, 164, 0], [184, 148, 0], [176, 132, -1], [196, 112, 0], [214, 100, 1], [240, 92, 0], [266, 84, 0],
        [278, 66, 0], [264, 54, 0], [242, 62, 0], [214, 84, 1], [190, 104, 0], [166, 132, -1], [160, 152, 0]] }],
    },

    paal: {
      vb: '0 0 320 240',
      alt: 'Paalsteek: een vast oog dat niet kleiner wordt als je trekt. De tamp komt omhoog door het kleine oog, gaat achter het staande deel langs en weer naar beneden door het oog',
      lijnen: [{ c: OR, label: [['staand deel', 44, 12], ['tamp', -4, 16]], pts: [
        [150, 6, 0], [150, 40, 0], [150, 68, 1], [150, 88, 0], [150, 102, -1], [128, 112, -1], [120, 126, 0],
        [140, 140, 1], [164, 142, 0], [186, 138, 1], [202, 122, 0], [192, 104, 0], [172, 100, -1], [150, 102, 1],
        [128, 98, -1], [108, 106, 0], [94, 150, 0], [110, 200, 0], [160, 226, 0], [208, 200, 0], [218, 170, 0],
        [206, 152, 0], [186, 138, -1], [178, 118, 0], [172, 100, 1], [170, 80, 0], [166, 66, 0],
        [150, 68, -1], [134, 64, 0], [128, 80, 0], [128, 98, 1], [128, 112, 1], [134, 126, 0], [140, 140, -1],
        [142, 158, 0], [144, 176, 0]] }],
    },


    enkel: {
      alt: 'Enkele schootsteek: de dikke lijn vormt een bocht, de dunne lijn komt door de bocht, gaat één keer om de twee benen en onder zichzelf door',
      lijnen: [
        { c: BL, w: 13, label: [['dikke lijn', 34, -14], ['', 0, 0]], pts: [
          [8, 80, 0], [100, 80, 0], [135, 80, 1], [160, 80, -1], [196, 82, 0], [216, 102, 1], [196, 124, 0],
          [160, 126, -1], [135, 126, 1], [100, 126, 0], [8, 126, 0]] },
        { c: OR, w: 7, label: [['dunne lijn', -30, -12], ['tamp', 18, -4]], pts: [
          [312, 103, 0], [250, 103, 0], [216, 102, -1], [192, 99, 0.5], [176, 92, 0.6], [160, 80, 1], [152, 62, 0],
          [140, 64, 0], [135, 80, -1], [133, 103, -1], [135, 126, -1], [142, 144, 0], [156, 142, 0], [160, 126, 1],
          [172, 110, 0], [184, 96, -0.5], [196, 92, 0]] },
      ],
    },
    dubbel: {
      alt: 'Dubbele schootsteek: zoals de enkele, maar de dunne lijn gaat twee keer om de bocht van de dikke lijn',
      lijnen: [
        { c: BL, w: 13, label: [['dikke lijn', 34, -14], ['', 0, 0]], pts: [
          [8, 80, 0], [90, 80, 0], [124, 80, 1], [150, 80, -1], [176, 80, 1], [196, 80, -1], [214, 84, 0], [230, 103, 1],
          [214, 122, 0], [176, 126, 1], [160, 126, -1], [140, 126, -1], [124, 126, 1], [90, 126, 0], [8, 126, 0]] },
        { c: OR, w: 7, label: [['dunne lijn', -30, -12], ['tamp', 16, -8]], pts: [
          [312, 103, 0], [256, 103, 0], [230, 103, -1], [208, 99, 0.6], [196, 80, 1], [190, 62, 0], [180, 62, 0],
          [176, 80, -1], [176, 103, -1], [176, 126, -1], [176, 144, 0], [164, 144, 0], [160, 126, 1], [155, 103, 1],
          [150, 80, 1], [146, 62, 0], [130, 62, 0], [124, 80, -1], [124, 103, -1], [124, 126, -1], [128, 144, 0],
          [138, 142, 0], [140, 126, 1], [148, 116, 0], [157, 110, -0.5], [180, 102, 0], [204, 95, -0.5], [218, 90, 0]] },
      ],
    },

    half: {
      alt: 'Twee halve steken om een ring, de eerste slippend: de eerste steek is met een bocht gelegd en snel los te trekken, de tweede borgt',
      obj: [{ z: 0, svg: RING(54, 100, 26) }],
      lijnen: [{ c: OR, label: [['staand deel', -44, -14], ['tamp', 16, 12]], pts: [
        [312, 80, 0], [262, 80, 0], [236, 80, -1], [222, 80, 1], [176, 80, -1], [160, 80, 1], [120, 80, 0],
        [88, 84, -1], [66, 94, -1], [54, 108, -1], [54, 126, 1], [68, 136, 0], [100, 124, 0], [136, 116, 0],
        [164, 108, 0], [176, 80, 1], [174, 60, 0], [162, 58, 0], [160, 80, -1], [158, 100, -1], [156, 116, -1],
        [150, 136, 0], [138, 164, 0], [154, 182, 0], [170, 166, 0], [166, 136, 0], [164, 116, -1], [172, 104, -0.6],
        [200, 104, 0], [228, 100, 0], [236, 80, 1], [234, 60, 0], [222, 58, 0], [222, 80, -1], [224, 96, -1],
        [230, 110, 0], [224, 130, 0], [218, 154, 0]] }],
    },

    kikker: {
      vb: '0 0 320 220',
      alt: 'Een val belegd op een kikker, van bovenaf: eerst helemaal rond, dan schuin over de kikker en tot slot een slippende lus',
      obj: [{ z: 0, svg: `<path d="M84 104 Q84 90 100 92 Q130 96 146 96 H174 Q190 96 220 92 Q236 90 236 104 Q236 118 220 116 Q190 112 174 112 H146 Q130 112 100 116 Q84 118 84 104 Z" fill="#c9d3df" stroke="${RAND}" stroke-width="2.5"/><path d="M146 96 H174 V112 H146 Z" fill="#aab5c3"/>` }],
      lijnen: [{ c: OR, label: [['naar het zeil', 26, 22], ['tamp', 16, 12]], pts: [
        [10, 196, 0], [70, 162, 0], [140, 140, 0], [200, 134, 0], [226, 122, 0], [234, 104, -1], [224, 80, 0],
        [196, 70, 0], [124, 70, 0], [96, 80, 0], [88, 104, -1], [98, 128, 0], [114, 130, 0.5], [160, 104, 1],
        [206, 78, 1], [228, 82, 0], [238, 104, -1], [226, 128, 0], [206, 128, 1.5], [160, 104, 2], [112, 80, 2],
        [94, 84, 0], [84, 104, -1], [94, 126, 0], [112, 126, 1], [136, 112, 1.6], [150, 108, 1.6], [168, 120, 2.2],
        [176, 142, 2.2], [164, 156, 2.2], [150, 148, 2.2]] }],
    },

    opschieten: {
      vb: '0 0 320 220',
      alt: 'Een opgeschoten lijn: ruime, even grote rondjes, geen achtjes',
      lijnen: [{ c: OR, label: [['', 0, 0], ['tamp', 16, 6]], pts: (() => {
        const p = [[60, 20, 0], [128, 36, 0]];
        for (let r = 0; r < 4; r++) {
          const cx = 150 + r * 7, cy = 110 + r * 2;
          for (let a = 0; a < 8; a++) {
            const h = -Math.PI / 2 + a * Math.PI / 4 + r * 0.05;
            p.push([cx + Math.cos(h) * 62, cy + Math.sin(h) * 72, r + a / 8]);
          }
        }
        p.push([174, 42, 4.2], [210, 60, 4.3], [236, 150, 4.4], [244, 200, 4.5]);
        return p;
      })() }],
    },
  };


  // ---------- drill "Welke knoop?" ----------
  const NAAM = {
    acht: 'Achtknoop', half: 'Twee halve steken, de eerste slippend', plat: 'Platte knoop', mast: 'Mastworp',
    slip: 'Slipsteek', paal: 'Paalsteek', enkel: 'Enkele schootsteek', dubbel: 'Dubbele schootsteek',
    kikker: 'Beleggen op een kikker', opschieten: 'Opschieten',
  };

  // [situatie, knoop, [goede reden, fout, fout], uitleg]
  const KAARTEN = [
    ['Je cursisten tuigen op. Aan het eind van de fokkenschoot zit niets, dus bij een klapperende fok kan hij door het blok schieten.', 'acht',
      ['Een stopknoop: hij komt niet vanzelf los en is na veel spanning toch weer los te krijgen.',
        'Hij maakt een vaste lus waar je het blok in kunt hangen.',
        'Hij trekt zichzelf zo vast dat je hem nooit meer los hoeft te maken.'],
      'Controleer wel of de knoop dik genoeg is voor het blok van je boot.'],
    ['In de haven wil je een stootwil op de goede hoogte aan de reling hangen.', 'mast',
      ['Snel vast om een ronde vorm, en je kunt de hoogte nog verstellen. Daarna borgen met een slipsteek.',
        'Hij verbindt twee lijnen van ongelijke dikte.',
        'Het is een stopknoop, dus de stootwil kan niet wegglijden.'],
      'Zonder borg kan een mastworp zichzelf loswerken als de boot beweegt.'],
    ['Je legt met de mobo aan bij een ring op de steiger. Straks wil je snel weer weg.', 'half',
      ['De eerste, slippende steek vangt de klap op en is snel los. De tweede is de borg.',
        'Hij ligt plat, dus de lijn schuurt niet.',
        'Hij maakt een lus die niet kleiner wordt.'],
      'Losmaken: eerst de borg, dan trek je aan de slip.'],
    ['Bij het reven bind je het losse zeildoek bijeen met de reefknuttels.', 'plat',
      ['Twee einden van gelijke dikte; makkelijk te leggen en weer los te maken.',
        'Hij houdt juist goed bij lijnen van verschillende dikte.',
        'Hij is gemaakt voor zwaar belaste lijnen.'],
      'Let op dat het geen oud-wijfsknoop wordt: rechts over links, dan links over rechts.'],
    ['De mastworp van de stootwil moet nog geborgd worden.', 'slip',
      ['Hij zit snel vast en is met één ruk aan de tamp weer los.',
        'Hij maakt een vaste lus die niet wegtrekt.',
        'Hij verbindt twee lijnen van ongelijke dikte.'],
      'Zo krijg je de mastworp later ook weer snel los.'],
    ['Bij weinig wind wil je de fokkenschoot van de Valk even tijdelijk vastzetten.', 'slip',
      ['Met één ruk aan de tamp is hij weer los als er een vlaag komt.',
        'Hij trekt zichzelf vast, dus hij kan nooit losschieten.',
        'Hij is bedoeld voor ronde vormen.'],
      'Een slipsteek kan zichzelf ook lostrekken. Voor tijdelijk is dat juist handig.'],
    ['Je wilt een lus in de landvast maken die je over de meerpaal legt.', 'paal',
      ['Een vaste, degelijke lus die niet kleiner wordt, en na spanning toch los te breken.',
        'Een lus die dichttrekt om de paal, zodat hij niet kan schuiven.',
        'Een stopknoop, zodat de lijn niet door de ring loopt.'],
      'Wil je om de paal zelf vastmaken, dan kan ook een mastworp (geborgd).'],
    ['Een cursist ligt in het water. Je wilt hem een lijn met een lus toegooien om hem naar de boot te trekken.', 'paal',
      ['De lus wordt niet kleiner als je trekt, dus hij knelt niet.',
        'De lus trekt dicht, zodat je hem stevig vasthoudt.',
        'Hij is met één ruk aan de tamp los.'],
      'Een lus die dichttrekt kan pijn doen en is gevaarlijk.'],
    ['Je verlengt de vlaggenlijn met een dunner stuk lijn.', 'enkel',
      ['Hij verbindt lijnen van ongelijke dikte en trekt zichzelf vaster bij spanning.',
        'Hij is alleen geschikt voor lijnen van gelijke dikte.',
        'Het is een stopknoop.'],
      'De dikke lijn maakt de bocht, de dunne gaat erdoor.'],
    ['De dikke ankerlijn moet aan de dunnere voorlandvast. Er komt flink spanning op.', 'dubbel',
      ['De extra slag geeft meer houvast bij veel spanning en een groot dikteverschil, en hij is toch te breken.',
        'Hij is met één ruk los te trekken.',
        'Hij is alleen voor lijnen van gelijke dikte.'],
      'Bij weinig spanning en weinig dikteverschil is de enkele schootsteek genoeg.'],
    ['Je hijst het grootzeil van de Valk en moet de val vastzetten aan de mast.', 'kikker',
      ['Helemaal rond neemt de trek op, schuin houdt hem vast en de slippende lus borgt. Toch snel los.',
        'Een paar rondjes om de voet is genoeg, dan is hij het snelst los.',
        'Een achtknoop in de val houdt hem tegen.'],
      'Volgorde: helemaal rond, schuin, slippende lus, aantrekken.'],
    ['Na de les liggen er overal losse lijnen in de boot.', 'opschieten',
      ['In ruime rondjes en met de draaiing eruit, zodat de lijn er later zonder kinken uitloopt.',
        'In achtjes om je elleboog, dan blijft hij het netst.',
        'Strak opwinden en er een knoop in leggen, dan raakt er niets in de war.'],
      'Cirkels, geen achtjes.'],
  ];

  function hussel(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }

  function drill(box) {
    const verhaal = box.querySelector('.verhaal');
    const beeld = box.querySelector('.beeld');
    // Alleen foto's van de lesvariant komen in de quiz.
    const fotos = new Map(Array.from(document.querySelectorAll('img[data-foto]'), img => [img.dataset.foto, img]));
    const foto = document.createElement('img');
    foto.alt = 'Welke knoop of handeling herken je?';
    beeld.append(foto);
    const v1 = box.querySelector('.vraag1');
    const v2 = box.querySelector('.vraag2');
    const uitleg = box.querySelector('.uitleg');
    const info = box.querySelector('.info');
    const nieuw = box.querySelector('[data-knoopdrill="nieuw"]');
    const modusKnoppen = box.querySelectorAll('[data-modus]');
    let modus = 'situatie', stapel = [], gehad = 0, score = 0;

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

    function opties(goed, n) {
      const rest = hussel(Object.keys(NAAM).filter((k) => k !== goed)).slice(0, n - 1);
      return hussel([goed, ...rest]).map((k) => [k, NAAM[k]]);
    }

    function klaar(ok, html) {
      gehad += 1; if (ok) score += 1;
      uitleg.innerHTML = html; uitleg.hidden = false; nieuw.hidden = false;
      info.textContent = `${score} van ${gehad} goed`;
      nieuw.focus({ preventScroll: true });
    }

    function situatie() {
      if (!stapel.length) stapel = hussel(KAARTEN);
      const kaart = stapel.pop();
      verhaal.hidden = false; verhaal.textContent = kaart[0];
      beeld.hidden = true;
      v1.querySelector('.stap').textContent = '1. Welke knoop of steek?';
      v2.hidden = true; uitleg.hidden = true; nieuw.hidden = true;
      knoppen(v1, opties(kaart[1], 5), (b) => {
        const goedK = b.dataset.id === kaart[1];
        b.classList.add(goedK ? 'goed' : 'fout');
        if (!goedK) v1.querySelector(`button[data-id="${kaart[1]}"]`).classList.add('goed');
        knoppen(v2, hussel(kaart[2].map((t, i) => [String(i), t])), (c) => {
          const goedR = c.dataset.id === '0';
          c.classList.add(goedR ? 'goed' : 'fout');
          if (!goedR) v2.querySelector('button[data-id="0"]').classList.add('goed');
          const kop = goedK && goedR ? 'Allebei goed.' : (goedK ? 'Goede knoop, de reden niet.'
            : (goedR ? `Goede reden. De knoop is: ${NAAM[kaart[1]].toLowerCase()}.` : `Nog niet goed. Het is: ${NAAM[kaart[1]].toLowerCase()}.`));
          klaar(goedK && goedR, `<b>${kop}</b> ${kaart[3]} <a href="#${kaart[1]}">Bekijk de ${NAAM[kaart[1]].toLowerCase()}</a>`);
        });
        v2.hidden = false;
      });
    }

    function plaatje() {
      const metFoto = modus === 'foto';
      if (!stapel.length) stapel = hussel(metFoto ? [...fotos.keys()] : Object.keys(NAAM));
      const k = stapel.pop();
      verhaal.hidden = true; beeld.hidden = false;
      const svg = beeld.querySelector('svg');
      svg.toggleAttribute('hidden', metFoto);
      foto.hidden = !metFoto;
      if (metFoto) {
        foto.src = fotos.get(k).src;
      } else {
        const spec = Object.assign({}, KNOPEN[k], { lijnen: KNOPEN[k].lijnen.map((l) => Object.assign({}, l, { label: null })) });
        svg.removeAttribute('aria-label');
        teken(svg, Object.assign(spec, { alt: 'Welke knoop is dit?' }));
      }
      v1.querySelector('.stap').textContent = 'Welke knoop of handeling herken je?';
      v2.hidden = true; uitleg.hidden = true; nieuw.hidden = true;
      knoppen(v1, opties(k, 4), (b) => {
        const ok = b.dataset.id === k;
        b.classList.add(ok ? 'goed' : 'fout');
        if (!ok) v1.querySelector(`button[data-id="${k}"]`).classList.add('goed');
        const tip = metFoto ? fotos.get(k).closest('figure').querySelector('figcaption').textContent + ' ' : '';
        klaar(ok, `<b>${ok ? 'Goed.' : `Het is: ${NAAM[k].toLowerCase()}.`}</b> ${tip}<a href="#${k}">Bekijk de uitleg</a>`);
      });
    }

    function volgende() { (modus === 'situatie' ? situatie : plaatje)(); }

    modusKnoppen.forEach((m) => m.addEventListener('click', () => {
      modus = m.dataset.modus; stapel = []; gehad = 0; score = 0;
      modusKnoppen.forEach((x) => x.setAttribute('aria-pressed', String(x === m)));
      info.textContent = modus === 'situatie' ? 'Lees de situatie. Kies eerst de knoop, daarna waarom.' :
        (modus === 'foto' ? 'Herken de acht foto’s. Let op de kruisingen en volg de tamp.' : 'Bekijk de tekening en kies de naam.');
      volgende();
    }));
    nieuw.addEventListener('click', volgende);
    volgende();
  }

  function tekenAlles(root) {
    (root || document).querySelectorAll('svg[data-knoop]').forEach((s) => {
      const spec = KNOPEN[s.dataset.knoop];
      if (spec) teken(s, spec);
    });
  }

  const init = () => { tekenAlles(); document.querySelectorAll('.knoopdrill').forEach(drill); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.KNOPEN = { KNOPEN, KAARTEN, NAAM, teken, tekenAlles };
})();
