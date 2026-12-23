/*
 * Zelftest: <section id="check"> met .stelling-elementen (de knoppen zelf werken via sectie.js).
 *  - De stellingen staan elke keer in een andere volgorde.
 *  - Het eerste antwoord telt. Aan het eind: de uitslag, en "Alleen de foute opnieuw".
 *  - De beste uitslag blijft op dit apparaat bewaard (localStorage), voor de vinkjes op de overzichten.
 *    Er gaat niets naar internet. Geblokkeerde opslag is geen probleem: dan is er alleen geen vinkje.
 * Laden op elke pagina met een .stelling (bouw.py doet dat vanzelf).
 */
(() => {
  'use strict';
  const ROOT = document.currentScript.src.replace(/js\/zelftest\.js.*$/, '');
  const PAD = location.href.split(/[?#]/)[0].slice(ROOT.length);
  const lees = () => { try { return JSON.parse(localStorage.getItem('vinea-voortgang')) || {}; } catch (e) { return {}; } };
  const schrijf = (o) => { try { localStorage.setItem('vinea-voortgang', JSON.stringify(o)); } catch (e) { /* geen opslag */ } };

  function init() {
    const kop = document.querySelector('.page-head h1');
    if (kop) { const o = lees(); o.laatste = [PAD, kop.textContent.trim()]; schrijf(o); }
    const check = document.getElementById('check');
    const alle = check ? [...check.querySelectorAll('.stelling')].filter((x) => !x.hidden) : [];
    if (!alle.length) return;

    // Schudden, zonder de stellingen van plek te laten veranderen ten opzichte van de tekst eromheen.
    const plek = alle.map((x) => { const p = document.createComment(''); x.replaceWith(p); return p; });
    const dek = alle.slice();
    for (let i = dek.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [dek[i], dek[j]] = [dek[j], dek[i]]; }
    plek.forEach((p, i) => p.replaceWith(dek[i]));

    const box = document.createElement('div');
    box.className = 'zelftest';
    box.setAttribute('aria-live', 'polite');
    box.innerHTML = '<p class="stand"></p><button type="button" class="btn" data-fout hidden>Alleen de foute opnieuw</button> <button type="button" class="btn secondary" data-alles hidden>Alles opnieuw</button>';
    check.appendChild(box);
    const stand = box.querySelector('.stand'), kFout = box.querySelector('[data-fout]'), kAlles = box.querySelector('[data-alles]');
    const antw = new Map();
    const toon = () => {
      const n = alle.length, goed = [...antw.values()].filter(Boolean).length;
      box.classList.remove('klaar', 'nog');
      kFout.hidden = true; kAlles.hidden = antw.size === 0;
      if (antw.size < n) { stand.textContent = `${antw.size} van ${n} beantwoord.`; return; }
      const o = lees(), oud = o[PAD];
      if (!oud || goed / n >= oud[0] / oud[1]) { o[PAD] = [goed, n]; schrijf(o); }
      const ok = goed >= n - 1;
      box.classList.add(ok ? 'klaar' : 'nog');
      stand.textContent = `${goed} van ${n} goed. ` + (ok ? 'Je bent klaar met dit hoofdstuk.' : 'Lees de uitleg bij de foute stellingen en probeer ze daarna opnieuw.');
      kFout.hidden = goed === n;
    };
    const wis = (x) => { antw.delete(x); x.classList.remove('af', 'goed', 'fout'); };
    alle.forEach((x) => x.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      if (antw.has(x)) return;
      antw.set(x, b.dataset.kies === x.dataset.waar);
      toon();
    })));
    kFout.addEventListener('click', () => { const f = alle.filter((x) => antw.get(x) === false); f.forEach(wis); toon(); f[0].scrollIntoView({ block: 'center' }); });
    kAlles.addEventListener('click', () => { alle.forEach(wis); toon(); });
    toon();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
