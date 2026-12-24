/*
 * Sectie of the site: zwaardboot, kielboot, catamaran or surf. Load this BEFORE core.js.
 * The interactive parts (from Zeilnerd) compute with one of three boats; the sectie picks it:
 *   zwaardboot → Laser Vago, kielboot → Polyvalk, catamaran → Topaz 16.
 * Surf uses its own lessons. Shared examples in the preparation still use the Vago.
 * Choice: ?sectie=... in the address, otherwise the last choice (kept in the browser).
 * Elements with data-sectie="kielboot catamaran" are only shown for those secties.
 */
(() => {
  'use strict';
  const BOOT = { zwaardboot: 'vago', kielboot: 'polyvalk', catamaran: 'topaz', surf: 'vago' };
  const NAAM = { zwaardboot: 'Zwaardboot', kielboot: 'Kielboot', catamaran: 'Catamaran', surf: 'Surf' };

  const { naarSurf, naarBoot } = document.currentScript.dataset;
  const site = new URL('../', document.currentScript.src);
  const materiaal = new URL('voorbereiding/materiaal/', site);
  const bijMateriaal = location.href.startsWith(materiaal.href);
  const parameters = new URLSearchParams(location.search);
  const viaAlgemeen = bijMateriaal && parameters.get('via') === 'algemeen';
  let sectie = null;
  const q = parameters.get('sectie');
  if (naarBoot) sectie = 'surf';   // Ook bij een gedeelde link naar een surfles.
  else if (Object.hasOwn(BOOT, q)) sectie = q;
  if (!sectie) { try { sectie = localStorage.getItem('vinea-sectie'); } catch (e) { /* geen opslag */ } }
  const gekozen = Object.hasOwn(BOOT, sectie);   // nog niets gekozen: zwaardboot tonen en ernaar vragen
  if (!gekozen) sectie = 'zwaardboot';
  let opslag = false;
  try {
    if (gekozen) localStorage.setItem('vinea-sectie', sectie);
    localStorage.setItem('ah-boot', BOOT[sectie]);
    opslag = true;
  } catch (e) { /* geen opslag: de links krijgen de sectie mee */ }

  // De ingang van Materiaal hoort bij dit bezoek, ook in twee tabbladen.
  // Alleen de vaste keuze 'algemeen' heeft betekenis, nooit een opgegeven terugkeeradres.
  function wisseladres(pad, keuze) {
    const doel = new URL(pad, location.href);
    if (bijMateriaal) {
      if (viaAlgemeen) doel.searchParams.set('via', 'algemeen');
      if (!doel.pathname.endsWith('/index.html')) doel.hash = location.hash;
    }
    if (!opslag || q || bijMateriaal) doel.searchParams.set('sectie', keuze);
    return doel;
  }

  // Een oude link naar een bootles met Surf geselecteerd opent de bijbehorende surfles.
  if (naarSurf && sectie === 'surf') {
    location.replace(wisseladres(naarSurf, sectie).href);
    return;
  }

  window.SECTIE = { key: sectie, naam: NAAM[sectie], boot: BOOT[sectie], NAAM };

  // Switch sectie: remember it and reload. Without browser storage, fall back on ?sectie=.
  function kies(nieuw) {
    let bewaard = false;
    try { localStorage.setItem('vinea-sectie', nieuw); localStorage.setItem('ah-boot', BOOT[nieuw]); bewaard = true; } catch (e) { /* geen opslag */ }
    const wissel = nieuw === 'surf' ? naarSurf : naarBoot;
    const u = wisseladres(wissel || location.href, nieuw);
    u.searchParams.delete('boot');
    if (!bewaard) u.searchParams.set('sectie', nieuw);
    if (u.href === location.href) location.reload();
    else location.href = u.href;
  }

  function materiaalroute() {
    if (viaAlgemeen) {
      const lagen = document.querySelectorAll('.lagen a');
      lagen[0].removeAttribute('aria-current');
      lagen[1].setAttribute('aria-current', 'page');
    }
    document.querySelectorAll('[data-uitgang]').forEach((a) => {
      if (viaAlgemeen) {
        a.href = new URL('programma/index.html#algemeen', site).href;
        a.textContent = { kruimel: 'Algemene kennis', vorige: '← Algemene kennis',
          volgende: 'Algemene kennis →' }[a.dataset.uitgang];
      }
      const doel = new URL(a.href);
      doel.searchParams.set('sectie', sectie);
      a.href = doel.href;
    });
    document.querySelectorAll('a[href]').forEach((a) => {
      if (!(a instanceof HTMLAnchorElement) || !a.href.startsWith(materiaal.href) || a.getAttribute('href').startsWith('#')) return;
      const doel = new URL(a.href);
      if (viaAlgemeen) doel.searchParams.set('via', 'algemeen');
      if (!doel.searchParams.has('sectie')) doel.searchParams.set('sectie', sectie);
      a.href = doel.href;
    });
  }

  // Eerste bezoek via een link of QR-code: vraag één keer waar je op vaart.
  function vraagSectie() {
    const les = document.querySelector('.page-head');
    if (gekozen || !opslag || !les || !/\/(programma\/(?!algemeen\/)|voorbereiding\/(basis|materiaal)\/)/.test(location.pathname)) return;
    const vak = document.createElement('div');
    vak.className = 'kies-sectie';
    vak.setAttribute('role', 'region'); vak.setAttribute('aria-label', 'Kies je sectie');
    vak.innerHTML = '<p><b>Waar vaar jij op?</b> Je ziet nu de zwaardboot.</p><div class="seg"></div>';
    for (const k of Object.keys(BOOT)) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = NAAM[k];
      b.addEventListener('click', () => {
        if (k !== sectie) { kies(k); return; }
        localStorage.setItem('vinea-sectie', k); vak.remove();
      });
      vak.lastChild.append(b);
    }
    les.before(vak);
  }

  const init = () => {
    document.body.classList.add('sectie-' + sectie);
    vraagSectie();
    materiaalroute();
    // Sluit de inhoudsopgave vóór de browser naar het anker springt.
    document.querySelectorAll('.inhoudsopgave').forEach((menu) => {
      menu.addEventListener('click', (e) => {
        if (e.target.closest('a') && !e.ctrlKey && !e.metaKey && !e.shiftKey) menu.open = false;
      });
    });
    document.querySelectorAll('details[name="lesnavigatie"]').forEach((menu) => {
      menu.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menu.open) {
          menu.open = false;
          menu.querySelector('summary').focus();
        }
      });
    });
    document.querySelectorAll('[data-sectie]').forEach((el) => {
      if (!el.dataset.sectie.split(' ').includes(sectie)) el.hidden = true;
    });
    // Stof die vooral bij een andere boot hoort, staat ingeklapt: <section data-kern="catamaran">.
    document.querySelectorAll('section[data-kern]').forEach((deel) => {
      const voor = deel.dataset.kern.split(' ');
      if (voor.includes(sectie)) return;
      const kop = deel.querySelector('h2, h3'), d = document.createElement('details');
      d.className = 'andere-boot';
      d.innerHTML = '<summary></summary>';
      d.firstChild.textContent = `Vooral voor ${voor.map((k) => (k === 'surf' ? 'surf' : 'de ' + NAAM[k].toLowerCase())).join(' en ')}. Lees je mee?`;
      d.append(...[...deel.childNodes].filter((n) => n !== kop));
      deel.append(d);
      // Een model dat dicht begon, moet zijn maat opnieuw bepalen.
      d.addEventListener('toggle', () => window.dispatchEvent(new Event('resize')));
      // Een link of QR-code naar dit onderdeel klapt het open.
      const doel = () => { const h = location.hash.slice(1), e = h && document.getElementById(h); if (e && deel.contains(e)) { d.open = true; e.scrollIntoView(); } };
      doel(); window.addEventListener('hashchange', doel);
    });
    if (!opslag) window.addEventListener('load', () => {
      // Ook links die de wegwijzer aanmaakt krijgen de keuze mee bij geblokkeerde opslag.
      document.querySelectorAll('a[href]').forEach((a) => {
        if (a.origin !== location.origin || a.getAttribute('href').startsWith('#')) return;
        const u = new URL(a.href);
        if (!u.searchParams.has('sectie')) u.searchParams.set('sectie', sectie);
        a.href = u.href;
      });
    });
    document.querySelectorAll('.sectie-naam').forEach((el) => { el.textContent = NAAM[sectie].toLowerCase(); });
    document.querySelectorAll('select[data-sectie-select]').forEach((s) => {
      s.value = sectie;
      s.addEventListener('change', () => kies(s.value));
    });
    document.querySelectorAll('[data-kies-sectie]').forEach((a) => {
      a.setAttribute('aria-pressed', String(gekozen && a.dataset.kiesSectie === sectie));
      a.addEventListener('click', () => kies(a.dataset.kiesSectie));
    });
    // Waar of niet waar: <div class="stelling" data-waar="ja|nee"> with two buttons.
    document.querySelectorAll('.stelling').forEach((st) => {
      st.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const goed = b.dataset.kies === st.dataset.waar;
        st.classList.remove('goed', 'fout');
        st.classList.add('af', goed ? 'goed' : 'fout');
        const b0 = st.querySelector('.uitkomst b');
        if (b0) b0.textContent = goed ? 'Klopt.' : 'Niet helemaal.';
      }));
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
