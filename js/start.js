/*
 * Startpagina: de vaartuigen op de keuzeknoppen, met dezelfde boten als in de modellen (js/core.js).
 *   <span data-vaartuig="vago | polyvalk | topaz | surf"></span>
 */
(() => {
  'use strict';
  const init = () => document.querySelectorAll('[data-vaartuig]').forEach((h) => {
    const soort = h.dataset.vaartuig, el = AH.el;
    const s = el('svg', { viewBox: '0 0 160 130', 'aria-hidden': 'true' });
    h.append(s);
    el('rect', { width: 160, height: 130, fill: '#bfe3f5' }, s);
    for (const [x, y, l] of [[14, 24, 16], [118, 16, 20], [24, 92, 18], [126, 104, 16], [104, 58, 12], [58, 114, 14]]) {
      el('path', { d: `M${x} ${y}q${l / 2} -4 ${l} 0`, fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, s);
    }
    if (soort === 'surf') {
      const g = Surf.plank(s, 80, 66, 104, 30, 42);
      // Zeil vanaf de mastvoet naar lij, de surfer aan loef.
      el('circle', { cx: -16, cy: 2, r: 7, fill: '#f2c29b', stroke: '#1d2747', 'stroke-width': 1.5 }, g);
      el('path', { d: 'M0 -12Q14 10 13 40', fill: 'none', stroke: '#1d2747', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, g);
      el('circle', { cx: 0, cy: -12, r: 3.6, fill: '#1d2747' }, g);
      return;
    }
    const maat = { vago: 21, polyvalk: 16, topaz: 19 }[soort];
    const b = AH.boatTop(s, { s: maat, type: soort });
    b.pose([80, 66], 42).set({ sail: 24, jib: 26, bulge: 0.16 });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
