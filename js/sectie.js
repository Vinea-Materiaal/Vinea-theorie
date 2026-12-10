/*
 * Sectie of the site: zwaardboot, kielboot, catamaran or surf. Load this BEFORE core.js.
 * The interactive parts (from Zeilnerd) compute with one of three boats; the sectie picks it:
 *   zwaardboot → Laser Vago, kielboot → Polyvalk, catamaran → Topaz 16.
 * Surf has no model yet, so the interactive parts show the zwaardboot (with a note).
 * Choice: ?sectie=... in the address, otherwise the last choice (kept in the browser).
 * Elements with data-sectie="kielboot catamaran" are only shown for those secties.
 */
(() => {
  'use strict';
  const BOOT = { zwaardboot: 'vago', kielboot: 'polyvalk', catamaran: 'topaz', surf: 'vago' };
  const NAAM = { zwaardboot: 'Zwaardboot', kielboot: 'Kielboot', catamaran: 'Catamaran', surf: 'Surf' };

  let sectie = null;
  const q = new URLSearchParams(location.search).get('sectie');
  if (BOOT[q]) sectie = q;
  if (!sectie) { try { sectie = localStorage.getItem('vinea-sectie'); } catch (e) { /* geen opslag */ } }
  if (!BOOT[sectie]) sectie = 'zwaardboot';
  try {
    localStorage.setItem('vinea-sectie', sectie);
    localStorage.setItem('ah-boot', BOOT[sectie]);   // read by core.js (Zeilnerd)
  } catch (e) { /* geen opslag: core.js valt terug op de zwaardboot */ }

  window.SECTIE = { key: sectie, naam: NAAM[sectie], boot: BOOT[sectie], NAAM };

  // Switch sectie: remember it and reload. Without browser storage, fall back on ?sectie=.
  function kies(nieuw) {
    let bewaard = false;
    try { localStorage.setItem('vinea-sectie', nieuw); localStorage.setItem('ah-boot', BOOT[nieuw]); bewaard = true; } catch (e) { /* geen opslag */ }
    const u = new URL(location.href);
    u.searchParams.delete('boot');
    if (bewaard) u.searchParams.delete('sectie'); else u.searchParams.set('sectie', nieuw);
    location.href = u.href;
  }

  const init = () => {
    document.body.classList.add('sectie-' + sectie);
    document.querySelectorAll('[data-sectie]').forEach((el) => {
      if (!el.dataset.sectie.split(' ').includes(sectie)) el.hidden = true;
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
