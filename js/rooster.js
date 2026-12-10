/*
 * Rooster on the programma page: a week strip of tiles, one detail panel at a time.
 * Without JavaScript all panels stay visible under the strip.
 */
(() => {
  'use strict';
  const init = () => {
    const knoppen = [...document.querySelectorAll('[data-avond]')];
    if (!knoppen.length) return;
    document.body.classList.add('js-rooster');
    const toon = (k, scroll) => {
      knoppen.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.avond === k)));
      document.querySelectorAll('.avond-detail').forEach((d) => { d.hidden = d.id !== 'avond-' + k; });
      if (scroll) {
        const d = document.getElementById('avond-' + k);
        const r = d.getBoundingClientRect();
        if (r.bottom > innerHeight) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };
    knoppen.forEach((b) => b.addEventListener('click', () => toon(b.dataset.avond, true)));
    toon('thuis', false);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
