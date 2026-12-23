/*
 * Korte keuzevraag in een les. Twee soorten:
 *   data-vraag="voorspel"  boven een model: eerst kiezen, dan proberen, dan pas het antwoord openen.
 *   data-vraag="casus"     in de snelle check: meteen goed of fout, met uitleg.
 *
 *   <div class="vraagje" data-vraag="voorspel">
 *     <p>De vraag</p>
 *     <div class="keuzes"><button type="button">…</button><button type="button" data-goed>…</button></div>
 *     <p class="antwoord">De uitleg, in één of twee zinnen.</p>
 *   </div>
 *
 * De keuzes staan elke keer in een andere volgorde. Laden doet bouw.py vanzelf.
 */
(() => {
  'use strict';
  const init = () => document.querySelectorAll('[data-vraag]').forEach((v) => {
    const voorspel = v.dataset.vraag === 'voorspel';
    const rij = v.querySelector('.keuzes'), antwoord = v.querySelector('.antwoord');
    const label = document.createElement('p');
    label.className = 'label'; label.textContent = voorspel ? 'Voorspel eerst' : 'Wat doe je?';
    v.prepend(label);
    const keuzes = [...rij.children];
    for (let i = keuzes.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [keuzes[i], keuzes[j]] = [keuzes[j], keuzes[i]]; }
    rij.append(...keuzes);
    const uit = document.createElement('p');
    uit.className = 'uitslag'; uit.setAttribute('aria-live', 'polite');
    rij.after(uit);
    antwoord.hidden = true;
    const toon = (b) => {
      const goed = b.hasAttribute('data-goed');
      keuzes.forEach((k) => { k.classList.toggle('goed', k.hasAttribute('data-goed')); k.classList.toggle('fout', k === b && !goed); });
      uit.textContent = goed ? 'Klopt.' : 'Niet helemaal.';
      antwoord.hidden = false;
    };
    let gekozen = null;
    keuzes.forEach((k) => k.addEventListener('click', () => {
      if (antwoord.hidden === false) return;
      gekozen = k;
      keuzes.forEach((x) => x.setAttribute('aria-pressed', String(x === k)));
      if (!voorspel) { toon(k); return; }
      uit.textContent = 'Probeer het hieronder uit. Klopt je voorspelling? ';
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'open'; b.textContent = 'Toon het antwoord';
      b.addEventListener('click', () => toon(gekozen));
      uit.append(b);
    }));
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
