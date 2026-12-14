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
  let sectie = null;
  const q = new URLSearchParams(location.search).get('sectie');
  if (naarBoot) sectie = 'surf';   // Ook bij een gedeelde link naar een surfles.
  else if (Object.hasOwn(BOOT, q)) sectie = q;
  if (!sectie) { try { sectie = localStorage.getItem('vinea-sectie'); } catch (e) { /* geen opslag */ } }
  if (!Object.hasOwn(BOOT, sectie)) sectie = 'zwaardboot';
  let opslag = false;
  try {
    localStorage.setItem('vinea-sectie', sectie);
    localStorage.setItem('ah-boot', BOOT[sectie]);
    opslag = true;
  } catch (e) { /* geen opslag: de links krijgen de sectie mee */ }

  // Een oude link naar een bootles met Surf geselecteerd opent de bijbehorende surfles.
  if (naarSurf && sectie === 'surf') {
    const doel = new URL(naarSurf, location.href);
    if (!opslag) doel.searchParams.set('sectie', sectie);
    location.replace(doel.href);
    return;
  }

  window.SECTIE = { key: sectie, naam: NAAM[sectie], boot: BOOT[sectie], NAAM };

  // Switch sectie: remember it and reload. Without browser storage, fall back on ?sectie=.
  function kies(nieuw) {
    let bewaard = false;
    try { localStorage.setItem('vinea-sectie', nieuw); localStorage.setItem('ah-boot', BOOT[nieuw]); bewaard = true; } catch (e) { /* geen opslag */ }
    const wissel = nieuw === 'surf' ? naarSurf : naarBoot;
    const u = new URL(wissel || location.href, location.href);
    u.searchParams.delete('boot');
    if (bewaard) u.searchParams.delete('sectie'); else u.searchParams.set('sectie', nieuw);
    if (u.href === location.href) location.reload();
    else location.href = u.href;
  }

  const init = () => {
    document.body.classList.add('sectie-' + sectie);
    document.querySelectorAll('[data-sectie]').forEach((el) => {
      if (!el.dataset.sectie.split(' ').includes(sectie)) el.hidden = true;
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
      if (a.dataset.kiesSectie === sectie) a.setAttribute('aria-pressed', 'true');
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
