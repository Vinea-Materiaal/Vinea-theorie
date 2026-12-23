/*
 * Lange lessen: een knop rechtsonder met de onderdelen van deze pagina. Hij verschijnt zodra de kop
 * uit beeld is en geeft aan waar je bent. De links komen uit <nav class="onderdelen"> bovenaan.
 * Laden op elke pagina met zo'n nav (bouw.py doet dat vanzelf).
 */
(() => {
  'use strict';
  const init = () => {
    const bron = document.querySelector('nav.onderdelen'), kop = document.querySelector('.page-head');
    if (!bron || !kop || !('IntersectionObserver' in window)) return;
    const vak = document.createElement('div');
    vak.className = 'leesbalk'; vak.hidden = true;
    vak.innerHTML = '<nav id="leesbalk-lijst" aria-label="Onderdelen, snel naar" hidden></nav>'
      + '<button type="button" aria-expanded="false" aria-controls="leesbalk-lijst"><span class="streepjes" aria-hidden="true"></span><span class="waar">Onderdelen</span></button>';
    const lijst = vak.querySelector('nav'), knop = vak.querySelector('button'), waar = vak.querySelector('.waar');
    const boven = document.createElement('a');
    boven.href = '#'; boven.textContent = '↑ Naar boven'; boven.className = 'boven';
    lijst.append(boven, ...[...bron.querySelectorAll('a')].filter((a) => !a.hidden).map((a) => a.cloneNode(true)));
    document.body.append(vak);

    const open = (ja) => { lijst.hidden = !ja; knop.setAttribute('aria-expanded', String(ja)); };
    knop.addEventListener('click', () => { open(lijst.hidden); if (!lijst.hidden) (lijst.querySelector('[aria-current]') || boven).focus(); });
    lijst.addEventListener('click', (e) => {
      if (!e.target.closest('a')) return;
      if (e.target.closest('.boven')) { e.preventDefault(); scrollTo({ top: 0 }); }
      open(false);
    });
    document.addEventListener('click', (e) => { if (!vak.contains(e.target)) open(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lijst.hidden) { open(false); knop.focus(); } });
    new IntersectionObserver(([e]) => { vak.hidden = e.isIntersecting; if (vak.hidden) open(false); }).observe(kop);

    const links = [...lijst.querySelectorAll('a[href^="#"]:not(.boven)')];
    const delen = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    const volg = () => {
      let nu = -1;
      delen.forEach((d, i) => { if (d && !d.hidden && d.getBoundingClientRect().top < innerHeight * 0.4) nu = i; });
      links.forEach((a, i) => { if (i === nu) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      waar.textContent = nu < 0 ? 'Onderdelen' : links[nu].textContent.trim().replace(/^(\d+)/, '$1 ');
    };
    let wacht = 0;
    addEventListener('scroll', () => { if (!wacht) wacht = requestAnimationFrame(() => { wacht = 0; volg(); }); }, { passive: true });
    volg();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
