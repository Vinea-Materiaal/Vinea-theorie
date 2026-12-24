/*
 * Wegwijzer aero hydro toepassing: per sectie de kernpunten in de vier thema's.
 * Veranderen de kernpunten van een sectie, pas dan alleen KERN hieronder aan.
 *
 *   <div data-wegwijzer></div>      overzicht: alle thema's (toepassing/index.html)
 *   <div data-wegwijzer="1"></div>  alleen thema 1, als korte regel bovenaan de themapagina
 *
 * Laden na sectie.js (gebruikt window.SECTIE).
 */
(() => {
  'use strict';
  const surf = window.SECTIE?.key === 'surf';
  const THEMAS = surf ? {
    1: { titel: 'Boardsturing', href: 'boardsturing.html', klaar: true },
    2: { titel: 'Sturen rond de boei', href: 'sturen.html', klaar: true },
    3: { titel: 'In planee komen en blijven', href: 'in-plane.html', klaar: true },
    4: { titel: 'Vin en spin-out', href: 'vin-en-spin-out.html', klaar: true },
  } : {
    1: { titel: 'Gewicht en balans', href: 'gewicht-en-balans.html', klaar: true },
    2: { titel: 'Sturen en onderwaterschip', href: 'sturen-en-onderwaterschip.html', klaar: true },
    3: { titel: 'Schijnbare wind in de praktijk', href: 'schijnbare-wind.html', klaar: true },
    4: { titel: 'Zeilvorm en twist', href: 'zeilvorm-en-twist.html', klaar: true },
  };

  // Per sectie, per thema: [tekst, anker op de themapagina].
  const KERN = {
    surf: {
      1: [['Met zwaard', 'zwaard'], ['Zonder zwaard bij weinig wind', 'zonder'], ['Voetsturing in planee', 'plane']],
      2: [['Zeil en voeten', 'bocht'], ['Voor de wind', 'voordewind'], ['Om de boei', 'ronden']],
      3: [['Mastvoetdruk', 'mastvoet'], ['Schijnbare wind in planee', 'wind'], ['Close the gap', 'gap']],
      4: [['Lift en weerstand', 'vin'], ['Power railen', 'powerrailen'], ['Spin-out', 'spin-out']],
    },
    zwaardboot: {
      1: [['Sturen met helling', 'helling'], ['Hellend en oprichtend koppel, omslaan', 'koppel'], ['Trapeze strak of los', 'trapeze']],
      2: [['Het zwaard per koers', 'zwaard']],
      3: [['Gennaker hijsen', 'gennaker'], ['Planeren', 'planeren']],
      4: [['Neerhouder en onderlijk', 'neerhouder'], ['Trimbord', 'trimbord']],
    },
    kielboot: {
      1: [['Sturen met helling', 'helling'], ['Gewicht voor of achter, en combineren', 'voorachter'], ['Stabiliteit door de kiel', 'koppel'], ['Waterlijn en nat oppervlak', 'waterlijn']],
      2: [['De roerkracht', 'roer'], ['Aangehangen of doorgestoken roer', 'roerplek']],
      3: [['Na de overstag geleidelijk aantrekken', 'aantrekken'], ['Spinnaker of gennaker', 'gennaker'], ['Een vlaag aan de wind', 'oploeven']],
      4: [],
    },
    catamaran: {
      1: [['Sturen met helling', 'helling'], ['Gewicht voor of achter, en combineren', 'voorachter'], ['Wanneer slaat een cat om?', 'koppel'], ['Duiken over de boeg', 'duiken']],
      2: [['Drift zonder zwaard', 'drift']],
      3: [['Harder dan de wind', 'harder'], ['Een vlaag bij het afkruisen', 'vlaag-afkruisen'], ['Minste weerstand', 'weerstand']],
      4: [['Mast instellen', 'mast'], ['Zeillatten', 'latten'], ['Twist zonder neerhouder', 'twist'], ['Trimbord', 'trimbord']],
    },
  };

  function link(nr, anker, tekst, hier) {
    const t = THEMAS[nr];
    if (!t.klaar) return `<span>${tekst}</span>`;
    return `<a href="${hier ? '' : t.href}#${anker}">${tekst}</a>`;
  }

  function vul(el) {
    const sectie = window.SECTIE ? SECTIE.key : 'zwaardboot';
    const naam = window.SECTIE ? SECTIE.naam : 'Zwaardboot';
    const kern = KERN[sectie];
    el.classList.add('wegwijzer');
    const nr = el.dataset.wegwijzer;
    if (nr) {
      const punten = kern[nr] || [];
      if (surf) {
        el.innerHTML = `<p><b>Surf?</b> Dit zijn in dit thema jouw kernpunten: ${punten.map(([t, a]) => link(nr, a, t, true)).join(' · ')}.</p>`;
        return;
      }
      el.innerHTML = punten.length
        ? `<p><b>${naam}?</b> Dit zijn in dit thema jouw kernpunten: ${punten.map(([t, a]) => link(nr, a, t, true)).join(' · ')}. De rest lees je om je begrip te toetsen: leg het uit voor een andere boot.</p>`
        : `<p><b>${naam}?</b> In dit thema zit voor jouw boot geen kernpunt. Lees het om je begrip te toetsen: kun je het uitleggen voor een andere boot?</p>`;
      return;
    }
    const rijen = Object.keys(THEMAS).map((n) => {
      const t = THEMAS[n];
      const kop = t.klaar ? `<a href="${t.href}">${n} ${t.titel}</a>` : `${n} ${t.titel} <span class="status">volgt</span>`;
      const punten = kern[n].length ? kern[n].map(([tk, a]) => link(n, a, tk)).join(' · ') : '<span class="notitie">geen kernpunt; lezen om je begrip te toetsen</span>';
      return `<li><b>${kop}</b><br>${punten}</li>`;
    }).join('');
    el.innerHTML = `<h2>${naam}? Dit zijn jouw kernthema's</h2><ul>${rijen}</ul>`;
  }

  const init = () => document.querySelectorAll('[data-wegwijzer]').forEach(vul);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
