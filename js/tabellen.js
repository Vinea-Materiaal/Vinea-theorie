/*
 * Brede tabellen op een telefoon: elke rij wordt een kaart (css: table.kaarten in vinea.css).
 * Zet class="… kaarten" op een tabel die op 390 px niet past, ook niet met afgebroken woorden.
 * De eerste cel is de titel van de kaart, de kolomtitel komt boven elke volgende cel.
 * Laden op elke pagina met een table.kaarten (bouw.py doet dat vanzelf).
 */
(() => {
  'use strict';
  const init = () => document.querySelectorAll('table.kaarten').forEach((t) => {
    const kop = t.tHead ? t.tHead.rows[0] : t.rows[0];
    const koppen = [...kop.cells].map((c) => c.textContent.trim());
    kop.classList.add('koprij');
    for (const rij of t.rows) {
      if (rij === kop) continue;
      [...rij.cells].forEach((cel, i) => {
        if (i && koppen[i]) cel.dataset.kop = koppen[i];
        if (cel.textContent.trim() === '—') cel.classList.add('leeg');
      });
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
