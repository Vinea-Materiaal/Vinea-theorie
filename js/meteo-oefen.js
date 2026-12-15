/*
 * Meteorologie: oefening "Krimpt of ruimt hij?". Een windrichting draait naar een andere;
 * de cursist kiest krimpen (tegen de klok in) of ruimen (met de klok mee).
 *   <div class="drill casus" data-meteo="draai">
 */
(() => {
  'use strict';
  const R = ['noorden', 'noordoosten', 'oosten', 'zuidoosten', 'zuiden', 'zuidwesten', 'westen', 'noordwesten'];
  const KORT = ['N', 'NO', 'O', 'ZO', 'Z', 'ZW', 'W', 'NW'];
  function start(box) {
    const verhaal = box.querySelector('.verhaal');
    const k = box.querySelector('.keuzes');
    const uitleg = box.querySelector('.uitleg');
    const info = box.querySelector('.info');
    const nieuw = box.querySelector('[data-casus="nieuw"]');
    let gehad = 0, goed = 0;
    function volgende() {
      const a = Math.floor(Math.random() * 8);
      const stap = [1, 2, -1, -2][Math.floor(Math.random() * 4)];
      const b = (a + stap + 8) % 8;
      const juist = stap > 0 ? 'ruimt' : 'krimpt';
      verhaal.textContent = `De wind kwam uit het ${R[a]} (${KORT[a]}). Een uur later komt hij uit het ${R[b]} (${KORT[b]}).`;
      uitleg.hidden = true; nieuw.hidden = true;
      k.innerHTML = '<button type="button" data-id="krimpt">Hij krimpt</button><button type="button" data-id="ruimt">Hij ruimt</button>';
      k.onclick = (e) => {
        const btn = e.target.closest('button[data-id]');
        if (!btn || btn.disabled) return;
        k.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        const ok = btn.dataset.id === juist;
        btn.classList.add(ok ? 'goed' : 'fout');
        if (!ok) k.querySelector(`[data-id="${juist}"]`).classList.add('goed');
        gehad += 1; if (ok) goed += 1;
        uitleg.innerHTML = `<b>${ok ? 'Goed.' : 'Niet goed.'}</b> Van ${KORT[a]} naar ${KORT[b]} is ${stap > 0 ? 'met de klok mee: de wind <b>ruimt</b>' : 'tegen de klok in: de wind <b>krimpt</b>'}.`;
        uitleg.hidden = false; nieuw.hidden = false; nieuw.focus();
        info.textContent = `${goed} van ${gehad} goed`;
      };
    }
    nieuw.addEventListener('click', () => { volgende(); k.querySelector('button').focus(); });
    volgende();
  }
  const init = () => document.querySelectorAll('[data-meteo="draai"]').forEach(start);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
