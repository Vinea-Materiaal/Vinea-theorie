/*
 * Voortgang op de overzichten: een vinkje achter elk hoofdstuk waarvan de zelftest gehaald is
 * (hoogstens één fout), en bovenaan "Ga verder". De gegevens komen uit js/zelftest.js.
 * Zet <div data-voortgang></div> op de plek waar het blok "Ga verder" moet komen.
 */
(() => {
  'use strict';
  const ROOT = document.currentScript.src.replace(/js\/voortgang\.js.*$/, '');
  function init() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem('vinea-voortgang')) || {}; } catch (e) { return; }
    const gehaald = (p) => o[p] && o[p][0] >= o[p][1] - 1;
    let klaar = 0, totaal = 0;
    const gehad = new Set();
    document.querySelectorAll('main .chapters a, main .les a, main li a').forEach((a) => {
      if (!a.href.startsWith(ROOT) || a.closest('[hidden]')) return;
      const p = a.href.split(/[?#]/)[0].slice(ROOT.length);
      if (!/\.html$/.test(p) || /index\.html$/.test(p) || gehad.has(p) || a.dataset.toets === 'nee') return;   // alleen lessen met een zelftest tellen mee
      gehad.add(p); totaal++;
      if (!gehaald(p)) return;
      klaar++;
      const v = document.createElement('span');
      v.className = 'gehaald'; v.textContent = '✓';
      v.title = `Zelftest: ${o[p][0]} van ${o[p][1]} goed`;
      v.setAttribute('role', 'img'); v.setAttribute('aria-label', 'zelftest gehaald');
      a.after(' ', v);
    });
    const plek = document.querySelector('[data-voortgang]');
    if (!plek || !o.laatste) return;
    const [pad, naam] = o.laatste;
    plek.className = 'verder';
    const p = document.createElement('p'), b = document.createElement('a');
    b.className = 'btn'; b.href = ROOT + pad; b.textContent = `Ga verder: ${naam}`;
    p.append(b); plek.append(p);
    if (klaar) { const t = document.createElement('p'); t.className = 'notitie'; t.textContent = `${klaar} van ${totaal} zelftests op deze pagina gehaald.`; plek.append(t); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
