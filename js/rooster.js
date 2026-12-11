/*
 * Rooster on the programma page: one row per day with a button per onderdeel.
 * A click opens its toelichting right under that day; a second click closes it.
 * Without JavaScript all panels stay visible under the rooster.
 */
(() => {
  'use strict';
  const init = () => {
    const knoppen = [...document.querySelectorAll('[data-avond]')];
    if (!knoppen.length) return;
    document.body.classList.add('js-rooster');
    const panelen = knoppen.map((b) => document.getElementById('avond-' + b.dataset.avond));
    panelen.forEach((d) => { d.hidden = true; });
    knoppen.forEach((knop, i) => knop.addEventListener('click', () => {
      const open = knop.getAttribute('aria-expanded') !== 'true';
      knoppen.forEach((b, n) => { b.setAttribute('aria-expanded', 'false'); panelen[n].hidden = true; });
      if (!open) return;
      const d = panelen[i];
      knop.closest('.dagrij').appendChild(d);
      d.hidden = false;
      knop.setAttribute('aria-expanded', 'true');
      if (d.getBoundingClientRect().bottom > innerHeight) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
